"""Variables, modèles et évaluation de l'estimation expérimentale du niveau de risque.

Inspiré de Pérez-Guillén et al. 2022 (NHESS 22, 2031-2056, SLF) : forêts aléatoires entraînées sur
la météo et les niveaux publiés. Ici, version simple : météo de réanalyse au centre du massif,
pas de modèle de manteau neigeux (SNOWPACK), cible = niveau maximal du bulletin de Météo-France.
"""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

REGIONS = {"alpes-nord": "Alpes du Nord", "alpes-sud": "Alpes du Sud", "pyrenees": "Pyrénées", "corse": "Corse"}
MIN_REGION = 1500  # en dessous, la région utilise le modèle commun


def region(code: int) -> str:
    if code in (40, 41):
        return "corse"
    if code >= 64:
        return "pyrenees"
    return "alpes-nord" if code <= 12 else "alpes-sud"


def saison(d: pd.Timestamp) -> int:
    return d.year if d.month >= 9 else d.year - 1


def variables_massif(code: int, m: dict) -> pd.DataFrame:
    """Variables quotidiennes d'un massif à partir de la série Open-Meteo."""
    df = pd.DataFrame({k: pd.to_numeric(pd.Series(v), errors="coerce") for k, v in m.items() if k != "time"})
    df.index = pd.to_datetime(m["time"])
    g = lambda k: df[k] if k in df else pd.Series(np.nan, index=df.index)
    hn, pr, rain = g("snowfall_sum").fillna(0), g("precipitation_sum").fillna(0), g("rain_sum").fillna(0)
    tx, tn, vent, raf = g("temperature_2m_max"), g("temperature_2m_min"), g("wind_speed_10m_max"), g("wind_gusts_10m_max")
    dirv, ray = g("wind_direction_10m_dominant"), g("shortwave_radiation_sum")
    out = pd.DataFrame(index=df.index)
    out["hn1"], out["hn3"], out["hn7"], out["hn14"] = hn, hn.rolling(3, 1).sum(), hn.rolling(7, 1).sum(), hn.rolling(14, 1).sum()
    out["hn3_avant"] = out["hn3"].shift(3)
    out["pluie1"], out["pluie3"], out["precip3"] = rain, rain.rolling(3, 1).sum(), pr.rolling(3, 1).sum()
    out["tmax"], out["tmin"] = tx, tn
    out["tmax3"] = tx.rolling(3, 1).mean()
    out["rechauffement3"] = tx - tx.shift(3)
    out["tmin_pos3"] = (tn > 0).astype(float).rolling(3, 1).sum()  # nuits sans regel
    out["vent"], out["vent3"], out["rafale"] = vent, vent.rolling(3, 1).mean(), raf
    out["transport3"] = (hn * (vent >= 25)).rolling(3, 1).sum() + (out["hn7"] * (vent >= 40)) / 7  # neige déplaçable
    out["dir_sin"], out["dir_cos"] = np.sin(np.radians(dirv)), np.cos(np.radians(dirv))
    out["rayonnement"], out["rayonnement3"] = ray, ray.rolling(3, 1).mean()
    sais = out.index.map(saison)
    out["cumul_saison"] = hn.groupby(sais).cumsum()
    out["jour_saison"] = [(d - pd.Timestamp(year=s, month=11, day=1)).days for d, s in zip(out.index, sais)]
    out["massif"], out["region"], out["saison"] = code, region(code), sais
    return out


def table(niveaux: dict, meteo: dict) -> pd.DataFrame:
    """Une ligne par massif et par jour avec un niveau publié : variables + cible + niveau de la veille."""
    blocs = [variables_massif(c, m) for c, m in meteo.items() if m and m.get("time")]
    if not blocs:
        return pd.DataFrame()
    X = pd.concat(blocs)
    X["date"] = X.index
    lab = pd.DataFrame([(i, pd.Timestamp(d), n, s) for (i, d), (n, s) in niveaux.items()],
                       columns=["massif", "date", "niveau", "source"])
    veille = lab[["massif", "date", "niveau"]].copy()
    veille["date"] = veille["date"] + pd.Timedelta(days=1)
    veille = veille.rename(columns={"niveau": "veille"})
    t = lab.merge(X.reset_index(drop=True), on=["massif", "date"], how="inner")
    t = t.merge(veille, on=["massif", "date"], how="left")
    return t.sort_values(["massif", "date"]).reset_index(drop=True)


VARS_A = ["hn1", "hn3", "hn7", "hn14", "hn3_avant", "pluie1", "pluie3", "precip3", "tmax", "tmin", "tmax3",
          "rechauffement3", "tmin_pos3", "vent", "vent3", "rafale", "transport3", "dir_sin", "dir_cos",
          "rayonnement", "rayonnement3", "cumul_saison", "jour_saison", "massif"]
VARS_B = VARS_A + ["veille"]


def foret(seed=0):
    return RandomForestClassifier(n_estimators=300, min_samples_leaf=3, class_weight="balanced_subsample",
                                  n_jobs=-1, random_state=seed)


def _xy(df, cols):
    X = df[cols].astype(float)
    return X.fillna(X.median()).fillna(0).values, df["niveau"].values


def ajuster_predire(train, test, cols):
    """Un modèle par grande région (ou commun si la région manque de données), prédictions sur test."""
    pred = pd.Series(np.nan, index=test.index)
    commun = None
    for r in test["region"].unique():
        tr, te = train[train["region"] == r], test[test["region"] == r]
        if len(tr) >= MIN_REGION and tr["niveau"].nunique() > 1:
            mdl = foret().fit(*_xy(tr, cols))
        else:
            if commun is None:
                commun = foret().fit(*_xy(train, cols))
            mdl = commun
        pred[te.index] = mdl.predict(_xy(te, cols)[0])
    return pred.astype(int)


def scores(vrai, pred):
    vrai, pred = np.asarray(vrai), np.asarray(pred)
    n = len(vrai)
    if not n:
        return {}
    haut = vrai >= 3
    return {"n": int(n), "justesse": float((vrai == pred).mean()), "a_un_niveau": float((abs(vrai - pred) <= 1).mean()),
            "sous_estime": float((pred < vrai).mean()), "sur_estime": float((pred > vrai).mean()),
            "jours_3plus": int(haut.sum()),
            "3plus_vus_2_ou_moins": float((pred[haut] <= 2).mean()) if haut.any() else float("nan")}


def confusion(vrai, pred):
    m = np.zeros((5, 5), dtype=int)
    for v, p in zip(vrai, pred):
        if 1 <= v <= 5 and 1 <= p <= 5:
            m[v - 1, p - 1] += 1
    return m


def evaluer(t: pd.DataFrame):
    """Validation « saison laissée de côté » et « dernière saison », modèles A et B, références naïves."""
    t = t.copy()
    saisons = sorted(s for s, n in t.groupby("saison").size().items() if n >= 200)
    eval_rows = []
    for s in saisons:
        tr, te = t[t["saison"] != s], t[t["saison"] == s]
        if tr["niveau"].nunique() < 2:
            continue
        te = te.copy()
        te["modele_A"] = ajuster_predire(tr, te, VARS_A)
        te["modele_B"] = ajuster_predire(tr, te, VARS_B)
        eval_rows.append(te)
    if not eval_rows:
        return None
    E = pd.concat(eval_rows)
    # Référence « climatologie » : niveau le plus fréquent du massif pour ce mois, hors saison testée.
    E["climato"] = 0
    for s in E["saison"].unique():
        tr = t[t["saison"] != s]
        mode = tr.groupby(["massif", tr["date"].dt.month])["niveau"].agg(lambda x: x.mode().iloc[0])
        idx = E["saison"] == s
        E.loc[idx, "climato"] = [mode.get((m, d.month), 2) for m, d in zip(E.loc[idx, "massif"], E.loc[idx, "date"])]
    comparables = E[E["veille"].notna()].copy()
    comparables["persistance"] = comparables["veille"].astype(int)
    res = {"saisons": saisons, "toutes": {}, "derniere": {}}
    for nom in ["modele_A", "modele_B", "persistance", "climato"]:
        res["toutes"][nom] = scores(comparables["niveau"], comparables[nom])
    # « Comme en vrai » : entraîné seulement sur les saisons passées, testé sur la dernière.
    der = comparables[comparables["saison"] == saisons[-1]].copy()
    passe = t[t["saison"] < saisons[-1]]
    if len(der) and len(passe) and passe["niveau"].nunique() > 1:
        der["modele_A"] = ajuster_predire(passe, der, VARS_A)
        der["modele_B"] = ajuster_predire(passe, der, VARS_B)
        for nom in ["modele_A", "modele_B", "persistance", "climato"]:
            res["derniere"][nom] = scores(der["niveau"], der[nom])
    res["par_region"] = {r: scores(g["niveau"], g["modele_A"]) for r, g in comparables.groupby("region")}
    res["confusion_A"] = confusion(comparables["niveau"], comparables["modele_A"])
    res["confusion_B"] = confusion(comparables["niveau"], comparables["modele_B"])
    # Importance des variables du modèle A entraîné sur tout
    full = foret().fit(*_xy(t, VARS_A))
    res["importance"] = sorted(zip(VARS_A, full.feature_importances_), key=lambda x: -x[1])[:10]
    cols = ["massif", "region", "date", "saison", "source", "niveau", "veille", "persistance", "climato", "modele_A", "modele_B"]
    return res, comparables[cols]
