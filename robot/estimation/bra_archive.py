"""Archive des bulletins avalanche (BRA) de Météo-France : téléchargement et lecture des niveaux de risque.

Source : https://files.data.gouv.fr/meteofrance/data/BULLETIN/BRA/AAAA/MM/JJ/xml/
(Licence Ouverte 2.0, sans clé, de mars 2016 à aujourd'hui, de novembre à juin).

Pièges connus de l'archive, gérés ici :
- redirection 302 vers un stockage externe (urllib la suit ; on vérifie que c'est bien du XML) ;
- BOM UTF-8 avant le prologue XML jusqu'en 2023 ;
- « risque non estimé » : RISQUE1="-1" et RISQUEMAXI="/" (jours exclus, jamais remplacés par 1) ;
- bulletins rediffusés ou corrigés : on garde la dernière diffusion pour un massif et un jour ;
- bulletins hors BRA (TYPEBULLETIN="INA", « MOYENNE MONTAGNE ») : ignorés ;
- dates de diffusion malformées : on ne lit que les 19 premiers caractères.

On ne garde que le strict nécessaire : massif, jour visé, niveau maximal, et l'historique
des 7 jours précédents que les bulletins portent depuis 2017-2018 (il sert à combler les jours
non téléchargés quand on n'échantillonne qu'un jour sur N).
"""

from __future__ import annotations

import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

ARCHIVE = "https://files.data.gouv.fr/meteofrance/data/BULLETIN/BRA"
UA = {"User-Agent": "labonnetrace-estimation/0.1 (+https://labonnetrace.fr)"}
HREF = re.compile(r'href="([^"]+\.xml)"', re.IGNORECASE)


def niveau(v):
    """Niveau 1 à 5, sinon None (vide, « / », -1…)."""
    try:
        n = int(str(v).strip())
    except (TypeError, ValueError):
        return None
    return n if 1 <= n <= 5 else None


def lire_bulletin(raw: bytes):
    """Un fichier XML de l'archive -> dict, ou None si ce n'est pas un BRA exploitable."""
    raw = raw.lstrip(b"\xef\xbb\xbf").lstrip()
    if not raw.startswith(b"<"):
        return None  # page HTML de redirection, fichier vide…
    try:
        root = ET.fromstring(raw)
    except ET.ParseError:
        return None
    if root.tag != "BULLETINS_NEIGE_AVALANCHE":
        return None
    a = root.attrib
    if (a.get("TYPEBULLETIN") or "BRA") != "BRA":
        return None
    if "MOYENNE MONTAGNE" in (a.get("MASSIF") or "").upper():
        return None
    try:
        ident = int(a.get("ID", ""))
    except ValueError:
        return None
    ech = (a.get("DATEECHEANCE") or a.get("DATEVALIDITE") or "")[:10]
    if not re.match(r"\d{4}-\d\d-\d\d$", ech):
        return None
    risque, hist = None, {}
    for r in root.iter("RISQUE"):
        if r.get("DATE"):
            n = niveau(r.get("RISQUEMAXI"))
            if n:
                hist[r.get("DATE")[:10]] = n
        elif risque is None:
            risque = niveau(r.get("RISQUEMAXI"))
            if risque is None:  # RISQUEMAXI absent : le plus haut des deux indices, s'ils sont valides
                vals = [niveau(r.get(k)) for k in ("RISQUE1", "RISQUE2")]
                vals = [v for v in vals if v]
                risque = max(vals) if vals else None
    return {"id": ident, "massif": a.get("MASSIF", ""), "echeance": ech,
            "diffusion": (a.get("DATEDIFFUSION") or a.get("DATEBULLETIN") or "")[:19],
            "risque": risque, "hist": hist}


def _get(url, timeout=40):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def fichiers_du_jour(d: date):
    url = f"{ARCHIVE}/{d.year:04d}/{d.month:02d}/{d.day:02d}/xml/"
    try:
        html = _get(url).decode("utf-8", "replace")
    except Exception:
        return []
    return sorted({urllib.parse.urljoin(url, h) for h in HREF.findall(html)})


def jour(d: date, cache: Path, journal: list):
    """Bulletins lus un jour donné (dossier de l'archive), avec cache des résultats lus."""
    f = cache / f"{d.isoformat()}.json"
    if f.exists():
        return json.loads(f.read_text())
    out, err = [], 0
    for u in fichiers_du_jour(d):
        try:
            b = lire_bulletin(_get(u))
        except Exception:
            err += 1
            continue
        if b:
            out.append(b)
    if err:
        journal.append(f"{d} : {err} fichier(s) illisible(s)")
    # On ne met en cache que les jours passés (un jour en cours peut encore changer).
    if d < date.today() - timedelta(days=2):
        cache.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(out, ensure_ascii=False))
    return out


def jours_de_saison(saison: int, pas: int):
    """Saison 2023 = 1er novembre 2023 -> 15 juin 2024, un jour sur `pas`."""
    d, fin = date(saison, 11, 1), min(date(saison + 1, 6, 15), date.today() - timedelta(days=1))
    out = []
    while d <= fin:
        out.append(d)
        d += timedelta(days=pas)
    if out and out[-1] != fin and fin >= date(saison, 11, 1):
        out.append(fin)
    return out


def collecter(saisons, pas, cache: Path, journal: list, workers=6, lecteur=None):
    """Niveaux de risque observés : {(id_massif, 'AAAA-MM-JJ'): (niveau, source)} et statistiques.

    source = « bulletin » (le bulletin du jour) ou « historique » (bloc 7 jours d'un bulletin suivant).
    `lecteur` remplace la lecture réseau (tests).
    """
    jours = [d for s in saisons for d in jours_de_saison(s, pas)]
    lire = lecteur or (lambda d: jour(d, cache, journal))
    with ThreadPoolExecutor(max_workers=workers) as ex:
        lots = list(ex.map(lire, jours))
    principal, brut, non_estimes = {}, [], 0
    for lot in lots:
        for b in lot:
            k = (b["id"], b["echeance"])
            if b["risque"] is None:
                non_estimes += 1
            elif k not in principal or b["diffusion"] > principal[k][1]:
                principal[k] = (b["risque"], b["diffusion"])
            ere = "2024+" if b["diffusion"][:4] >= "2024" else "avant 2024"
            for dt, n in b["hist"].items():
                brut.append((ere, b["id"], dt, n, b["diffusion"]))
    # La date du bloc historique peut être décalée d'un jour selon l'époque du format :
    # on choisit, pour chaque époque, le décalage qui colle le mieux aux bulletins du jour.
    decal, accords = {}, {}
    for ere in {e for e, *_ in brut}:
        best = None
        for off in (0, -1, 1):
            com = acc = 0
            for e, i, dt, n, _ in brut:
                if e != ere:
                    continue
                k = (i, (date.fromisoformat(dt) + timedelta(days=off)).isoformat())
                if k in principal:
                    com += 1
                    acc += principal[k][0] == n
            if com and (best is None or acc / com > best[1]):
                best = (off, acc / com, com)
        if best:
            decal[ere], accords[ere] = best[0], {"decalage_jours": best[0], "accord": round(best[1], 3), "paires": best[2]}
    histo = {}
    for e, i, dt, n, diff in brut:
        if e not in decal:
            continue
        k = (i, (date.fromisoformat(dt) + timedelta(days=decal[e])).isoformat())
        if k not in histo or diff > histo[k][1]:
            histo[k] = (n, diff)
    niveaux = {k: (v[0], "bulletin") for k, v in principal.items()}
    for k, v in histo.items():
        # On ne comble avec l'historique que si l'accord est bon (sinon on ne s'y fie pas).
        if k not in niveaux:
            niveaux[k] = (v[0], "historique")
    if any(a["accord"] < 0.9 for a in accords.values()):
        niveaux = {k: v for k, v in niveaux.items() if v[1] == "bulletin"}
        journal.append("historique des bulletins peu fiable (accord < 90 %) : non utilisé")
    stats = {"jours_lus": len(jours), "bulletins": sum(len(l) for l in lots), "non_estimes": non_estimes,
             "niveaux_bulletin": len(principal), "niveaux_historique": len(niveaux) - len(principal),
             "historique": accords}
    return niveaux, stats
