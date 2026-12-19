"""Météo passée au centre de chaque massif : API historique d'Open-Meteo (réanalyse ERA5 et dérivées).

https://open-meteo.com/en/docs/historical-weather-api — gratuit pour un usage non commercial,
données sous licence CC BY 4.0. Pour un usage commercial du modèle, prendre une offre Open-Meteo
ou lire ERA5 directement sur le Copernicus Climate Data Store.

Une seule requête par massif couvre toute la période. L'altitude passée à l'API sert à la
descente d'échelle de la température ; la neige et le vent restent ceux de la maille de la réanalyse.
"""

from __future__ import annotations

import json
import urllib.parse
import urllib.request
from datetime import date, timedelta
from pathlib import Path

URL = "https://archive-api.open-meteo.com/v1/archive"
QUOTIDIEN = ["snowfall_sum", "precipitation_sum", "rain_sum", "temperature_2m_max", "temperature_2m_min",
             "wind_speed_10m_max", "wind_gusts_10m_max", "wind_direction_10m_dominant", "shortwave_radiation_sum"]
UA = {"User-Agent": "labonnetrace-estimation/0.1 (+https://labonnetrace.fr)"}


def altitude(code: int) -> int:
    """Altitude de référence : vers les zones de départ, plus basse en Corse et dans les Pyrénées."""
    if code in (40, 41):
        return 1800
    if code >= 64:
        return 2000
    return 2200


def charger(code: int, lat: float, lon: float, debut: str, fin: str, cache: Path, journal: list):
    """Série quotidienne {variable: [valeurs]} + 'time', depuis le cache si possible."""
    f = cache / f"meteo_{code}.json"
    if f.exists():
        d = json.loads(f.read_text())
        if d.get("time") and d["time"][0] <= debut and d["time"][-1] >= fin:
            return d
    q = {"latitude": round(lat, 4), "longitude": round(lon, 4), "start_date": debut, "end_date": fin,
         "daily": ",".join(QUOTIDIEN), "timezone": "Europe/Paris", "elevation": altitude(code)}
    req = urllib.request.Request(URL + "?" + urllib.parse.urlencode(q), headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            d = json.loads(r.read().decode("utf-8")).get("daily") or {}
    except Exception as e:
        journal.append(f"météo massif {code} : {type(e).__name__} {str(e)[:80]}")
        return None
    cache.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(d))
    return d


def periode(saisons):
    debut = date(min(saisons), 10, 1)
    fin = min(date(max(saisons) + 1, 6, 15), date.today() - timedelta(days=6))  # ERA5 : ~5 jours de retard
    return debut.isoformat(), fin.isoformat()
