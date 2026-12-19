#!/usr/bin/env python3
"""Conditions d'été pour l'alpinisme (bêta) : regel, isotherme 0 °C, orages, chaleur, sorties récentes.

Écrit conditions-ete.json (fichier possédé par le robot, comme data.json et europe.json).

Sources :
- Open-Meteo (https://open-meteo.com), données sous licence CC BY 4.0. L'API gratuite est réservée à un usage
  non commercial : si le site devient commercial, mettre une clé payante dans le secret OPENMETEO_API_KEY.
- Camptocamp (https://www.camptocamp.org), API publique v6. On ne reprend que les métadonnées d'une sortie
  (titre, date, appréciation des conditions, activité, altitude, auteur) avec un lien vers la sortie,
  jamais le texte du récit. Désactivable avec C2C=0.
"""
import json, math, os, sys, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

try:
    from zoneinfo import ZoneInfo
    PARIS = ZoneInfo("Europe/Paris")
except Exception:  # pragma: no cover
    PARIS = timezone(timedelta(hours=1))

UA = {"User-Agent": "LaBonneTrace/1.0 (+https://labonnetrace.fr; team@labonnetrace.fr)"}
OM_KEY = os.environ.get("OPENMETEO_API_KEY", "").strip()
OM_URL = "https://customer-api.open-meteo.com/v1/forecast" if OM_KEY else "https://api.open-meteo.com/v1/forecast"
C2C_URL = "https://api.camptocamp.org/outings"
C2C_ON = os.environ.get("C2C", "1") != "0"
C2C_ACT = ["snow_ice_mixed", "mountain_climbing", "ice_climbing", "rock_climbing"]
JOURS_SORTIES = 14

# Hauts lieux d'alpinisme hors de France : point de référence et rayon de recherche des sorties.
ETRANGER = [  # id, nom (fr, en, de), groupe, point
    ("valais-zermatt", ("Zermatt, Mont Rose", "Zermatt, Monte Rosa", "Zermatt, Monte Rosa"), "suisse", (45.98, 7.75)),
    ("valais-saas", ("Saas-Fee, Mischabel", "Saas-Fee, Mischabel", "Saas-Fee, Mischabel"), "suisse", (46.10, 7.93)),
    ("valais-arolla", ("Arolla, Dent Blanche", "Arolla, Dent Blanche", "Arolla, Dent Blanche"), "suisse", (46.02, 7.49)),
    ("oberland", ("Oberland bernois", "Bernese Oberland", "Berner Oberland"), "suisse", (46.56, 8.03)),
    ("bernina", ("Bernina", "Bernina", "Bernina"), "suisse", (46.40, 9.93)),
    ("otztal", ("Ötztal", "Ötztal", "Ötztal"), "autriche", (46.85, 10.90)),
    ("stubai", ("Stubai", "Stubai", "Stubai"), "autriche", (47.02, 11.13)),
    ("glockner", ("Grossglockner", "Grossglockner", "Großglockner"), "autriche", (47.07, 12.69)),
    ("courmayeur", ("Courmayeur, versant italien du Mont-Blanc", "Courmayeur, Italian side of Mont Blanc", "Courmayeur, italienische Seite des Mont Blanc"), "italie", (45.82, 6.95)),
    ("grand-paradis", ("Grand Paradis", "Gran Paradiso", "Gran Paradiso"), "italie", (45.52, 7.27)),
    ("alagna", ("Alagna, Mont Rose sud", "Alagna, Monte Rosa south", "Alagna, Monte Rosa Süd"), "italie", (45.86, 7.92)),
]
GROUPES = {"alpes": "Alpes du Nord", "alpes-sud": "Alpes du Sud", "pyrenees": "Pyrénées", "corse": "Corse",
           "suisse": "Suisse", "autriche": "Autriche", "italie": "Italie"}


def get_json(url, log, timeout=30, tries=2):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:
            if i == tries - 1:
                log.append(f"{url.split('//')[1][:80]} : {type(e).__name__} {str(e)[:60]}")
            time.sleep(2)
    return None


# ---------- massifs ----------

def bbox_ring(coords):
    xs, ys = [], []
    def walk(c):
        if isinstance(c[0], (int, float)):
            xs.append(c[0]); ys.append(c[1])
        else:
            for x in c:
                walk(x)
    walk(coords)
    return min(xs), min(ys), max(xs), max(ys)


def massifs(root):
    """Massifs français (data.json + contours de assets/massifs.json) et hauts lieux étrangers."""
    out = []
    try:
        D = json.load(open(os.path.join(root, "data.json"), encoding="utf-8"))
        M = {m["id"]: m for m in D.get("massifs", [])}
    except Exception:
        M = {}
    try:
        G = json.load(open(os.path.join(root, "assets", "massifs.json"), encoding="utf-8"))
        feats = {f["properties"]["id"]: f for f in G.get("features", [])}
    except Exception:
        feats = {}
    for mid in (list(M) or list(feats)):
        m, f = M.get(mid, {}), feats.get(mid)
        region = m.get("region") or "alpes"
        if region not in ("alpes", "alpes-sud", "pyrenees", "corse"):
            continue
        bb = bbox_ring(f["geometry"]["coordinates"]) if f else None
        centre = m.get("centre") or ([(bb[1] + bb[3]) / 2, (bb[0] + bb[2]) / 2] if bb else None)
        if not centre:
            continue
        out.append({"id": mid, "nom": m.get("nom") or mid.replace("-", " ").title(), "groupe": region,
                    "centre": [round(centre[0], 3), round(centre[1], 3)], "bbox": bb,
                    "alt_ref": 3000 if region in ("alpes", "alpes-sud") else 2500 if region == "pyrenees" else 2000})
    for mid, (nom, nom_en, nom_de), g, (lat, lon) in ETRANGER:
        d = 0.12  # environ 13 km
        out.append({"id": mid, "nom": nom, "nom_en": nom_en, "nom_de": nom_de, "groupe": g, "centre": [lat, lon],
                    "bbox": (lon - d * 1.4, lat - d, lon + d * 1.4, lat + d), "alt_ref": 3000})
    return out


# ---------- météo (Open-Meteo) ----------

HOURLY = "freezing_level_height,temperature_2m,cloud_cover,cape,precipitation_probability,weather_code"


def meteo(ms, log, days=2):
    """Prévisions horaires pour tous les massifs, par paquets (plusieurs points par requête)."""
    res = {}
    for i in range(0, len(ms), 20):
        pack = ms[i:i + 20]
        q = {"latitude": ",".join(str(m["centre"][0]) for m in pack),
             "longitude": ",".join(str(m["centre"][1]) for m in pack),
             "elevation": ",".join(str(m["alt_ref"]) for m in pack),
             "hourly": HOURLY, "timezone": "Europe/Paris", "forecast_days": days}
        if OM_KEY:
            q["apikey"] = OM_KEY
        j = get_json(OM_URL + "?" + urllib.parse.urlencode(q), log)
        if j is None:
            continue
        if isinstance(j, dict):
            j = [j]
        for m, r in zip(pack, j):
            if isinstance(r, dict) and r.get("hourly"):
                res[m["id"]] = r["hourly"]
        time.sleep(1)
    return res


def _vals(h, key, idx):
    a = h.get(key) or []
    return [a[i] for i in idx if i < len(a) and a[i] is not None]


def indicateurs(h, alt_ref):
    """Un résumé par jour : regel la nuit précédente, isotherme, orages l'après-midi, chaleur à l'altitude de référence."""
    times = h.get("time") or []
    jours = {}
    for i, t in enumerate(times):
        jours.setdefault(t[:10], []).append((int(t[11:13]), i))
    out = []
    for d in sorted(jours):
        hrs = dict(jours[d])
        nuit = [hrs[x] for x in range(0, 7) if x in hrs]
        aprem = [hrs[x] for x in range(12, 21) if x in hrs]
        jour = [hrs[x] for x in range(10, 18) if x in hrs]
        iso_n = _vals(h, "freezing_level_height", nuit)
        iso_j = _vals(h, "freezing_level_height", jour)
        cl_n = _vals(h, "cloud_cover", nuit)
        cape = _vals(h, "cape", aprem)
        pp = _vals(h, "precipitation_probability", aprem)
        wc = _vals(h, "weather_code", aprem)
        tj = _vals(h, "temperature_2m", jour)
        tn = _vals(h, "temperature_2m", nuit)
        x = {"date": d}
        if iso_n:
            mn = min(iso_n)
            x["iso_nuit_min"] = int(round(mn / 50.0) * 50)
            regel = "bon" if mn <= alt_ref - 300 else "partiel" if mn <= alt_ref else "absent"
            nu = sum(cl_n) / len(cl_n) if cl_n else None
            if nu is not None:
                x["nuages_nuit"] = int(round(nu))
                if nu >= 75 and regel != "absent":
                    regel = "partiel" if regel == "bon" else "faible"
            x["regel"] = regel
        if iso_j:
            x["iso_jour_max"] = int(round(max(iso_j) / 50.0) * 50)
        if cape or pp or wc:
            cm, pm = max(cape or [0]), max(pp or [0])
            orage = any(int(c) in (95, 96, 99) for c in wc)
            x["cape_max"], x["prob_precip_max"] = int(cm), int(pm)
            x["orage"] = "probable" if orage or (cm >= 1000 and pm >= 40) else "possible" if (cm >= 400 and pm >= 20) or cm >= 800 else "faible"
        if tj:
            x["t_ref_max"] = round(max(tj), 1)
        if tn:
            x["t_ref_min"] = round(min(tn), 1)
        out.append(x)
    return out


# ---------- sorties (Camptocamp) ----------

def to3857(lon, lat):
    x = lon * 20037508.34 / 180
    y = math.log(math.tan((90 + lat) * math.pi / 360)) / (math.pi / 180) * 20037508.34 / 180
    return x, y


def _titre(doc):
    for l in doc.get("locales") or []:
        t = (l.get("title_prefix") + " : " if l.get("title_prefix") else "") + (l.get("title") or "")
        if t.strip():
            return t.strip()[:140]
    return None


def sorties(m, log, today):
    bb = m.get("bbox")
    if not bb:
        return []
    x0, y0 = to3857(bb[0], bb[1])
    x1, y1 = to3857(bb[2], bb[3])
    q = {"bbox": f"{int(x0)},{int(y0)},{int(x1)},{int(y1)}", "act": ",".join(C2C_ACT),
         "date": f"{(today - timedelta(days=JOURS_SORTIES)).isoformat()},{today.isoformat()}",
         "limit": 8, "orderby": "-date", "pl": "fr"}
    j = get_json(C2C_URL + "?" + urllib.parse.urlencode(q), log)
    docs = (j or {}).get("documents") if isinstance(j, dict) else (j if isinstance(j, list) else None)
    out = []
    for d in docs or []:
        did = d.get("document_id")
        acts = d.get("activities") or []
        alt = d.get("elevation_max")
        if not did or (acts == ["rock_climbing"] and (alt or 0) < 2500):
            continue  # falaise d'école : hors sujet
        cot = next((d.get(k) for k in ("global_rating", "labande_global_rating", "ice_rating", "rock_free_rating") if d.get(k)), None)
        au = d.get("author") or {}
        out.append({"id": did, "titre": _titre(d) or f"Sortie {did}", "date": d.get("date_end") or d.get("date_start"),
                    "cond": d.get("condition_rating"), "act": acts, "alt": alt, "cotation": cot,
                    "auteur": au.get("name") if isinstance(au, dict) else None,
                    "lien": f"https://www.camptocamp.org/outings/{did}"})
    return out


# ---------- écriture ----------

def main(root="."):
    now = datetime.now(PARIS)
    today = now.date()
    log = []
    ms = massifs(root)
    W = meteo(ms, log)
    out = []
    for m in ms:
        x = {k: m[k] for k in ("id", "nom", "nom_en", "nom_de", "groupe", "centre", "alt_ref") if k in m}
        if m["id"] in W:
            x["jours"] = indicateurs(W[m["id"]], m["alt_ref"])
        if C2C_ON:
            x["sorties"] = sorties(m, log, today)
            time.sleep(0.5)
        out.append(x)
    path = os.path.join(root, "conditions-ete.json")
    if not W and os.path.exists(path):
        log.append("météo indisponible : fichier précédent conservé")
        print("\n".join(log))
        return 0
    E = {"maj": now.strftime("%Y-%m-%dT%H:%M"), "groupes": GROUPES,
         "sources": {"meteo": {"nom": "Open-Meteo", "url": "https://open-meteo.com", "licence": "CC BY 4.0"},
                     "sorties": {"nom": "Camptocamp", "url": "https://www.camptocamp.org", "actif": C2C_ON,
                                 "note": "Métadonnées et lien seulement ; le récit reste sur Camptocamp."}},
         "massifs": out, "journal": log[-30:]}
    json.dump(E, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(json.dumps({"conditions_ete": {"massifs": len(out), "meteo": len(W),
                                         "sorties": sum(len(x.get("sorties") or []) for x in out), "journal": log[-10:]}},
                     ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(*(sys.argv[1:] or ["."])))
