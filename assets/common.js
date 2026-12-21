// Outils partagés : données des bulletins, dates relatives, résumé en clair.
(function (root) {
  const COL = { 1: "#9be15d", 2: "#ffe23a", 3: "#ff9a1f", 4: "#ff3b2f", 5: "#8a1010" };
  const EN = typeof LANG !== "undefined" && LANG !== "fr", DE = EN && LANG === "de";
  const T = (fr, en, de) => root.tx ? root.tx(fr, en, de) : EN ? en : fr;
  const LV = DE ? { 1: "Gering", 2: "Mäßig", 3: "Erheblich", 4: "Groß", 5: "Sehr groß" } : EN ? { 1: "Low", 2: "Moderate", 3: "Considerable", 4: "High", 5: "Very high" } : { 1: "Faible", 2: "Limité", 3: "Marqué", 4: "Fort", 5: "Très fort" };
  const FR = DE ? { N: "N", NE: "NO", E: "O", SE: "SO", S: "S", SW: "SW", W: "W", NW: "NW" } : EN ? { N: "N", NE: "NE", E: "E", SE: "SE", S: "S", SW: "SW", W: "W", NW: "NW" } : { N: "N", NE: "NE", E: "E", SE: "SE", S: "S", SW: "SO", W: "O", NW: "NO" };
  const PBN = t => EN && root.I18N && root.I18N.PB[t] || t;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fd = (s, o = { weekday: "short", day: "numeric", month: "short" }) => pd(s).toLocaleDateString(root.LOC || "fr-FR", o);
  const iso = x => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  function rel(s, long) {
    const t = new Date(), a = iso(t), tm = iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)), y = iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1));
    return s === a ? T("Aujourd'hui", "Today", "Heute") : s === tm ? T("Demain", "Tomorrow", "Morgen") : s === y ? T("Hier", "Yesterday", "Gestern") : fd(s, long ? { weekday: "long", day: "numeric", month: "long" } : undefined);
  }
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const norm = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const bulletinsOf = (D, id) => D.bulletins.filter(b => b.massif === id).sort((a, b) => a.date < b.date ? -1 : 1);
  const latest = (D, id) => { const l = bulletinsOf(D, id); return l[l.length - 1]; };
  // Bulletin d'un massif pour une date : exact, sinon dernier connu.
  const forDate = (D, id, date) => bulletinsOf(D, id).find(b => b.date === date) || latest(D, id);
  // Résumé en clair d'un bulletin (HTML, valeurs échappées).
  function brief(b) {
    const o = b.orientations || [], all8 = o.length === 8;
    const amin = b.alt_limite || Math.min(...b.problemes.map(p => p.alt_min || Infinity));
    const alt = isFinite(amin) ? T(" au-dessus de ", " above ", " über ") + amin + " m" : "";
    const P = [];
    if (b.risque <= 1 && !o.length) P.push(T("<b>Risque faible.</b> Déclenchements surtout possibles sur de rares pentes très raides. Faible ne veut pas dire nul.", "<b>Low danger.</b> Triggering is mainly possible on a few very steep slopes. Low does not mean zero.", "<b>Geringe Gefahr.</b> Auslösungen sind vor allem an wenigen extrem steilen Hängen möglich. Gering heißt nicht null."));
    else P.push(DE ? `<b>Vorsicht:</b> an Steilhängen${all8 ? " aller Expositionen" : o.length ? " der Expositionen " + o.map(x => FR[x]).join(", ") : ""}${alt}.` : EN ? `<b>Where to be careful:</b> steep slopes${all8 ? " on all aspects" : o.length ? " facing " + o.map(x => FR[x]).join(", ") : ""}${alt}.` : `<b>Où être prudent :</b> pentes raides${all8 ? " de toutes orientations" : o.length ? " orientées " + o.map(x => FR[x]).join(", ") : ""}${alt}.`);
    const types = [...new Set(b.problemes.map(p => p.type))].filter(t => t !== "Glissement");
    if (types.length) P.push(`<b>${T("À surveiller :", "Watch out for:", "Lawinenprobleme:")}</b> ${esc(types.map(t => DE ? PBN(t) : PBN(t).toLowerCase()).join(", "))}.`);
    const t = b.tendance, SENS = DE ? { "en hausse": "steigend", "stable": "gleichbleibend", "en baisse": "abnehmend" } : { "en hausse": "increasing", "stable": "steady", "en baisse": "decreasing" };
    if (t && t.risque == null && t.sens) P.push(`<b>${T("Tendance :", "Trend:", "Tendenz:")}</b> ${esc(EN ? SENS[t.sens] || t.sens : t.sens)}.`);
    else if (t && t.date && t.risque != null && t.risque !== b.risque) P.push(DE ? `<b>${esc(rel(t.date))}:</b> Gefahrenstufe ${t.risque} (${t.risque > b.risque ? "steigend" : "abnehmend"}).` : EN ? `<b>${esc(rel(t.date))}:</b> danger ${t.risque} (${t.risque > b.risque ? "increasing" : "decreasing"}).` : `<b>${esc(rel(t.date))} :</b> risque ${t.risque} (${t.risque > b.risque ? "en hausse" : "en baisse"}).`);
    return P.map(x => `<p>${x}</p>`).join("");
  }
  // Contours officiels des massifs (Météo-France), chargés une seule fois.
  let massifsP = null;
  function loadMassifs() {
    if (!massifsP) massifsP = Promise.all([
      fetch("assets/massifs.json").then(r => { if (!r.ok) throw 0; return r.json(); }),
      loadEurope().then(e => e[1]).catch(() => null)
    ]).then(([g, z]) => z && z.features ? { type: "FeatureCollection", features: g.features.concat(z.features) } : g)
      .catch(() => (massifsP = null, null));
    return massifsP;
  }
  // Pays voisins : bulletins (europe.json) et contours (europe-zones.json) écrits par le robot.
  let euroP = null;
  function loadEurope() {
    if (!euroP) euroP = Promise.all([
      fetch("europe.json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch("europe-zones.json").then(r => r.ok ? r.json() : null).catch(() => null)
    ]);
    return euroP;
  }
  // Ajoute les régions étrangères aux massifs, au même format, pour que carte, Vérifier et Trouver s'en servent.
  function withEurope(D) {
    if (!D || D._eu) return Promise.resolve(D);
    return loadEurope().then(([E, Z]) => {
      D._eu = true;
      if (!E || !Z || !Z.features) return D;
      const G = E.groupe_pays || {}, S = E.services || {};
      D.regions = Object.assign({}, D.regions || {});
      const seen = new Set(D.massifs.map(m => m.id));
      Z.features.forEach(f => {
        const p = f.properties, sv = S[p.service] || {}, g = G[sv.pays] || "europe";
        if (seen.has(p.id)) return;
        seen.add(p.id);
        D.massifs.push({ id: p.id, nom: DE && p.nom_de || EN && p.nom_en || p.nom, region: g, centre: p.centre, etranger: true, pays: sv.pays, zones: DE ? ((root.I18N.PAYS[sv.pays] || sv.pays || "") + " · Lawinenbulletin " + root.I18N.sv(sv.nom || p.service)) : EN ? ((root.I18N.PAYS[sv.pays] || sv.pays || "") + " · " + root.I18N.sv(sv.nom || p.service) + " bulletin") : (sv.pays || "") + " · bulletin " + (sv.nom || p.service), service: p.service, stations: (E.neige || {})[p.id] || null });
        if (E.groupes && E.groupes[g]) D.regions[g] = E.groupes[g];
      });
      Object.entries(E.jours || {}).forEach(([d, j]) => Object.entries(j.r || {}).forEach(([rid, bid]) => {
        const b = j.b[bid];
        const y = b && (DE ? german(b) : EN ? english(b) : b);
        if (b && seen.has(rid)) D.bulletins.push(Object.assign({}, y, { massif: rid, date: d, etranger: true, orientations: y.orientations || [], problemes: y.problemes || [] }));
      }));
      D.europe = { maj: E.maj, services: S };
      return D;
    });
  }
  // Version anglaise d'un bulletin étranger : le texte publié en anglais par le service, sinon le texte affiché.
  function english(b) {
    const o = b.orig || {}, e = b.en, x = Object.assign({}, b);
    if (e) {
      ["titre", "resume", "stabilite"].forEach(f => { if (e[f]) x[f] = e[f]; });
      if (b.tendance && e.tendance) x.tendance = Object.assign({}, b.tendance, { texte: e.tendance });
      x.problemes = (b.problemes || []).map((p, i) => Object.assign({}, p, { detail: (e.p || [])[i] || p.detail }));
      x.lang = "en"; x.traduit = null; x.anglais = true;
    } else if (b.lang === "en") {
      ["titre", "resume", "stabilite"].forEach(f => { if (o[f]) x[f] = o[f]; });
      if (b.tendance && o.tendance) x.tendance = Object.assign({}, b.tendance, { texte: o.tendance });
      x.problemes = (b.problemes || []).map((p, i) => Object.assign({}, p, { detail: o["p" + i] || p.detail }));
      x.traduit = null; x.orig = null; x.anglais = true;
    }
    return x;
  }
  // Version allemande : le texte publié en allemand par le service (Suisse, Autriche, Bavière, Haut-Adige, Trentin), sinon l'anglais.
  function german(b) {
    const o = b.orig || {}, e = b.de;
    if (!e && b.lang !== "de") return english(b);
    const x = Object.assign({}, b);
    if (e) {
      ["titre", "resume", "stabilite"].forEach(f => { if (e[f]) x[f] = e[f]; });
      if (b.tendance && e.tendance) x.tendance = Object.assign({}, b.tendance, { texte: e.tendance });
      x.problemes = (b.problemes || []).map((p, i) => Object.assign({}, p, { detail: (e.p || [])[i] || p.detail }));
    } else {
      ["titre", "resume", "stabilite"].forEach(f => { if (o[f]) x[f] = o[f]; });
      if (b.tendance && o.tendance) x.tendance = Object.assign({}, b.tendance, { texte: o.tendance });
      x.problemes = (b.problemes || []).map((p, i) => Object.assign({}, p, { detail: o["p" + i] || p.detail }));
      x.orig = null;
    }
    x.lang = "de"; x.traduit = null; x.anglais = true; x.allemand = !b.de_auto; x.deAuto = !!b.de_auto;
    return x;
  }
  // Liste déroulante des massifs : France d'abord, puis les pays voisins.
  function massifOptions(D) {
    const R = D.regions || {}, by = {};
    D.massifs.forEach(m => (by[m.region || "alpes"] = by[m.region || "alpes"] || []).push(m));
    return Object.keys(by).sort((a, b) => (by[a][0].etranger ? 1 : 0) - (by[b][0].etranger ? 1 : 0))
      .map(k => `<optgroup label="${esc(R[k] || k)}">${by[k].slice().sort((a, b) => by[k][0].etranger ? a.nom.localeCompare(b.nom) : 0).map(m => `<option value="${esc(m.id)}">${esc(m.nom)}</option>`).join("")}</optgroup>`).join("");
  }
  function inRing(x, y, r) {
    let ins = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }
  // Identifiant du massif qui contient le point, ou null.
  function massifAt(G, lat, lon) {
    if (!G) return null;
    const f = G.features.find(f => f.geometry.coordinates.some(p => inRing(lon, lat, p[0]) && !p.slice(1).some(h => inRing(lon, lat, h))));
    return f ? f.properties.id : null;
  }
  // Bandeau de fraîcheur : hors connexion, ou aucun bulletin français pour aujourd'hui dans nos données.
  // Un bulletin du jour J est publié la veille vers 16 h ; s'il manque, on dit clairement de vérifier l'officiel.
  function fraicheur(D, el) {
    if (!el || !D) return;
    const dates = [...new Set((D.bulletins || []).filter(b => !b.etranger).map(b => b.date))].sort();
    const auj = iso(new Date()), last = dates[dates.length - 1] || "";
    const msgs = [];
    if (root.navigator && navigator.onLine === false)
      msgs.push(T("Vous êtes hors connexion : vous voyez les dernières données enregistrées sur ce téléphone.", "You are offline: you are seeing the last data saved on this phone.", "Sie sind offline: Sie sehen die zuletzt auf diesem Gerät gespeicherten Daten."));
    if (last && !dates.includes(auj))
      msgs.push(T("Le bulletin du jour n'est pas encore dans nos données (dernier reçu : " + fd(last) + ").", "Today's bulletin is not in our data yet (latest received: " + fd(last) + ").", "Der heutige Bericht ist noch nicht in unseren Daten (zuletzt erhalten: " + fd(last) + ")."));
    if (!msgs.length) { el.hidden = true; el.textContent = ""; return; }
    el.hidden = false;
    el.className = "fraicheur";
    el.setAttribute("role", "alert");
    el.textContent = msgs.join(" ") + " " + T("Vérifiez le bulletin officiel à jour avant de partir.", "Check the latest official bulletin before you go.", "Prüfen Sie vor dem Aufbruch den aktuellen offiziellen Lawinenbericht.");
  }
  if (root.addEventListener) {
    root.addEventListener("offline", () => root.dispatchEvent(new Event("lbt-fraicheur")));
    root.addEventListener("online", () => root.dispatchEvent(new Event("lbt-fraicheur")));
  }

  root.Common = { COL, LV, FR, esc, pd, fd, iso, rel, store, norm, bulletinsOf, latest, forDate, brief, loadMassifs, massifAt, loadEurope, withEurope, massifOptions, fraicheur };
})(typeof window !== "undefined" ? window : globalThis);
