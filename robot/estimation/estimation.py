"""Estimation expérimentale du niveau de risque d'avalanche, en coulisse.

Rien n'est publié sur le site : le bulletin officiel reste la seule référence affichée.
Ce script mesure seulement si un modèle simple, nourri de météo passée, retrouve les niveaux
publiés par Météo-France, et à quel point il se trompe (surtout quand il sous-estime).

Commandes :
  python3 robot/estimation/estimation.py tout [--saisons 2017-2025] [--pas 3] [--massifs 8,9]
  python3 robot/estimation/estimation.py tout --demo      # données synthétiques, sans réseau

Sorties : robot/estimation/RAPPORT.md (commité) et robot/estimation/sorties/predictions_test.csv
(laissé en artefact du workflow). Le cache de téléchargement va dans robot/estimation/cache/.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
import bra_archive  # noqa: E402
import meteo  # noqa: E402
import modele  # noqa: E402

RACINE = ICI.parent.parent
NOMS_NIVEAUX = {1: "1 faible", 2: "2 limité", 3: "3 marqué", 4: "4 fort", 5: "5 très fort"}


def massifs_centres(filtre=None):
    """{code BRA: (id, lat, lon)} depuis assets/massifs.json (35 massifs)."""
    g = json.loads((RACINE / "assets" / "massifs.json").read_text())
    out = {}
    for f in g["features"]:
        p, geo = f["properties"], f["geometry"]
        polys = geo["coordinates"] if geo["type"] == "MultiPolygon" else [geo["coordinates"]]
        ring = max((p_[0] for p_ in polys), key=len)
        lon, lat = np.mean([c[0] for c in ring]), np.mean([c[1] for c in ring])
        if not filtre or p["code"] in filtre:
            out[p["code"]] = (p["id"], float(lat), float(lon))
    return out


# ---------- données synthétiques (mode --demo) ----------

def demo(saisons, codes, seed=1):
    """Météo et niveaux inventés, liés par une règle cachée + bruit : la chaîne doit battre le hasard."""
    rng = np.random.default_rng(seed)
    meteo_, niveaux = {}, {}
    for c in codes:
        debut, fin = date(min(saisons), 10, 1), date(max(saisons) + 1, 6, 15)
        jours = pd.date_range(debut, fin)
        n = len(jours)
        orage = rng.random(n) < 0.12
        hn = np.where(orage, rng.gamma(2.0, 12.0, n), 0) * np.where(jours.month.isin([11, 12, 1, 2, 3, 4]), 1, 0.2)
        tx = 2 + 8 * np.sin((jours.dayofyear - 20) / 365 * 2 * np.pi - np.pi / 2) * -1 + rng.normal(0, 3, n)
        vent = np.clip(rng.gamma(3, 9, n) + orage * 20, 0, 140)
        meteo_[c] = {"time": [d.date().isoformat() for d in jours], "snowfall_sum": hn.round(1).tolist(),
                     "precipitation_sum": (hn / 1.2 + (tx > 3) * orage * 5).round(1).tolist(),
                     "rain_sum": ((tx > 3) * orage * 5.0).round(1).tolist(), "temperature_2m_max": tx.round(1).tolist(),
                     "temperature_2m_min": (tx - 7).round(1).tolist(), "wind_speed_10m_max": vent.round(1).tolist(),
                     "wind_gusts_10m_max": (vent * 1.5).round(1).tolist(),
                     "wind_direction_10m_dominant": rng.integers(0, 360, n).tolist(),
                     "shortwave_radiation_sum": (10 + 8 * np.sin(jours.dayofyear / 365 * 2 * np.pi)).round(1).tolist()}
        s = pd.Series(hn, index=jours)
        hn3 = s.rolling(3, 1).sum().values
        drift = (pd.Series(hn * (vent >= 25), index=jours).rolling(3, 1).sum()).values
        warm = tx - np.roll(tx, 3)
        score = 1.4 + hn3 / 25 + drift / 30 + np.clip(warm, 0, None) / 6 + rng.normal(0, 0.45, n)
        niv = np.clip(np.round(score), 1, 5).astype(int)
        for d, v in zip(jours, niv):
            if (d.month >= 11 or d.month <= 5) and rng.random() > 0.03:  # quelques trous
                niveaux[(c, d.date().isoformat())] = (int(v), "bulletin")
    return meteo_, niveaux


# ---------- rapport ----------

def pc(x):
    return "–" if x is None or (isinstance(x, float) and np.isnan(x)) else f"{100 * x:.0f} %"


def tableau_scores(d):
    noms = {"modele_A": "Modèle A (météo seule)", "modele_B": "Modèle B (météo + niveau de la veille)",
            "persistance": "Référence : niveau de la veille", "climato": "Référence : niveau habituel du mois"}
    lignes = ["| | Jours | Justesse | À un niveau près | Sous-estime | Jours à 3+ vus à 2 ou moins |",
              "| --- | --- | --- | --- | --- | --- |"]
    for k, nom in noms.items():
        s = d.get(k) or {}
        if s:
            lignes.append(f"| {nom} | {s['n']} | {pc(s['justesse'])} | {pc(s['a_un_niveau'])} | {pc(s['sous_estime'])} | {pc(s['3plus_vus_2_ou_moins'])} |")
    return "\n".join(lignes)


def rapport(res, stats, journal, args, t):
    ok = res is not None
    L = [f"# Estimation expérimentale du niveau de risque — rapport", "",
         f"Généré le {datetime.now():%Y-%m-%d %H:%M}." + (" **Données synthétiques (mode démo) : ces chiffres ne disent rien de la réalité.**" if args.demo else ""), "",
         "> Rien de ceci n'est publié sur le site. Le bulletin officiel reste la seule référence affichée. "
         "Une estimation ne sera jamais montrée au public sans validation par des nivologues et des guides, "
         "et toujours comme une estimation, jamais à la place du bulletin.", "",
         "## Données", "",
         f"- Niveaux : archive des bulletins de Météo-France (Licence Ouverte 2.0), saisons {min(args.saisons_l)}-{max(args.saisons_l) + 1}, un jour téléchargé sur {args.pas}.",
         f"- Bulletins lus : {stats.get('bulletins', 0)} ; jours de risque « non estimé » exclus : {stats.get('non_estimes', 0)}.",
         f"- Niveaux retenus : {stats.get('niveaux_bulletin', 0)} tirés du bulletin du jour, {stats.get('niveaux_historique', 0)} tirés de l'historique 7 jours des bulletins suivants."]
    for ere, h in (stats.get("historique") or {}).items():
        L.append(f"- Historique {ere} : décalage retenu {h['decalage_jours']:+d} jour, accord avec le bulletin du jour {pc(h['accord'])} sur {h['paires']} paires.")
    L += ["- Météo : réanalyse Open-Meteo (ERA5 et dérivées) au centre de chaque massif, à 2200 m (2000 m Pyrénées, 1800 m Corse). Gratuit en non commercial ; licence à prendre pour un usage commercial.",
          f"- Lignes utilisées : {len(t)} (massif × jour avec niveau et météo).", ""]
    if not ok:
        L += ["## Résultats", "", "Pas assez de données pour évaluer (il faut au moins deux saisons de 200 jours)."]
    else:
        L += ["## Méthode", "",
              "- Forêts aléatoires (300 arbres, classes équilibrées), un modèle par grande région (Alpes du Nord, Alpes du Sud, Pyrénées, Corse ; modèle commun si trop peu de données), comme Pérez-Guillén et al. 2022 au SLF, en plus simple : pas de modèle de manteau neigeux.",
              "- Variables : neige fraîche sur 1, 3, 7 et 14 jours, pluie, températures et réchauffement sur 3 jours, nuits sans regel, vent et rafales, neige transportable par le vent, rayonnement, cumul de neige de la saison, date dans la saison, massif.",
              "- La météo est celle **observée** (réanalyse) le jour visé : c'est un exercice « a posteriori ». En vrai, il faudrait des prévisions, donc des résultats un peu moins bons.",
              "- Modèle A : météo seule. Modèle B : météo + niveau publié la veille (disponible en pratique pour estimer le lendemain).",
              f"- Évaluation : chaque saison laissée de côté à tour de rôle ({', '.join(f'{s}-{s + 1}' for s in res['saisons'])}), puis « comme en vrai » : entraîné sur les saisons passées seulement, testé sur la dernière. Comparé à deux références naïves.", "",
              "## Résultats : chaque saison laissée de côté", "", tableau_scores(res["toutes"]), "",
              f"## Résultats : dernière saison ({res['saisons'][-1]}-{res['saisons'][-1] + 1}), entraînement sur le passé seulement", "",
              tableau_scores(res["derniere"]) if res["derniere"] else "Pas assez de données.", "",
              "## Modèle A par région", "", "| Région | Jours | Justesse | À un niveau près | Sous-estime |", "| --- | --- | --- | --- | --- |"]
        for r, s in res["par_region"].items():
            L.append(f"| {modele.REGIONS.get(r, r)} | {s['n']} | {pc(s['justesse'])} | {pc(s['a_un_niveau'])} | {pc(s['sous_estime'])} |")
        for nom, key in (("Modèle A", "confusion_A"), ("Modèle B", "confusion_B")):
            m = res[key]
            L += ["", f"## Matrice de confusion, {nom} (lignes : bulletin ; colonnes : estimation)", "",
                  "| Bulletin \\ estimé | 1 | 2 | 3 | 4 | 5 |", "| --- | --- | --- | --- | --- | --- |"]
            for i in range(5):
                L.append(f"| {NOMS_NIVEAUX[i + 1]} | " + " | ".join(str(v) for v in m[i]) + " |")
        L += ["", "## Variables les plus utiles (modèle A)", ""]
        L += [f"{i + 1}. {n} ({v:.3f})" for i, (n, v) in enumerate(res["importance"])]
        L += ["", "## Lecture", "",
              "- Référence à battre : le niveau de la veille, qui a souvent raison parce que le niveau change peu d'un jour à l'autre. Un modèle qui ne le bat pas n'apporte rien pour le lendemain ; il peut encore servir pour J+2 et au-delà, où la veille n'est pas connue.",
              "- Chiffre clé de sécurité : la part des jours à 3 ou plus que le modèle voit à 2 ou moins. Elle doit être très faible avant toute utilisation.",
              "- Pour comparaison, le SLF obtient 74 à 78 % de justesse en Suisse avec des stations en altitude et un modèle de manteau neigeux."]
    L += ["", "## Limites", "",
          "- Météo de réanalyse à maille large (9 à 25 km) : la neige et le vent des crêtes sont mal vus.",
          "- Pas de manteau neigeux simulé, donc les couches fragiles persistantes échappent au modèle.",
          "- La cible est le niveau maximal du massif, sans altitude ni orientation.",
          "- Les saisons laissées de côté gardent des saisons futures dans l'entraînement : le résultat « dernière saison » est le plus honnête."]
    if journal:
        L += ["", "## Journal", ""] + [f"- {j}" for j in journal[-40:]]
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("commande", choices=["collecte", "tout"], help="collecte : télécharge seulement ; tout : collecte, entraîne, évalue")
    ap.add_argument("--saisons", default="2016-2025", help="première-dernière saison (2016 = hiver 2016-2017)")
    ap.add_argument("--pas", type=int, default=3, help="un jour téléchargé sur N (l'historique 7 jours comble les autres)")
    ap.add_argument("--massifs", default="", help="codes BRA séparés par des virgules (défaut : tous)")
    ap.add_argument("--demo", action="store_true", help="données synthétiques, sans réseau")
    ap.add_argument("--sortie", default=str(ICI))
    args = ap.parse_args(argv)
    a, b = (int(x) for x in args.saisons.split("-"))
    args.saisons_l = list(range(a, b + 1))
    filtre = {int(x) for x in args.massifs.split(",") if x.strip()} or None
    cache, journal = ICI / "cache", []
    M = massifs_centres(filtre)
    if args.demo:
        met, niveaux = demo(args.saisons_l, list(M)[:6])
        stats = {"bulletins": len(niveaux), "non_estimes": 0, "niveaux_bulletin": len(niveaux), "niveaux_historique": 0}
    else:
        niveaux, stats = bra_archive.collecter(args.saisons_l, args.pas, cache / "bra", journal)
        niveaux = {k: v for k, v in niveaux.items() if k[0] in M}
        debut, fin = meteo.periode(args.saisons_l)
        met = {c: meteo.charger(c, lat, lon, debut, fin, cache, journal) for c, (_, lat, lon) in M.items()}
    print(json.dumps({k: v for k, v in stats.items()}, ensure_ascii=False, default=str))
    if args.commande == "collecte":
        return 0
    t = modele.table(niveaux, {c: m for c, m in met.items() if m})
    out = modele.evaluer(t) if len(t) else None
    res, pred = out if out else (None, None)
    sortie = Path(args.sortie)
    (sortie / "RAPPORT.md").write_text(rapport(res, stats, journal, args, t), encoding="utf-8")
    if pred is not None:
        (sortie / "sorties").mkdir(parents=True, exist_ok=True)
        pred.assign(date=pred["date"].dt.date).to_csv(sortie / "sorties" / "predictions_test.csv", index=False)
    if res:
        print(json.dumps({"toutes": res["toutes"], "derniere": res["derniere"]}, ensure_ascii=False, indent=1, default=float))
    return 0


if __name__ == "__main__":
    sys.exit(main())
