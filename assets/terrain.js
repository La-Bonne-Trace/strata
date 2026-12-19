// Analyse de terrain le long d'une trace : pente, orientation, terrain au-dessus,
// croisement avec un bulletin BERA. Fonctions pures + client altimétrie IGN.
(function (root) {
  const R = 6371008.8;
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

  function dist(a, b) {
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  // Décale un point de dE mètres vers l'est et dN mètres vers le nord.
  function offset(p, dE, dN) {
    return { lat: p.lat + deg(dN / R), lon: p.lon + deg(dE / (R * Math.cos(rad(p.lat)))) };
  }

  function parseGPX(text) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("Fichier GPX illisible.");
    let nodes = [...doc.getElementsByTagName("trkpt")];
    if (!nodes.length) nodes = [...doc.getElementsByTagName("rtept")];
    if (!nodes.length) nodes = [...doc.getElementsByTagName("wpt")];
    const pts = nodes.map(n => ({ lat: +n.getAttribute("lat"), lon: +n.getAttribute("lon") }))
      .filter(p => isFinite(p.lat) && isFinite(p.lon));
    if (pts.length < 2) throw new Error("La trace contient moins de deux points.");
    const name = doc.querySelector("trk > name, rte > name, metadata > name")?.textContent?.trim() || "";
    return { name, points: pts };
  }

  // Rééchantillonne la trace tous les `step` mètres.
  function resample(pts, step) {
    const out = [{ ...pts[0], d: 0 }];
    let acc = 0, next = step;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], seg = dist(a, b);
      while (seg > 0 && acc + seg >= next) {
        const t = (next - acc) / seg;
        out.push({ lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t, d: next });
        next += step;
      }
      acc += seg;
    }
    const last = pts[pts.length - 1];
    if (acc - out[out.length - 1].d > step / 3) out.push({ ...last, d: acc });
    return out;
  }

  // Pente (°) et orientation (° depuis le nord, sens horaire, direction vers laquelle la pente descend).
  function slopeAspect(zN, zS, zE, zW, d) {
    const dzdx = (zE - zW) / (2 * d), dzdy = (zN - zS) / (2 * d);
    const g = Math.hypot(dzdx, dzdy);
    const slope = deg(Math.atan(g));
    let aspect = deg(Math.atan2(-dzdx, -dzdy));
    if (aspect < 0) aspect += 360;
    return { slope, aspect: g < 1e-6 ? null : aspect, up: g < 1e-6 ? null : { e: dzdx / g, n: dzdy / g } };
  }
  const dir8 = a => a == null ? null : DIRS[Math.round(a / 45) % 8];

  // Client altimétrie Géoplateforme (RGE ALTI). Renvoie un tableau d'altitudes (null si absent).
  async function ignElevations(pts, onProgress) {
    const out = [], B = 120;
    for (let i = 0; i < pts.length; i += B) {
      const chunk = pts.slice(i, i + B);
      const url = "https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?resource=ign_rge_alti_wld&zonly=true&delimiter=%7C" +
        "&lon=" + chunk.map(p => p.lon.toFixed(6)).join("%7C") + "&lat=" + chunk.map(p => p.lat.toFixed(6)).join("%7C");
      let json = null;
      for (let k = 0; k < 3 && !json; k++) {
        try {
          const r = await fetch(url);
          if (r.ok) json = await r.json();
          else await new Promise(s => setTimeout(s, 600 * (k + 1)));
        } catch (e) { await new Promise(s => setTimeout(s, 600 * (k + 1))); }
      }
      if (!json) throw new Error("Le service d'altitude de l'IGN ne répond pas. Réessayez dans un moment.");
      for (const e of json.elevations) {
        const z = typeof e === "number" ? e : e.z;
        out.push(z == null || z < -1000 ? null : z);
      }
      onProgress && onProgress(Math.min(i + B, pts.length), pts.length);
    }
    return out;
  }

  // Analyse complète. `elev` : fonction async (points) -> altitudes.
  async function analyse(track, opts) {
    const step = opts.step || 30, d = opts.d || 15, ups = opts.upslope || [60, 150];
    const S = resample(track, step);
    // Passe 1 : centre + 4 voisins.
    const p1 = [];
    S.forEach(s => p1.push(s, offset(s, 0, d), offset(s, 0, -d), offset(s, d, 0), offset(s, -d, 0)));
    const z1 = await opts.elev(p1, (a, b) => opts.progress && opts.progress(a, b + S.length * ups.length, 1));
    S.forEach((s, i) => {
      const [zc, zN, zS, zE, zW] = z1.slice(i * 5, i * 5 + 5);
      s.z = zc;
      if ([zc, zN, zS, zE, zW].some(v => v == null)) { s.slope = null; s.aspect = null; return; }
      Object.assign(s, slopeAspect(zN, zS, zE, zW, d));
      s.dir = dir8(s.aspect);
    });
    // Passe 2 : terrain au-dessus (le long de la ligne de plus grande pente, vers l'amont).
    const p2 = [], idx = [];
    S.forEach((s, i) => { if (s.up) ups.forEach(u => { p2.push(offset(s, s.up.e * u, s.up.n * u)); idx.push([i, u]); }); });
    const z2 = p2.length ? await opts.elev(p2, (a) => opts.progress && opts.progress(S.length * 5 + a, S.length * 5 + p2.length, 2)) : [];
    idx.forEach(([i, u], k) => {
      const s = S[i], z = z2[k];
      if (z == null || s.z == null) return;
      const a = deg(Math.atan(Math.max(0, z - s.z) / u));
      s.above = Math.max(s.above || 0, a);
    });
    return S;
  }

  // Niveau de risque applicable à une altitude.
  function levelAt(b, z) {
    if (!b) return null;
    if (b.alt_limite && z != null) return z >= b.alt_limite ? b.risque : (b.risque_bas || b.risque);
    return b.risque;
  }

  // Repères de vigilance (pas un verdict). Renvoie {tier 0..3, reasons[]}.
  function assess(s, b) {
    const R = [], lv = levelAt(b, s.z), sl = s.slope, ab = s.above || 0;
    if (sl == null) return { tier: 0, reasons: ["Altitude indisponible"], level: lv };
    const crit = !!(b && s.dir && b.orientations.includes(s.dir));
    const probs = (b ? b.problemes : []).filter(p =>
      (!p.orientations || (s.dir && p.orientations.includes(s.dir))) &&
      (!p.alt_min || (s.z != null && s.z >= p.alt_min)) &&
      (!p.alt_max || (s.z != null && s.z <= p.alt_max)) &&
      (p.orientations || p.alt_min || p.alt_max));
    let tier = 0;
    if (sl >= 25) tier = 1;
    if (ab >= 30) tier = Math.max(tier, 1);
    if (sl >= 30) tier = 2;
    if (ab >= 30 && (crit || lv >= 3)) tier = Math.max(tier, 2);
    if (sl >= 30 && (crit || lv >= 3)) tier = 3;
    if (sl >= 40 && lv >= 2) tier = 3;
    if (lv >= 4 && sl >= 25) tier = 3;
    if (sl >= 40) R.push("Pente de " + Math.round(sl) + "°, très raide");
    else if (sl >= 30) R.push("Pente de " + Math.round(sl) + "°");
    else if (sl >= 25) R.push("Pente de " + Math.round(sl) + "°, proche de 30°");
    if (ab >= 30) R.push("Terrain de plus de 30° au-dessus (" + Math.round(ab) + "° en moyenne)");
    if (crit) R.push("Orientation " + s.dir + " citée par le bulletin");
    probs.forEach(p => R.push(p.type + " possible ici selon le bulletin"));
    if (lv && sl >= 30) R.push("Risque " + lv + " à cette altitude");
    return { tier, reasons: R, level: lv, crit, probs: probs.map(p => p.type) };
  }

  // Regroupe les échantillons consécutifs de niveau >= minTier en tronçons.
  function segments(S, minTier) {
    const out = []; let cur = null;
    S.forEach((s, i) => {
      if (s.a.tier >= minTier) {
        if (!cur) cur = { i0: i, i1: i, tier: 0, slope: 0, above: 0, dirs: new Set(), levels: new Set(), zmin: 1e9, zmax: -1e9, reasons: new Set() };
        cur.i1 = i; cur.tier = Math.max(cur.tier, s.a.tier); cur.slope = Math.max(cur.slope, s.slope || 0); cur.above = Math.max(cur.above, s.above || 0);
        if (s.dir) cur.dirs.add(s.dir);
        if (s.z != null) { cur.zmin = Math.min(cur.zmin, s.z); cur.zmax = Math.max(cur.zmax, s.z); }
        if (s.a.level) cur.levels.add(s.a.level);
        s.a.reasons.forEach(r => { if (/^(Pente de|Risque )/.test(r)) return; cur.reasons.add(r.replace(/\s*\(.*\)$/, "")); });
      } else if (cur) { out.push(cur); cur = null; }
    });
    if (cur) out.push(cur);
    out.forEach(g => { g.d0 = S[g.i0].d; g.d1 = S[g.i1].d; });
    return out;
  }


  // ---------- Bêta : passages clés et indicateur de risque ----------
  // Passages clés : adaptation de Harvey et al. 2023 (SLF, « Automatic crux detection », ISSW 2023, utilisé dans White Risk).
  // Leur méthode : probabilité de déclenchement par point, combinée sur une fenêtre glissante de 40 m,
  // P = 1 - prod(1 - p_i), passage clé si P > 0,35 ; seconde passe sur 80 m pour le terrain au-dessus (P > 0,2 chez eux).
  // Faute de carte du terrain avalancheux en France, p_i est estimée ici à partir de la pente (proxy logistique centré sur 33°).
  const TPT = a => a == null ? 0 : 1 / (1 + Math.exp(-(a - 33) / 3));
  const TPT_UP = a => a == null || a < 30 ? 0 : TPT(a);
  const CRUX = { w1: 40, p1: 0.35, w2: 80, p2: 0.35, merge: 60, fall: 45 };

  // Indicateur : inspiré du score SLABS (ISSW 2024) : rapports de risque publiés pour la pente (MSA40),
  // le niveau de danger (x4,3 par niveau), l'altitude par rapport à l'altitude critique du bulletin (DCE)
  // et la part d'orientations critiques (AOF, x3,4). Seuils de classes choisis par nous (calés sur la méthode de réduction de Munter).
  const SL_RR = [[20, 1], [25, 2.9], [30, 9.57], [35, 46.9], [40, 150], [45, 210], [46, 210]];
  const DCE_RR = [[-500, 1], [0, 5.3], [500, 14.31], [960, 15.6]];
  const RR_ORANGE = 4000, RR_RED = 25000;
  const DL1_DIRS = ["W", "NW", "N", "NE", "E", "SE"];
  function interpLog(T, x) {
    if (x <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (x <= T[i][0]) {
      const [x0, y0] = T[i - 1], [x1, y1] = T[i], t = (x - x0) / (x1 - x0);
      return Math.exp(Math.log(y0) + t * (Math.log(y1) - Math.log(y0)));
    }
    return T[T.length - 1][1];
  }
  // Altitude critique du bulletin : {lo} (au-dessus de) ou {hi} (en dessous de), ou null (tout le massif).
  function critElev(b) {
    if (!b) return null;
    const P = (b.problemes || []);
    const lo = P.map(p => p.alt_min).filter(Boolean), hi = P.map(p => p.alt_max).filter(Boolean);
    if (lo.length) return { lo: Math.min(...lo) };
    if (b.alt_limite && (b.risque_bas == null || b.risque_bas < b.risque)) return { lo: b.alt_limite };
    if (hi.length && hi.length === P.filter(p => p.alt_min || p.alt_max).length) return { hi: Math.max(...hi) };
    if (levelAt(b, null) === 1) return { lo: 2000 };
    return null;
  }
  function pointRisk(s, b) {
    if (!b || s.slope == null) return null;
    const dl = levelAt(b, s.z) || b.risque, ce = critElev(b);
    let dce = 500;
    if (ce && s.z != null) dce = ce.lo != null ? s.z - ce.lo : ce.hi - s.z;
    dce = Math.max(-500, Math.min(960, dce));
    const ori = b.orientations || [];
    const crit = ori.length ? !!(s.dir && ori.includes(s.dir)) : (dl === 1 ? !!(s.dir && DL1_DIRS.includes(s.dir)) : true);
    const aof = crit && s.slope >= 25 ? 1 : 0;
    const rr = interpLog(SL_RR, s.slope) * Math.pow(4.3, dl - 1) * interpLog(DCE_RR, dce) * (aof ? 3.4 : 1);
    return { rr, cls: rr >= RR_RED ? 2 : rr >= RR_ORANGE ? 1 : 0, dl, dce, crit: !!aof };
  }
  // Indicateur de l'itinéraire : le point le plus exposé décide. null sans bulletin.
  function routeRisk(S, b) {
    if (!b) return null;
    let best = null, n = [0, 0, 0];
    S.forEach((s, i) => { const r = pointRisk(s, b); s.rk = r; if (!r) return; n[r.cls]++; if (!best || r.rr > best.rr) best = { ...r, i }; });
    if (!best) return null;
    return { cls: best.cls, rr: best.rr, i: best.i, counts: n, step: S.length > 1 ? S[S.length - 1].d / (S.length - 1) : 30 };
  }
  function cruxes(S, b) {
    const n = S.length; if (n < 2) return [];
    const step = S[n - 1].d / (n - 1) || 30;
    const w1 = Math.max(2, Math.round(CRUX.w1 / step) + 1), w2 = Math.max(3, Math.round(CRUX.w2 / step) + 1);
    const P1 = new Array(n).fill(0), P2 = new Array(n).fill(0), m1 = new Array(n).fill(false), m2 = new Array(n).fill(false);
    const win = (w, f, P, M, thr) => {
      for (let i = 0; i + w <= n; i++) {
        let q = 1; for (let k = i; k < i + w; k++) q *= 1 - f(S[k]);
        const p = 1 - q;
        for (let k = i; k < i + w; k++) P[k] = Math.max(P[k], p);
        if (p > thr) for (let k = i; k < i + w; k++) if (f(S[k]) > 0.05) M[k] = true;
      }
    };
    win(w1, s => TPT(s.slope), P1, m1, CRUX.p1);
    win(w2, s => TPT_UP(s.above), P2, m2, CRUX.p2);
    const gap = Math.max(1, Math.round(CRUX.merge / step));
    const runs = []; let cur = null, last = -1e9;
    for (let i = 0; i < n; i++) {
      if (!(m1[i] || m2[i])) continue;
      if (cur && i - last <= gap) cur.i1 = i; else { cur = { i0: i, i1: i }; runs.push(cur); }
      last = i;
    }
    const ce = critElev(b);
    const out = runs.map(r => {
      const g = { i0: r.i0, i1: r.i1, d0: S[r.i0].d, d1: S[r.i1].d, slope: 0, above: 0, dirs: [], zmin: 1e9, zmax: -1e9, p: 0, remote: false, fall: false, inBulletin: false, rr: 0, cls: 0 };
      for (let i = r.i0; i <= r.i1; i++) {
        const s = S[i];
        g.slope = Math.max(g.slope, s.slope || 0); g.above = Math.max(g.above, s.above || 0);
        if (s.dir && !g.dirs.includes(s.dir)) g.dirs.push(s.dir);
        if (s.z != null) { g.zmin = Math.min(g.zmin, s.z); g.zmax = Math.max(g.zmax, s.z); }
        g.p = Math.max(g.p, P1[i], P2[i]);
        if (m2[i] && !m1[i]) g.remote = true;
        if ((s.above || 0) >= 30 && (s.above || 0) > (s.slope || 0) + 3) g.remote = true;
        if ((s.slope || 0) >= CRUX.fall) g.fall = true;
        if (b && s.dir && (b.orientations || []).includes(s.dir) && (!ce || s.z == null || (ce.lo != null ? s.z >= ce.lo : s.z <= ce.hi))) g.inBulletin = true;
        const rk = s.rk !== undefined ? s.rk : pointRisk(s, b);
        if (rk && rk.rr > g.rr) { g.rr = rk.rr; g.cls = rk.cls; }
      }
      g.len = g.d1 - g.d0 + step;
      g.marks = g.p >= 0.85 ? 3 : g.p >= 0.6 ? 2 : 1;
      if (g.zmin > g.zmax) { g.zmin = g.zmax = null; }
      return g;
    });
    out.sort((a, b2) => (b2.rr - a.rr) || (b2.marks - a.marks) || (b2.p - a.p) || (a.d0 - b2.d0));
    out.forEach((g, k) => g.rank = k + 1);
    return out;
  }


  // Web Mercator (EPSG:3857) -> WGS84
  function merc(x, y) {
    const r = 6378137;
    return { lon: x / r * 180 / Math.PI, lat: (2 * Math.atan(Math.exp(y / r)) - Math.PI / 2) * 180 / Math.PI };
  }
  function coordsToPts(c) {
    // c : tableau de [x,y,...] ; détecte les coordonnées projetées en mètres
    return c.map(p => Math.abs(p[0]) > 180 || Math.abs(p[1]) > 90 ? merc(p[0], p[1]) : { lon: +p[0], lat: +p[1] });
  }
  function geomLines(g) {
    if (!g) return [];
    if (g.type === "LineString") return [g.coordinates];
    if (g.type === "MultiLineString") return g.coordinates;
    if (g.type === "Feature") return geomLines(g.geometry);
    if (g.type === "FeatureCollection") return g.features.flatMap(f => geomLines(f.geometry));
    if (g.type === "GeometryCollection") return g.geometries.flatMap(geomLines);
    return [];
  }
  function parseGeoJSON(obj) {
    const lines = geomLines(typeof obj === "string" ? JSON.parse(obj) : obj);
    const pts = lines.flatMap(coordsToPts);
    if (pts.length < 2) throw new Error("Aucune ligne trouvée dans ce fichier.");
    return { name: (obj.properties && obj.properties.name) || "", points: pts };
  }
  function parseKML(text) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("Fichier KML illisible.");
    const pts = [];
    [...doc.getElementsByTagName("LineString")].forEach(ls => {
      const c = ls.getElementsByTagName("coordinates")[0];
      if (c) c.textContent.trim().split(/\s+/).forEach(t => { const [lon, lat] = t.split(",").map(Number); if (isFinite(lat) && isFinite(lon)) pts.push({ lat, lon }); });
    });
    [...doc.getElementsByTagNameNS("*", "coord")].forEach(c => { const [lon, lat] = c.textContent.trim().split(/\s+/).map(Number); if (isFinite(lat)) pts.push({ lat, lon }); });
    if (pts.length < 2) throw new Error("Aucune trace trouvée dans ce fichier KML.");
    return { name: doc.getElementsByTagName("name")[0]?.textContent?.trim() || "", points: pts };
  }
  // Lit un fichier de trace quel que soit son format (GPX, KML, GeoJSON).
  function parseAny(text) {
    const t = text.trim();
    if (t.startsWith("{") || t.startsWith("[")) return parseGeoJSON(JSON.parse(t));
    if (/<kml[\s>]/i.test(t.slice(0, 2000))) return parseKML(t);
    return parseGPX(t);
  }
  // Fiche Camptocamp (route ou sortie) renvoyée par api.camptocamp.org
  function parseC2C(doc) {
    const loc = (doc.locales || []).find(l => l.lang === "fr") || (doc.locales || [])[0] || {};
    const g = doc.geometry || {};
    let pts = [], centre = null;
    try { if (g.geom_detail) pts = parseGeoJSON(JSON.parse(g.geom_detail)).points; } catch (e) { pts = []; }
    try { if (g.geom) { const c = JSON.parse(g.geom).coordinates; centre = coordsToPts([c])[0]; } } catch (e) {}
    return {
      name: [loc.title_prefix, loc.title].filter(Boolean).join(" : ") || "Itinéraire Camptocamp",
      points: pts, centre,
      orientations: doc.orientations || [], zmin: doc.elevation_min || null, zmax: doc.elevation_max || null,
      activities: doc.activities || [], rating: doc.ski_rating || doc.global_rating || null,
      licence: doc.license || "CC-BY-SA"
    };
  }
  // Reconnaît le site d'origine d'un lien.
  function linkSource(url) {
    let u; try { u = new URL(url.trim()); } catch (e) { return { kind: "invalid" }; }
    const h = u.hostname.replace(/^www\./, "");
    const m = u.pathname.match(/\/(routes|outings)\/(\d+)/);
    if (h.endsWith("camptocamp.org") && m) return { kind: "c2c", type: m[1], id: m[2], api: "https://api.camptocamp.org/" + m[1] + "/" + m[2], page: "https://www.camptocamp.org/" + m[1] + "/" + m[2] };
    if (/\.(gpx|kml|geojson|json)$/i.test(u.pathname)) return { kind: "file", url: u.href };
    return { kind: "other", host: h, url: u.href };
  }


  // Simplifie une trace (Douglas-Peucker, tolérance en mètres) pour l'édition.
  function simplify(pts, tol) {
    if (pts.length < 3) return pts.slice();
    const o = pts[0], k = Math.cos(rad(o.lat));
    const P = pts.map(p => ({ x: rad(p.lon - o.lon) * R * k, y: rad(p.lat - o.lat) * R, p }));
    const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
    const st = [[0, P.length - 1]];
    while (st.length) {
      const [a, b] = st.pop(); let md = 0, mi = -1;
      const A = P[a], B = P[b], dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy;
      for (let i = a + 1; i < b; i++) {
        const t = L2 ? Math.max(0, Math.min(1, ((P[i].x - A.x) * dx + (P[i].y - A.y) * dy) / L2)) : 0;
        const d = Math.hypot(P[i].x - A.x - t * dx, P[i].y - A.y - t * dy);
        if (d > md) { md = d; mi = i; }
      }
      if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    return P.filter((_, i) => keep[i]).map(q => ({ lat: q.p.lat, lon: q.p.lon }));
  }
  const xml = s => String(s ?? "").replace(/[<>&'"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]));
  // GPX 1.1 : trace + points de passage (tronçons signalés, notes).
  function toGPX(name, pts, wpts) {
    const t = pts.map(p => `<trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${p.z != null ? `<ele>${Math.round(p.z)}</ele>` : ""}</trkpt>`).join("\n      ");
    const w = (wpts || []).map(p => `<wpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${p.z != null ? `<ele>${Math.round(p.z)}</ele>` : ""}<name>${xml(p.name)}</name>${p.desc ? `<desc>${xml(p.desc)}</desc>` : ""}<sym>Danger Area</sym></wpt>`).join("\n  ");
    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="La Bonne Trace (labonnetrace.fr)" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${xml(name)}</name><desc>Trace vérifiée avec le bulletin d'avalanche. Repères indicatifs, ne remplacent pas l'observation sur place.</desc></metadata>
  ${w}
  <trk><name>${xml(name)}</name>
    <trkseg>
      ${t}
    </trkseg>
  </trk>
</gpx>
`;
  }

  root.Terrain = { simplify, toGPX, merc, parseAny, parseGeoJSON, parseKML, parseC2C, linkSource, dist, offset, parseGPX, resample, slopeAspect, dir8, ignElevations, analyse, levelAt, assess, segments, DIRS, TPT, critElev, pointRisk, routeRisk, cruxes, CRUX, RR_ORANGE, RR_RED };
})(typeof window !== "undefined" ? window : globalThis);
