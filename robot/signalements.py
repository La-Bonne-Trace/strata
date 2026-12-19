#!/usr/bin/env python3
"""Signalements de terrain : lit les réponses du fournisseur de formulaires, garde les signalements validés
(ou venant d'un guide ou pisteur de confiance), retire les périmés, les rattache à un massif et écrit signalements.json.

Le fichier signalements.json appartient au robot : ne jamais le modifier à la main.
Fournisseur (assets/signaler-config.json, clé "provider") :
  - formbricks (par défaut) : API de gestion, clé dans la variable FORMBRICKS_API_KEY (secret GitHub, jamais dans le code).
    Modération par étiquettes posées dans Formbricks : « valide », « refuse », « confiance ».
  - google : feuille publiée en CSV (clé google.csv, ou variable SIGNAL_CSV_URL), colonnes « statut » et « confiance ».
Comptes de confiance : codes professionnels listés dans la variable SIGNAL_CODES (secret GitHub, séparés par des virgules),
donnés aux guides et pisteurs ; le code n'est jamais publié.
Usage : python3 robot/signalements.py [racine_du_site] [--csv fichier.csv | --json reponses_formbricks.json]
"""
import csv, hashlib, io, json, math, os, re, sys, unicodedata, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

# Types acceptés et durée de vie en jours (identiques à assets/signaler.js).
TYPES = {"avalanche": 7, "signes": 3, "vent": 2, "stabilite": 5, "neige": 3, "fermeture": 2,
         "glacier": 30, "serac": 14, "pierres": 14, "impraticable": 30}
ROLES = {"pratiquant", "guide", "pisteur"}
# Champs de détail autorisés, avec leurs valeurs possibles (None = libre, nombre ou texte court).
DETAILS = {
    "taille": {"1", "2", "3", "4", "5"}, "declenchement": {"naturel", "humain", "distance", "explosif", "inconnu"},
    "genre": {"plaque", "sans_cohesion", "glissement"}, "humidite": {"seche", "humide"},
    "orientation": "aspect", "direction": "aspect", "altitude": (0, 4900), "cassure": (0, 600), "profondeur": (0, 600),
    "signes": {"whoum", "fissures", "avalanches"}, "intensite": {"faible", "modere", "fort", "tempete"},
    "test": {"ECT", "CT", "RB", "autre"}, "resultat": 40,
    "qualite": {"poudreuse", "ventee", "croute_portante", "croute_cassante", "transformee", "humide", "dure"},
    "action": {"fermeture", "preventif", "reouverture"}, "secteur": 80,
    "glacier": {"crevasses", "pont_fragile", "pont_effondre", "glace_vive"}, "serac": {"chute", "menace"},
    "frequence": {"isolees", "frequentes"}, "moment": {"matin", "apres_midi", "toute"},
    "cause": {"rimaye", "glacier", "eboulement", "neige", "equipement", "autre"}, "itineraire": 80,
}
ASPECTS = {"N", "NE", "E", "SE", "S", "SW", "W", "NW"}
OUI = {"oui", "vrai", "true", "1", "x", "yes", "ok", "confiance"}
VALIDE = {"valide", "validee", "ok", "oui", "publie", "publier", "yes"}
REFUSE = {"refuse", "refusee", "non", "rejete", "supprime", "no"}
MAX_ITEMS = 500


def plain(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower().strip()
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_")


# En-têtes de la feuille (en français ou en anglais) vers nos clés.
HEAD = {"horodateur": "recu", "timestamp": "recu", "horodatage": "recu", "type": "type", "lat": "lat", "latitude": "lat",
        "lon": "lon", "lng": "lon", "longitude": "lon", "date": "date", "role": "role", "pseudo": "pseudo", "texte": "texte",
        "text": "texte", "details": "details", "photo": "photo", "langue": "langue", "statut": "statut", "status": "statut",
        "confiance": "confiance", "trusted": "confiance", "code": "code"}


def parse_date(s):
    s = (s or "").strip()
    if not s:
        return None
    try:
        d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except ValueError:
        pass
    for f in ("%d/%m/%Y %H:%M:%S", "%d/%m/%Y %H:%M", "%d/%m/%Y", "%m/%d/%Y %H:%M:%S"):
        try:
            return datetime.strptime(s, f).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def clean_text(s, n):
    s = re.sub(r"<[^>]*>", "", str(s or ""))
    s = re.sub(r"\s+", " ", s).strip()
    # Pas d'e-mail ni de numéro de téléphone publiés.
    s = re.sub(r"\S+@\S+\.\S+", "[e-mail retiré]", s)
    s = re.sub(r"\+?\d[\d .-]{8,}\d", lambda m: "[numéro retiré]" if len(re.sub(r"\D", "", m.group(0))) >= 9 else m.group(0), s)
    return s[:n]


def clean_details(raw):
    try:
        d = json.loads(raw) if isinstance(raw, str) and raw.strip() else (raw if isinstance(raw, dict) else {})
    except ValueError:
        return {}
    if not isinstance(d, dict):
        return {}
    out = {}
    for k, v in d.items():
        rule = DETAILS.get(k)
        if rule is None:
            continue
        if rule == "aspect":
            v = [a for a in (v if isinstance(v, list) else [v]) if a in ASPECTS]
            if v:
                out[k] = v
        elif isinstance(rule, tuple):
            try:
                x = round(float(v))
            except (TypeError, ValueError):
                continue
            if rule[0] <= x <= rule[1]:
                out[k] = x
        elif isinstance(rule, int):
            t = clean_text(v, rule)
            if t:
                out[k] = t
        elif isinstance(v, list):
            v = [x for x in v if x in rule]
            if v:
                out[k] = v
        elif str(v) in rule:
            out[k] = str(v)
    return out


# ---------- massifs ----------
def load_polys(root):
    feats = []
    for f in ("assets/massifs.json", "europe-zones.json"):
        try:
            feats += json.load(open(os.path.join(root, f), encoding="utf-8")).get("features", [])
        except Exception:
            pass
    out = []
    for f in feats:
        g = f.get("geometry") or {}
        polys = g.get("coordinates") or []
        if g.get("type") == "Polygon":
            polys = [polys]
        xs = [p[0] for poly in polys for p in poly[0]] if polys else []
        ys = [p[1] for poly in polys for p in poly[0]] if polys else []
        if xs:
            out.append((f["properties"].get("id"), polys, (min(xs), min(ys), max(xs), max(ys))))
    return out


def in_ring(x, y, r):
    ins = False
    j = len(r) - 1
    for i in range(len(r)):
        xi, yi = r[i][0], r[i][1]
        xj, yj = r[j][0], r[j][1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-12) + xi:
            ins = not ins
        j = i
    return ins


def massif_at(P, lat, lon):
    for mid, polys, (x0, y0, x1, y1) in P:
        if not (x0 <= lon <= x1 and y0 <= lat <= y1):
            continue
        for poly in polys:
            if in_ring(lon, lat, poly[0]) and not any(in_ring(lon, lat, h) for h in poly[1:]):
                return mid
    return None


# ---------- lecture ----------
def read_rows(text):
    rd = csv.reader(io.StringIO(text))
    rows = list(rd)
    if not rows:
        return []
    keys = [HEAD.get(plain(h), plain(h)) for h in rows[0]]
    return [dict(zip(keys, r)) for r in rows[1:] if any(c.strip() for c in r)]


def codes():
    return {c.strip().lower() for c in os.environ.get("SIGNAL_CODES", "").split(",") if len(c.strip()) >= 4}


def convert(row, now, P, CODES=frozenset()):
    t = plain(row.get("type"))
    if t not in TYPES:
        return None, "type inconnu"
    st = plain(row.get("statut"))
    code = str(row.get("code") or "").strip().lower()
    trusted = plain(row.get("confiance")) in OUI or (bool(code) and code in CODES)
    if st in REFUSE:
        return None, "refusé"
    if st not in VALIDE and not (trusted and plain(row.get("role")) in ("guide", "pisteur")):
        return None, "en attente"
    try:
        lat, lon = float(str(row.get("lat")).replace(",", ".")), float(str(row.get("lon")).replace(",", "."))
    except (TypeError, ValueError):
        return None, "position illisible"
    if not (34 <= lat <= 72 and -25 <= lon <= 45):
        return None, "hors Europe"
    d = parse_date(row.get("date")) or parse_date(row.get("recu"))
    if not d or d > now + timedelta(hours=2):
        return None, "date invalide"
    exp = d + timedelta(days=TYPES[t])
    if exp <= now:
        return None, "périmé"
    role = plain(row.get("role"))
    role = role if role in ROLES else "pratiquant"
    photo = (row.get("photo") or "").strip()
    photo = photo if re.match(r"^https://[^\s<>\"']+$", photo) and len(photo) < 400 else None
    item = {
        "type": t, "lat": round(lat, 5), "lon": round(lon, 5), "date": d.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "expire": exp.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "role": role, "pseudo": clean_text(row.get("pseudo"), 40), "texte": clean_text(row.get("texte"), 500),
        "details": clean_details(row.get("details")), "confiance": bool(trusted and role in ("guide", "pisteur")),
        "massif": massif_at(P, lat, lon), "langue": plain(row.get("langue"))[:2] or None,
    }
    if photo:
        item["photo"] = photo
    # La colonne « code » n'est jamais publiée.
    item["id"] = hashlib.sha1(f"{row.get('recu')}|{t}|{item['lat']}|{item['lon']}|{item['date']}".encode()).hexdigest()[:12]
    return {k: v for k, v in item.items() if v not in (None, "", {}, [])} | {"confiance": item["confiance"]}, None


def get(url, timeout=30, headers=None):
    h = {"User-Agent": "LaBonneTrace-robot/1.0 (+https://labonnetrace.fr)"}
    h.update(headers or {})
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8-sig")


# ---------- Formbricks ----------
def tag_names(tags):
    out = set()
    for t in tags or []:
        if isinstance(t, dict):
            n = t.get("name") or (t.get("tag") or {}).get("name") or ""
        else:
            n = t
        out.add(plain(n))
    return out


def fb_rows(responses):
    """Réponses Formbricks → lignes au même format que la feuille CSV."""
    rows = []
    for r in responses or []:
        if not isinstance(r, dict) or r.get("finished") is False:
            continue
        d = r.get("data") or {}
        row = {k: (json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v) for k, v in d.items()}
        row["recu"] = r.get("createdAt")
        tags = tag_names(r.get("tags"))
        row["statut"] = "refuse" if tags & REFUSE else ("valide" if tags & VALIDE else "")
        row["confiance"] = "oui" if "confiance" in tags else ""
        rows.append(row)
    return rows


def fb_fetch(cfg, key):
    f = cfg.get("formbricks") or {}
    base, survey = (f.get("base") or "https://app.formbricks.com").rstrip("/"), f.get("surveyId") or ""
    if not survey or "REMPLACER" in survey:
        raise ValueError("surveyId manquant dans assets/signaler-config.json")
    out, skip = [], 0
    while skip < 5000:
        url = f"{base}/api/v1/management/responses?surveyId={urllib.parse.quote(survey)}&limit=100&skip={skip}"
        page = json.loads(get(url, headers={"x-api-key": key, "Accept": "application/json"})).get("data") or []
        out += page
        if len(page) < 100:
            break
        skip += 100
    return out


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    root = args[0] if args else "."
    opt = lambda k: argv[argv.index(k) + 1] if k in argv and argv.index(k) + 1 < len(argv) else None
    local_csv, local_json = opt("--csv"), opt("--json")
    now = datetime.now(timezone.utc)
    try:
        cfg = json.load(open(os.path.join(root, "assets/signaler-config.json"), encoding="utf-8"))
    except Exception:
        cfg = {}
    prov = cfg.get("provider") or ("google" if cfg.get("form") or cfg.get("csv") else "email")
    say = lambda msg: print(json.dumps({"signalements": msg}, ensure_ascii=False))
    if local_json:
        j = json.load(open(local_json, encoding="utf-8"))
        rows = fb_rows(j.get("data") if isinstance(j, dict) else j)
    elif local_csv:
        rows = read_rows(open(local_csv, encoding="utf-8-sig").read())
    elif prov == "formbricks":
        key = os.environ.get("FORMBRICKS_API_KEY", "")
        if not key:
            say("pas configuré : secret FORMBRICKS_API_KEY absent")
            return 0
        try:
            rows = fb_rows(fb_fetch(cfg, key))
        except Exception as e:
            say(f"lecture impossible : {type(e).__name__} {str(e)[:80]}")
            return 0  # on garde l'ancien fichier
    elif prov == "google":
        url = os.environ.get("SIGNAL_CSV_URL") or (cfg.get("google") or {}).get("csv") or cfg.get("csv") or ""
        if not url or "REMPLACER" in url:
            say("pas configuré (assets/signaler-config.json : google.csv)")
            return 0
        try:
            text = get(url)
        except Exception as e:
            say(f"lecture impossible : {type(e).__name__} {str(e)[:80]}")
            return 0
        if text.lstrip().startswith("<"):
            say("la feuille n'est pas publiée en CSV (page HTML reçue)")
            return 0
        rows = read_rows(text)
    else:
        say("fournisseur e-mail : rien à lire, les signalements reçus par e-mail ne sont pas publiés automatiquement")
        return 0
    P = load_polys(root)
    items, why = [], {}
    CODES = codes()
    for row in rows:
        it, err = convert(row, now, P, CODES)
        if it:
            items.append(it)
        else:
            why[err] = why.get(err, 0) + 1
    seen, uniq = set(), []
    for it in sorted(items, key=lambda x: x["date"], reverse=True):
        if it["id"] not in seen:
            seen.add(it["id"])
            uniq.append(it)
    uniq = uniq[:MAX_ITEMS]
    path = os.path.join(root, "signalements.json")
    try:
        old = json.load(open(path, encoding="utf-8")).get("items")
    except Exception:
        old = None
    if old != uniq:
        json.dump({"maj": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "items": uniq}, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(json.dumps({"signalements": {"publies": len(uniq), "ecartes": why, "change": old != uniq}}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
