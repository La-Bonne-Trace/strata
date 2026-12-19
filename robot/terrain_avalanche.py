#!/usr/bin/env python3
"""Carte du terrain avalancheux (bêta) pour un massif français.

Inspirée de la méthode publiée par le SLF pour la Suisse (cartes CAT : Harvey et al., ISSW 2018 ;
version 2 à l'ISSW 2024) et du routage de Flow-Py (D'Amboise et al., GMD 2022). Ce n'est PAS la
carte du SLF : c'est une approximation simplifiée, calculée avec les données ouvertes de l'IGN.

Trois classes, pour des avalanches de taille moyenne à grande (taille 3, typiques des accidents) :
  départ         : pente 30 à 55°, terrain assez régulier, hors forêt dense, surface minimale ;
  à distance     : pente plus douce (25 à 30°) à moins de 50 m d'une zone de départ ;
  écoulement     : terrain atteint depuis une zone de départ, tant que la ligne d'énergie
                   reste au-dessus du sol (angle de parcours alpha, comme dans Flow-Py).

Elle décrit le terrain, pas le danger du jour, et ne dit jamais qu'une pente est sûre.

Usage :
  python3 robot/terrain_avalanche.py --massifs belledonne,maurienne      # calcul + tuiles, en une fois
  python3 robot/terrain_avalanche.py --list all                          # massifs à calculer (pour la matrice)
  python3 robot/terrain_avalanche.py --classes-only /tmp/cls --massifs belledonne   # classes -> GeoTIFF
  python3 robot/terrain_avalanche.py --tiles-from /tmp/cls/*.tif         # fusion des classes -> tuiles
  python3 robot/terrain_avalanche.py --estimate                          # taille estimée des tuiles
  python3 robot/terrain_avalanche.py --demo --out /tmp/terrain-demo
Tuiles : une seule pyramide « france » (assets/terrain-avalanche/france/z/x/y.png), PNG en palette
4 couleurs (2 bits). Là où deux massifs se recouvrent, on garde la classe la plus grave.
Dépendances : numpy scipy rasterio Pillow (numba conseillé, sinon très lent sur un massif entier).
"""
import argparse, io, json, math, os, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone

import numpy as np
from scipy import ndimage

try:
    from numba import njit
except Exception:  # sans numba : même code, en Python pur (suffisant pour la démo)
    def njit(*a, **k):
        if a and callable(a[0]):
            return a[0]
        return lambda f: f

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "LaBonneTrace-terrain/0.1 (+https://labonnetrace.fr)"}

# Paramètres de la méthode (bêta : à ajuster avec les guides et pisteurs).
P = dict(
    pente_min=30.0, pente_max=55.0,   # zones de départ (degrés)
    vrm_max=0.04,                     # rugosité maximale (VRM) : au-delà, falaise ou chaos rocheux
    surface_min=600.0,                # m², surface minimale d'une zone de départ
    dist_min=25.0, dist_rayon=50.0,   # déclenchement à distance : pente >= 25°, à moins de 50 m d'un départ
    alpha=28.0,                       # angle de parcours limite (taille 3)
    zlim=100.0,                       # hauteur d'énergie maximale (m) : plafonne la vitesse (~44 m/s)
    friction_foret=6.0,               # degrés de frottement en plus dans la forêt dense
    etalement=0.55,                   # 0..1 : part de la plus forte pente exigée pour s'étaler latéralement
)
# Codes internes : plus le code est grand, plus il est prioritaire (sert au sous-échantillonnage "max").
NONE, RUN, REMOTE, REL = 0, 1, 2, 3
COLORS = {REL: (214, 0, 110, 170), REMOTE: (245, 140, 0, 150), RUN: (40, 110, 220, 110)}

WMS = "https://data.geopf.fr/wms-r"
WCS = "https://data.geopf.fr/wcs"
WFS = "https://data.geopf.fr/wfs/ows"
LAYER_DEM = os.environ.get("TA_DEM_LAYER", "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES")
LAYER_FOREST = os.environ.get("TA_FOREST_LAYER", "LANDCOVER.FORESTINVENTORY.V2:formation_vegetale")


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def get(url, timeout=120, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.read(), r.headers.get("Content-Type", "")
        except Exception as e:
            if i == tries - 1:
                raise
            log("  nouvel essai :", type(e).__name__, str(e)[:80])
            time.sleep(3 * (i + 1))


# ---------------------------------------------------------------- données IGN

def fetch_dem_piece(x0, y0, x1, y1, w, h):
    """Relief RGE ALTI (Lambert-93) pour une emprise, en float32. WMS-R (BIL) puis WCS (GeoTIFF)."""
    q = dict(SERVICE="WMS", VERSION="1.3.0", REQUEST="GetMap", LAYERS=LAYER_DEM, STYLES="",
             FORMAT="image/x-bil;bits=32", CRS="EPSG:2154", BBOX=f"{x0},{y0},{x1},{y1}", WIDTH=w, HEIGHT=h)
    try:
        b, ct = get(WMS + "?" + urllib.parse.urlencode(q))
        if len(b) == w * h * 4:
            a = np.frombuffer(b, dtype="<f4").reshape(h, w).astype(np.float32)
            if np.nanmax(a) > 9000 or np.nanmax(a) < -500:   # mauvais boutisme
                a = np.frombuffer(b, dtype=">f4").reshape(h, w).astype(np.float32)
            return a
        log("  WMS-R : réponse inattendue", ct, len(b))
    except Exception as e:
        log("  WMS-R indisponible :", type(e).__name__, str(e)[:80])
    import rasterio
    q = [("SERVICE", "WCS"), ("VERSION", "2.0.1"), ("REQUEST", "GetCoverage"), ("COVERAGEID", LAYER_DEM),
         ("FORMAT", "image/geotiff"), ("SUBSET", f"x({x0},{x1})"), ("SUBSET", f"y({y0},{y1})"),
         ("SCALESIZE", f"x({w}),y({h})")]
    b, ct = get(WCS + "?" + urllib.parse.urlencode(q))
    with rasterio.MemoryFile(b) as mf, mf.open() as ds:
        return ds.read(1, out_shape=(h, w)).astype(np.float32)


CACHE = os.environ.get("TA_CACHE", "")   # dossier de cache du relief et de la forêt (Actions : actions/cache)


def _ckey(kind, *v):
    return os.path.join(CACHE, kind + "_" + "_".join(f"{x:.0f}" if isinstance(x, float) else str(x) for x in v))


def fetch_dem(x0, y0, x1, y1, res, piece=2000):
    if CACHE:
        # Cache compact : décimètres en uint16 (0 à 6553 m, précision 10 cm), 65535 = pas de donnée, compressé.
        k = _ckey("dem", x0, y0, x1, y1, res) + ".npz"
        if os.path.exists(k):
            d = np.load(k)["dm"]
            a = d.astype(np.float32) / 10
            a[d == 65535] = np.nan
            return a
        a = _fetch_dem(x0, y0, x1, y1, res, piece)
        os.makedirs(CACHE, exist_ok=True)
        d = np.where(np.isfinite(a), np.clip(np.round(np.nan_to_num(a) * 10), 0, 65534), 65535).astype(np.uint16)
        np.savez_compressed(k, dm=d)
        return a
    return _fetch_dem(x0, y0, x1, y1, res, piece)


def _fetch_dem(x0, y0, x1, y1, res, piece=2000):
    W, H = int(round((x1 - x0) / res)), int(round((y1 - y0) / res))
    out = np.full((H, W), np.nan, np.float32)
    for r in range(0, H, piece):
        for c in range(0, W, piece):
            w, h = min(piece, W - c), min(piece, H - r)
            px0, px1 = x0 + c * res, x0 + (c + w) * res
            py1, py0 = y1 - r * res, y1 - (r + h) * res
            out[r:r + h, c:c + w] = fetch_dem_piece(px0, py0, px1, py1, w, h)
    out[(out < -500) | (out > 6000)] = np.nan
    return out


def fetch_forest(x0, y0, x1, y1, transform, shape):
    if CACHE:
        k = _ckey("foret", x0, y0, x1, y1, *shape) + ".npy"
        if os.path.exists(k):
            return np.unpackbits(np.load(k))[: shape[0] * shape[1]].reshape(shape).astype(bool)
        a = _fetch_forest(x0, y0, x1, y1, transform, shape)
        if a is not None:
            os.makedirs(CACHE, exist_ok=True)
            np.save(k, np.packbits(a))
            return a
        return np.zeros(shape, bool)
    a = _fetch_forest(x0, y0, x1, y1, transform, shape)
    return np.zeros(shape, bool) if a is None else a


def _fetch_forest(x0, y0, x1, y1, transform, shape):
    """Forêt dense (formations fermées de la BD Forêt V2) rastérisée. None si le service ne répond pas
    (pas mis en cache, pour réessayer au prochain passage)."""
    from rasterio import features
    geoms, start = [], 0
    try:
        while True:
            q = dict(SERVICE="WFS", VERSION="2.0.0", REQUEST="GetFeature", TYPENAMES=LAYER_FOREST,
                     OUTPUTFORMAT="application/json", SRSNAME="EPSG:2154", COUNT=5000, STARTINDEX=start,
                     BBOX=f"{x0},{y0},{x1},{y1},urn:ogc:def:crs:EPSG::2154")
            b, _ = get(WFS + "?" + urllib.parse.urlencode(q))
            fs = json.loads(b).get("features", [])
            for f in fs:
                pr = {k.lower(): v for k, v in (f.get("properties") or {}).items()}
                code, lib = str(pr.get("code_tfv") or ""), str(pr.get("tfv") or "").lower()
                if f.get("geometry") and (code.startswith("FF") or "fermée" in lib):
                    geoms.append((f["geometry"], 1))
            if len(fs) < 5000:
                break
            start += 5000
    except Exception as e:
        log("  forêt indisponible (calcul sans masque forêt) :", type(e).__name__, str(e)[:80])
        return None
    if not geoms:
        return np.zeros(shape, bool)
    return features.rasterize(geoms, out_shape=shape, transform=transform, fill=0, dtype="uint8").astype(bool)


# ---------------------------------------------------------------- terrain

def slope_deg(z, res):
    zs = ndimage.gaussian_filter(np.nan_to_num(z, nan=float(np.nanmean(z))), 1.0)
    gy, gx = np.gradient(zs, res)
    return np.degrees(np.arctan(np.hypot(gx, gy))).astype(np.float32), zs, gx, gy


def vrm(gx, gy, size=3):
    """Vector Ruggedness Measure (Sappington et al. 2007) : 0 = lisse, ~0.1 = très accidenté."""
    n = np.sqrt(gx ** 2 + gy ** 2 + 1)
    x, y, zc = -gx / n, -gy / n, 1 / n
    m = lambda a: ndimage.uniform_filter(a, size)
    return (1 - np.sqrt(m(x) ** 2 + m(y) ** 2 + m(zc) ** 2)).astype(np.float32)


@njit(cache=True)
def _runout(z, start, forest, order, res, tan_a, tan_f, zlim, spread):
    """Ligne d'énergie propagée vers l'aval, cellules traitées de la plus haute à la plus basse.
    h = hauteur de la ligne d'énergie au-dessus du sol ; une cellule est atteinte si h >= 0."""
    H, W = z.shape
    h = np.full((H, W), -1.0, np.float32)
    for k in range(order.shape[0]):
        i = order[k] // W
        j = order[k] % W
        if start[i, j] and h[i, j] < 0:
            h[i, j] = 0.0
        if h[i, j] < 0:
            continue
        zi = z[i, j]
        smax = 0.0
        for di in range(-1, 2):
            for dj in range(-1, 2):
                if di == 0 and dj == 0:
                    continue
                a, b = i + di, j + dj
                if a < 0 or b < 0 or a >= H or b >= W:
                    continue
                d = res * (1.4142135 if di != 0 and dj != 0 else 1.0)
                s = (zi - z[a, b]) / d
                if s > smax:
                    smax = s
        if smax <= 0:
            continue
        for di in range(-1, 2):
            for dj in range(-1, 2):
                if di == 0 and dj == 0:
                    continue
                a, b = i + di, j + dj
                if a < 0 or b < 0 or a >= H or b >= W:
                    continue
                d = res * (1.4142135 if di != 0 and dj != 0 else 1.0)
                drop = zi - z[a, b]
                if drop <= 0 or drop / d < spread * smax:
                    continue
                hn = h[i, j] + drop - d * tan_a
                if forest[a, b]:
                    hn -= d * tan_f
                if hn > zlim:
                    hn = zlim
                if hn > h[a, b]:
                    h[a, b] = hn
    return h


def classify(z, forest, res, p=P):
    """Classes du terrain avalancheux pour un bloc de relief (Lambert-93, maille res)."""
    nan = ~np.isfinite(z)
    sl, zs, gx, gy = slope_deg(z, res)
    rug = vrm(gx, gy)
    rel = (sl >= p["pente_min"]) & (sl <= p["pente_max"]) & (rug <= p["vrm_max"]) & ~forest & ~nan
    rel = ndimage.binary_opening(rel, iterations=1)
    lab, n = ndimage.label(rel)
    if n:
        size = np.bincount(lab.ravel()) * res * res
        keep = size >= p["surface_min"]
        keep[0] = False
        rel = keep[lab]
    r = max(1, int(round(p["dist_rayon"] / res)))
    yy, xx = np.ogrid[-r:r + 1, -r:r + 1]
    near = ndimage.binary_dilation(rel, structure=(xx * xx + yy * yy) <= r * r)
    remote = near & ~rel & (sl >= p["dist_min"]) & ~forest & ~nan
    order = np.argsort(-zs, axis=None, kind="stable").astype(np.int64)
    h = _runout(zs.astype(np.float32), rel, forest, order, float(res), math.tan(math.radians(p["alpha"])),
                math.tan(math.radians(p["friction_foret"])), float(p["zlim"]), float(p["etalement"]))
    run = (h >= 0) & ~rel & ~nan
    out = np.zeros(z.shape, np.uint8)
    out[run] = RUN
    out[remote] = REMOTE
    out[rel] = REL
    return out


# ---------------------------------------------------------------- massif entier, par blocs

def massif_feature(mid):
    g = json.load(open(os.path.join(ROOT, "assets", "massifs.json"), encoding="utf-8"))
    for f in g["features"]:
        if f["properties"].get("id") == mid:
            return f
    raise SystemExit(f"massif inconnu : {mid}")


def run_massif(mid, res, block=3000, overlap=400, buffer_m=1000.0):
    from rasterio import features, transform as rtr
    from rasterio.warp import transform_geom
    f = massif_feature(mid)
    g = transform_geom("EPSG:4326", "EPSG:2154", f["geometry"])
    xs = [p[0] for poly in g["coordinates"] for ring in poly for p in ring]
    ys = [p[1] for poly in g["coordinates"] for ring in poly for p in ring]
    x0, x1 = math.floor((min(xs) - buffer_m) / res) * res, math.ceil((max(xs) + buffer_m) / res) * res
    y0, y1 = math.floor((min(ys) - buffer_m) / res) * res, math.ceil((max(ys) + buffer_m) / res) * res
    W, H = int((x1 - x0) / res), int((y1 - y0) / res)
    T = rtr.from_origin(x0, y1, res, res)
    log(f"{mid} : {W}×{H} cellules de {res} m")
    inside = features.rasterize([(g, 1)], out_shape=(H, W), transform=T, fill=0, dtype="uint8").astype(bool)
    inside = ndimage.binary_dilation(inside, iterations=int(buffer_m / res))
    cls = np.zeros((H, W), np.uint8)
    for r in range(0, H, block):
        for c in range(0, W, block):
            r0, c0 = max(0, r - overlap), max(0, c - overlap)
            r1, c1 = min(H, r + block + overlap), min(W, c + block + overlap)
            if not inside[r:min(H, r + block), c:min(W, c + block)].any():
                continue
            bx0, bx1 = x0 + c0 * res, x0 + c1 * res
            by1, by0 = y1 - r0 * res, y1 - r1 * res
            log(f"  bloc {r // block},{c // block} : relief…")
            z = fetch_dem(bx0, by0, bx1, by1, res)
            if not np.isfinite(z).any():
                continue
            fo = fetch_forest(bx0, by0, bx1, by1, rtr.from_origin(bx0, by1, res, res), z.shape)
            log(f"  bloc {r // block},{c // block} : calcul ({int(fo.mean() * 100)} % de forêt dense)")
            k = classify(z, fo, res)
            rr, cc = r - r0, c - c0
            hh, ww = min(block, H - r), min(block, W - c)
            cls[r:r + hh, c:c + ww] = k[rr:rr + hh, cc:cc + ww]
    cls[~inside] = NONE
    return cls, T


# ---------------------------------------------------------------- tuiles web

def tile_bounds(x, y, z):
    n = 2 ** z
    lon0, lon1 = x / n * 360 - 180, (x + 1) / n * 360 - 180
    lat = lambda t: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * t / n))))
    return lon0, lat(y + 1), lon1, lat(y)


def lonlat_tile(lon, lat, z):
    n = 2 ** z
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)


KEY = "france"          # une seule pyramide pour tous les massifs (le calque de la carte la lit comme un « massif »)
PAL_ALPHA = bytes([0] + [COLORS[k][3] for k in (RUN, REMOTE, REL)])   # transparence par index de palette


def png_bytes(arr):
    """Tuile 256×256 en palette 4 couleurs (2 bits), index = code de classe."""
    from PIL import Image
    im = Image.fromarray(arr, "P")
    pal = [0, 0, 0]
    for k in (RUN, REMOTE, REL):
        pal += list(COLORS[k][:3])
    im.putpalette(pal + [0] * (768 - len(pal)))
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True, bits=2, transparency=PAL_ALPHA)
    return buf.getvalue()


def read_tile(path):
    from PIL import Image
    im = Image.open(path)
    if im.mode == "P":
        return np.asarray(im, np.uint8).copy()
    # ancienne tuile RGBA (chantier C) : on retrouve la classe par la couleur
    a = np.asarray(im.convert("RGBA"))
    out = np.zeros(a.shape[:2], np.uint8)
    for k, c in COLORS.items():
        out[(a[..., 0] == c[0]) & (a[..., 1] == c[1]) & (a[..., 2] == c[2]) & (a[..., 3] > 0)] = k
    return out


def coarse(cls, zmax, z, run_min_zoom):
    """Aux petits zooms, l'écoulement peut être fondu (plus léger) : option --run-min-zoom."""
    if z < run_min_zoom:
        cls = cls.copy()
        cls[cls == RUN] = NONE
    return cls


def write_tiles(cls, T, crs, out_dir, name, zmin, zmax, key=KEY, run_min_zoom=0):
    """Écrit (ou fusionne, classe la plus grave par pixel) les tuiles d'un raster de classes."""
    from rasterio.warp import reproject, Resampling, transform_bounds, transform as wtr
    from rasterio import transform as rtr
    H, W = cls.shape
    b = rtr.array_bounds(H, W, T)
    lon0, lat0, lon1, lat1 = transform_bounds(crs, "EPSG:4326", *b)
    n_new = n_merged = 0
    for z in range(zmin, zmax + 1):
        src = coarse(cls, zmax, z, run_min_zoom)
        tx0, ty0 = lonlat_tile(lon0, lat1, z)
        tx1, ty1 = lonlat_tile(lon1, lat0, z)
        for tx in range(tx0, tx1 + 1):
            for ty in range(ty0, ty1 + 1):
                w, s_, e, n = tile_bounds(tx, ty, z)
                (mx0, mx1), (my0, my1) = wtr("EPSG:4326", "EPSG:3857", [w, e], [s_, n])
                dst = np.zeros((256, 256), np.uint8)
                reproject(src, dst, src_transform=T, src_crs=crs,
                          dst_transform=rtr.from_bounds(mx0, my0, mx1, my1, 256, 256), dst_crs="EPSG:3857",
                          resampling=Resampling.max if z < zmax else Resampling.nearest, src_nodata=None, dst_nodata=None)
                if not dst.any():
                    continue
                d = os.path.join(out_dir, key, str(z), str(tx))
                f = os.path.join(d, f"{ty}.png")
                if os.path.exists(f):
                    old = read_tile(f)
                    m = np.maximum(old, dst)
                    if np.array_equal(m, old):
                        continue
                    dst, n_merged = m, n_merged + 1
                else:
                    n_new += 1
                os.makedirs(d, exist_ok=True)
                with open(f, "wb") as fh:
                    fh.write(png_bytes(dst))
    log(f"  {name} : {n_new} tuiles nouvelles, {n_merged} fusionnées")
    return {"bounds": [round(lat0, 5), round(lon0, 5), round(lat1, 5), round(lon1, 5)],
            "stats": {k: round(float((cls == v).mean() * 100), 2) for k, v in
                      (("depart", REL), ("distance", REMOTE), ("ecoulement", RUN))}}


def param_hash(p=P):
    import hashlib
    return hashlib.sha1(json.dumps(p, sort_keys=True).encode()).hexdigest()[:10]


def load_index(out_dir):
    try:
        return json.load(open(os.path.join(out_dir, "index.json"), encoding="utf-8"))
    except Exception:
        return {}


def save_index(out_dir, name=None, entry=None, demo=False, res=None, zmin=12, zmax=15):
    """index.json : « massifs » = la pyramide fusionnée (lue par la carte), « calcules » = détail par massif."""
    idx = load_index(out_dir)
    calc = idx.get("calcules", {})
    for k, v in (idx.get("massifs") or {}).items():   # ancien format (un dossier par massif) : on garde la trace
        if k != KEY and k not in calc:
            calc[k] = {"bounds": v.get("bounds"), "stats": v.get("stats"), "ancien_format": True}
    if name:
        calc[name] = dict(entry, date=datetime.now(timezone.utc).strftime("%Y-%m-%d"), res=res, param_hash=param_hash())
    # Liste des tuiles existantes, par zoom (la carte ne demande que celles-là).
    root, tiles, lat0 = os.path.join(out_dir, KEY), {}, []
    for z in sorted(os.listdir(root), key=int) if os.path.isdir(root) else []:
        lst = []
        for x in sorted(os.listdir(os.path.join(root, z)), key=int):
            for y in sorted(os.listdir(os.path.join(root, z, x)), key=lambda t: int(t.split(".")[0])):
                lst.append(f"{x}/{y.split('.')[0]}")
        tiles[z] = lst
    bs = [c["bounds"] for c in calc.values() if c.get("bounds") and not c.get("ancien_format")]
    bounds = [min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)] if bs else None
    zs = [int(z) for z in tiles] or [zmin, zmax]
    idx.update({"maj": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "version": "beta-2",
                "methode": "Inspirée des cartes CAT du SLF (Harvey et al. 2018, 2024) et de Flow-Py ; données IGN RGE ALTI et BD Forêt.",
                "parametres": P, "param_hash": param_hash(),
                "massifs": {KEY: {"bounds": bounds, "zmin": min(zs), "zmax": max(zs), "tiles": tiles}} if bounds else {},
                "calcules": calc})
    if demo:
        idx["demo"] = True
    os.makedirs(out_dir, exist_ok=True)
    json.dump(idx, open(os.path.join(out_dir, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return idx


# ---------------------------------------------------------------- étapes pour la matrice GitHub Actions

def all_massifs():
    g = json.load(open(os.path.join(ROOT, "assets", "massifs.json"), encoding="utf-8"))
    return [f["properties"]["id"] for f in g["features"]]


def to_compute(spec, out_dir, force=False):
    """Liste des massifs à calculer : « all » = tous ; on saute ceux déjà faits avec les mêmes paramètres."""
    ids = all_massifs() if spec.strip() in ("all", "tous", "*") else [m.strip() for m in spec.split(",") if m.strip()]
    known = set(all_massifs())
    bad = [m for m in ids if m not in known]
    if bad:
        raise SystemExit(f"massifs inconnus : {', '.join(bad)}")
    if force:
        return ids
    calc, h = load_index(out_dir).get("calcules", {}), param_hash()
    return [m for m in ids if (calc.get(m) or {}).get("param_hash") != h]


def save_classes(path, cls, T, meta):
    import rasterio
    with rasterio.open(path, "w", driver="GTiff", height=cls.shape[0], width=cls.shape[1], count=1, dtype="uint8",
                       crs="EPSG:2154", transform=T, compress="deflate", predictor=1, zlevel=9, tiled=True) as ds:
        ds.write(cls, 1)
        ds.update_tags(**{k: json.dumps(v) for k, v in meta.items()})


def load_classes(path):
    import rasterio
    with rasterio.open(path) as ds:
        return ds.read(1), ds.transform, str(ds.crs), {k: json.loads(v) for k, v in ds.tags().items() if k in ("massif", "res")}


def migrate_old(out_dir):
    """Ancien format (un dossier par massif, tuiles RGBA) : fusion dans la pyramide unique, puis suppression."""
    import shutil
    for k in list((load_index(out_dir).get("massifs") or {})):
        d = os.path.join(out_dir, k)
        if k == KEY or not os.path.isdir(d):
            continue
        n = 0
        for dp, _, fs in os.walk(d):
            for fn in fs:
                if not fn.endswith(".png"):
                    continue
                src = os.path.join(dp, fn)
                dst = os.path.join(out_dir, KEY, os.path.relpath(src, d))
                a = read_tile(src)
                if os.path.exists(dst):
                    a = np.maximum(a, read_tile(dst))
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                with open(dst, "wb") as fh:
                    fh.write(png_bytes(a))
                n += 1
        shutil.rmtree(d)
        log(f"  ancien format : {k} ({n} tuiles) fusionné dans {KEY}")


def tiles_from(paths, out_dir, zmin, zmax, reset=False, run_min_zoom=0):
    import shutil
    migrate_old(out_dir)
    if reset and os.path.isdir(os.path.join(out_dir, KEY)):
        shutil.rmtree(os.path.join(out_dir, KEY))
        idx = load_index(out_dir)
        idx["calcules"] = {}
        json.dump(idx, open(os.path.join(out_dir, "index.json"), "w", encoding="utf-8"), ensure_ascii=False)
    for pth in paths:
        cls, T, crs, meta = load_classes(pth)
        name = meta.get("massif") or os.path.splitext(os.path.basename(pth))[0]
        entry = write_tiles(cls, T, crs, out_dir, name, zmin, zmax, run_min_zoom=run_min_zoom)
        save_index(out_dir, name, entry, res=meta.get("res"), zmin=zmin, zmax=zmax)


# ---------------------------------------------------------------- budget de stockage

def massif_names():
    """Noms lisibles des massifs (data.json, en lecture seule), sinon l'identifiant."""
    try:
        d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8"))
        return {m["id"]: m.get("nom", m["id"]) for m in d.get("massifs", [])}
    except Exception:
        return {}


def massif_areas():
    """Surface (km²) de chaque massif, avec la marge de 1 km du calcul (approximation équirectangulaire)."""
    g = json.load(open(os.path.join(ROOT, "assets", "massifs.json"), encoding="utf-8"))
    noms, out = massif_names(), {}
    for f in g["features"]:
        geom = f["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        area, per = 0.0, 0.0
        for poly in polys:
            for i, ring in enumerate(poly):
                lat0 = math.radians(sum(p[1] for p in ring) / len(ring))
                kx, ky = 111.32 * math.cos(lat0), 110.57
                pts = [(p[0] * kx, p[1] * ky) for p in ring]
                a = 0.5 * sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))
                area += abs(a) * (-1 if i else 1)
                if not i:
                    per += sum(math.hypot(x1 - x0, y1 - y0) for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))
        mid = f["properties"]["id"]
        out[mid] = (f["properties"].get("nom") or noms.get(mid, mid), area + per * 1.0)
    return out


def tree_size(root):
    tot = {}
    for dp, _, fs in os.walk(root):
        for f in fs:
            if f.endswith(".png"):
                z = os.path.relpath(dp, root).split(os.sep)[0]
                n, s_ = tot.get(z, (0, 0))
                tot[z] = (n + 1, s_ + os.path.getsize(os.path.join(dp, f)))
    return tot


def estimate(zmin, zmax, run_min_zoom=0, terrain_frac=0.55, rough=True):
    """Mesure la taille des tuiles sur le relief synthétique (36 km², quasi tout en terrain classé) puis
    extrapole à chaque massif. terrain_frac = part supposée de la surface d'un massif couverte par une classe
    (les fonds de vallée, forêts et plateaux n'en ont pas ; hypothèse prudente, à corriger après un vrai calcul)."""
    import tempfile
    from rasterio import transform as rtr
    from rasterio.warp import transform as wtr
    res = 5.0
    z, forest = synthetic_rough(res) if rough else synthetic(res)
    cls = classify(z, forest, res)
    sl = slope_deg(z, res)[0]
    log("relief d'estimation :", f"pente médiane {np.median(sl):.0f}°, >30° : {(sl > 30).mean() * 100:.0f} %,",
        {k: f"{(cls == v).mean() * 100:.0f} %" for k, v in (("départ", REL), ("distance", REMOTE), ("écoulement", RUN))})
    (x0,), (y0,) = wtr("EPSG:4326", "EPSG:2154", [5.98], [45.27])
    T = rtr.from_origin(x0, y0, res, res)
    with tempfile.TemporaryDirectory() as d:
        write_tiles(cls, T, "EPSG:2154", d, "demo", zmin, zmax, run_min_zoom=run_min_zoom)
        st = tree_size(os.path.join(d, KEY))
    area_demo = (z.shape[0] * res / 1000) ** 2 * float((cls > 0).mean())   # km² effectivement classés
    per_km2 = {zz: s_ / area_demo for zz, (n, s_) in st.items()}
    tot_km2 = sum(per_km2.values())
    log("mesure sur la démo :", {zz: f"{st[zz][0]} tuiles, {st[zz][1] / 1024:.0f} Ko" for zz in sorted(st, key=int)},
        f"→ {tot_km2 / 1024:.1f} Ko par km² classé")
    rows, total = [], 0.0
    for mid, (nom, km2) in sorted(massif_areas().items(), key=lambda kv: -kv[1][1]):
        mo = km2 * terrain_frac * tot_km2 / 1e6
        total += mo
        rows.append((mid, nom, km2, mo))
    print(f"\n| Massif | Surface calculée (km²) | Tuiles estimées (Mo) |\n| --- | --- | --- |")
    for mid, nom, km2, mo in rows:
        print(f"| {nom} | {km2:.0f} | {mo:.1f} |")
    print(f"| **Total ({len(rows)} massifs)** | {sum(r[2] for r in rows):.0f} | **{total:.0f}** |")
    km2_cls = sum(r[2] for r in rows) * terrain_frac
    ntiles = {zz: km2_cls * n / area_demo for zz, (n, s_) in st.items()}
    print("\nfichiers estimés : " + ", ".join(f"z{zz} ≈ {v:,.0f}".replace(",", " ") for zz, v in sorted(ntiles.items(), key=lambda t: int(t[0])))
          + f" ; total ≈ {sum(ntiles.values()):,.0f}".replace(",", " ")
          + f" ; liste des tuiles dans index.json ≈ {sum(ntiles.values()) * 12 / 1024:.0f} Ko")
    print(f"\nzooms {zmin}–{zmax}, écoulement dès z{run_min_zoom or zmin}, part classée supposée {terrain_frac:.0%} ; "
          f"par zoom (Ko/km² classé) : " + ", ".join(f"z{zz} {v / 1024:.1f}" for zz, v in sorted(per_km2.items(), key=lambda t: int(t[0]))))
    return total


# ---------------------------------------------------------------- démonstration sur relief synthétique

def synthetic(res=5.0, n=1200):
    """Relief de 6 km : versant raide sous une crête, une combe, un replat, une vallée boisée, une barre rocheuse."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) * res
    L = n * res
    t = y[:, 0] / L
    ang = np.radians(np.interp(t, [0, .22, .32, .45, .6, 1], [42, 38, 28, 14, 4, 2]))  # profil de pente nord-sud
    prof = 2700 - np.concatenate([[0], np.cumsum(np.tan(ang[:-1]) * res)])
    z = np.repeat(prof[:, None], n, 1).astype(np.float32)
    z -= 120 * np.exp(-((x - 0.3 * L) / (0.05 * L)) ** 2) * np.clip((y - 0.05 * L) / (0.3 * L), 0, 1)  # combe
    z += 90 * np.exp(-((x - 0.65 * L) / (0.08 * L)) ** 2) * np.clip(1 - y / (0.4 * L), 0, 1)           # éperon
    z += 0.6 * np.sin(x / 41) * np.sin(y / 57)                                                     # micro-relief
    rock = (x > 0.82 * L) & (x < 0.95 * L) & (y > 0.08 * L) & (y < 0.2 * L)
    z[rock] += 6 * np.sign(np.sin(x[rock] / 6) * np.sin(y[rock] / 7))                               # chaos rocheux
    forest = (z < 1500) & (np.abs(x - 0.3 * L) > 0.07 * L)
    return z.astype(np.float32), forest


def synthetic_rough(res=5.0, n=1600, seed=1):
    """Relief fractal (bruit multi-échelles) pour estimer la taille des tuiles sur un terrain découpé,
    plus proche d'un vrai massif que synthetic() : pentes de 0 à 60°, combes, crêtes, couloirs."""
    rng = np.random.default_rng(seed)
    z = np.zeros((n, n), np.float32)
    for k, amp in ((4, 700), (8, 320), (16, 130), (32, 55), (64, 22), (128, 9), (256, 4)):
        g = rng.standard_normal((k + 1, k + 1)).astype(np.float32)
        z += amp * ndimage.zoom(g, n / (k + 1), order=3)[:n, :n]
    z = 1800 + z - z.mean()
    forest = (z < 1500) & (rng.random((n, n)) < 0.97)
    forest = ndimage.binary_opening(forest, iterations=2)
    return z.astype(np.float32), forest


def demo(out_dir, zmin, zmax, run_min_zoom=0):
    from rasterio import transform as rtr
    from rasterio.warp import transform as wtr
    res = 5.0
    z, forest = synthetic(res)
    t0 = time.time()
    cls = classify(z, forest, res)
    log(f"démo : classes calculées en {time.time() - t0:.1f} s ;",
        {k: f"{(cls == v).mean() * 100:.1f} %" for k, v in (("départ", REL), ("distance", REMOTE), ("écoulement", RUN))})
    # Contrôles de cohérence de la méthode
    sl = slope_deg(z, res)[0]
    assert (sl[cls == REL] >= P["pente_min"] - 1).all(), "départ sous 30°"
    assert not (cls[forest] == REL).any(), "départ en forêt dense"
    assert (cls == RUN).any() and (cls == REL).any(), "aucune zone"
    assert (sl[cls == RUN].mean() < sl[cls == REL].mean()), "l'écoulement devrait être moins raide"
    # Placé en Belledonne pour l'affichage (Lambert-93), seulement pour tester le calque.
    (x0,), (y0,) = wtr("EPSG:4326", "EPSG:2154", [5.98], [45.27])
    T = rtr.from_origin(x0, y0, res, res)
    os.makedirs(out_dir, exist_ok=True)
    preview(z, cls, os.path.join(out_dir, "apercu-demo.png"))
    entry = write_tiles(cls, T, "EPSG:2154", out_dir, "demo", zmin, zmax, run_min_zoom=run_min_zoom)
    save_index(out_dir, "demo", entry, demo=True, res=res, zmin=zmin, zmax=zmax)
    log("démo écrite dans", out_dir)


def preview(z, cls, path):
    from PIL import Image
    gy, gx = np.gradient(z, 5.0)
    shade = np.clip(128 + 90 * (gx - gy) / np.sqrt(1 + gx ** 2 + gy ** 2), 0, 255).astype(np.uint8)
    rgb = np.stack([shade] * 3, -1).astype(np.float32)
    for k, c in COLORS.items():
        m = cls == k
        a = c[3] / 255
        rgb[m] = rgb[m] * (1 - a) + np.array(c[:3]) * a
    Image.fromarray(rgb.astype(np.uint8)).resize((600, 600)).save(path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--massifs", default="belledonne,maurienne", help="identifiants séparés par des virgules, ou « all »")
    ap.add_argument("--res", type=float, default=5.0)
    ap.add_argument("--out", default=os.path.join(ROOT, "assets", "terrain-avalanche"))
    ap.add_argument("--zmin", type=int, default=12)
    ap.add_argument("--zmax", type=int, default=15)
    ap.add_argument("--run-min-zoom", type=int, default=0, help="écoulement affiché seulement à partir de ce zoom")
    ap.add_argument("--list", metavar="SPEC", help="affiche en JSON les massifs à calculer (all = tous) et s'arrête")
    ap.add_argument("--force", action="store_true", help="recalcule même les massifs déjà faits avec ces paramètres")
    ap.add_argument("--classes-only", metavar="DIR", help="calcule les classes et les écrit en GeoTIFF dans DIR")
    ap.add_argument("--tiles-from", nargs="+", metavar="TIF", help="fusionne des GeoTIFF de classes en tuiles")
    ap.add_argument("--reset", action="store_true", help="avec --tiles-from : repart d'une pyramide vide")
    ap.add_argument("--estimate", action="store_true", help="taille estimée des tuiles par massif")
    ap.add_argument("--demo", action="store_true", help="relief synthétique, sans réseau")
    a = ap.parse_args()
    if a.demo:
        return demo(a.out, a.zmin, a.zmax, a.run_min_zoom)
    if a.estimate:
        return estimate(a.zmin, a.zmax, a.run_min_zoom)
    if a.list is not None:
        print(json.dumps(to_compute(a.list, a.out, a.force)))
        return
    if a.tiles_from:
        return tiles_from(a.tiles_from, a.out, a.zmin, a.zmax, a.reset, a.run_min_zoom)
    ids = to_compute(a.massifs, a.out, force=True) if a.classes_only else to_compute(a.massifs, a.out, a.force)
    for mid in ids:
        t0 = time.time()
        cls, T = run_massif(mid, a.res)
        if a.classes_only:
            os.makedirs(a.classes_only, exist_ok=True)
            save_classes(os.path.join(a.classes_only, f"{mid}.tif"), cls, T, {"massif": mid, "res": a.res})
            log(f"{mid} : classes écrites en {(time.time() - t0) / 60:.1f} min")
            continue
        entry = write_tiles(cls, T, "EPSG:2154", a.out, mid, a.zmin, a.zmax, run_min_zoom=a.run_min_zoom)
        save_index(a.out, mid, entry, res=a.res, zmin=a.zmin, zmax=a.zmax)
        log(f"{mid} : fini en {(time.time() - t0) / 60:.1f} min", entry["stats"])


if __name__ == "__main__":
    main()
