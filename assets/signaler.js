// Signalements de terrain : les types (standard du manuel des observateurs du SLF), l'affichage partagé
// (carte, bulletin) et le formulaire de signaler.html. Aucun serveur à nous : l'envoi passe par un fournisseur
// de formulaires (assets/signaler-config.json, clé provider : formbricks par défaut, google en rechange, sinon e-mail) ;
// le robot lit les réponses, garde les validées et publie signalements.json (robot/signalements.py).
(function (root) {
  const T = (fr, en, de) => (root.tx ? root.tx(fr, en, de) : fr);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L3 = a => T(a[0], a[1], a[2]);
  const ASP = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const aspName = a => {
    const de = root.LANG === "de", fr = !root.LANG || root.LANG === "fr";
    if (fr) return ({ SW: "SO", W: "O", NW: "NO" })[a] || a;
    if (de) return ({ E: "O", NE: "NO", SE: "SO" })[a] || a;
    return a;
  };

  // Champs : k, libellé [fr,en,de], kind (select | checks | aspect | number | text), options [valeur, fr, en, de]
  const F = {
    taille: { k: "taille", l: ["Taille", "Size", "Größe"], kind: "select", o: [["1", "1 · petite", "1 · small", "1 · klein"], ["2", "2 · moyenne", "2 · medium", "2 · mittel"], ["3", "3 · grande", "3 · large", "3 · groß"], ["4", "4 · très grande", "4 · very large", "4 · sehr groß"], ["5", "5 · extrêmement grande", "5 · extremely large", "5 · extrem groß"]] },
    declenchement: { k: "declenchement", l: ["Déclenchement", "Trigger", "Auslösung"], kind: "select", o: [["naturel", "Naturel (spontané)", "Natural", "Spontan"], ["humain", "Par une personne", "Human-triggered", "Durch Personen"], ["distance", "À distance", "Remote", "Fernauslösung"], ["explosif", "Explosif (déclenchement préventif)", "Explosives", "Sprengung"], ["inconnu", "Inconnu", "Unknown", "Unbekannt"]] },
    genre: { k: "genre", l: ["Type d'avalanche", "Avalanche type", "Lawinenart"], kind: "select", o: [["plaque", "Plaque", "Slab", "Schneebrett"], ["sans_cohesion", "Neige sans cohésion (départ ponctuel)", "Loose snow", "Lockerschnee"], ["glissement", "Glissement (avalanche de fond)", "Glide", "Gleitschnee"]] },
    humidite: { k: "humidite", l: ["Neige", "Snow", "Schnee"], kind: "select", o: [["seche", "Sèche", "Dry", "Trocken"], ["humide", "Humide", "Wet", "Nass"]] },
    orientation: { k: "orientation", l: ["Orientation de la pente", "Slope aspect", "Exposition"], kind: "aspect" },
    altitude: { k: "altitude", l: ["Altitude (m)", "Elevation (m)", "Höhe (m)"], kind: "number", min: 0, max: 4900 },
    cassure: { k: "cassure", l: ["Épaisseur de la cassure (cm)", "Crown depth (cm)", "Anrissmächtigkeit (cm)"], kind: "number", min: 0, max: 600 },
    signes: { k: "signes", l: ["Ce que vous avez observé", "What you observed", "Was Sie beobachtet haben"], kind: "checks", o: [["whoum", "Bruit sourd (« whoum »)", "Whumpf", "Wummgeräusch"], ["fissures", "Fissures qui se propagent", "Shooting cracks", "Risse"], ["avalanches", "Avalanches récentes", "Recent avalanches", "Frische Lawinen"]] },
    intensite: { k: "intensite", l: ["Transport de neige", "Blowing snow", "Schneetransport"], kind: "select", o: [["faible", "Faible", "Light", "Schwach"], ["modere", "Modéré", "Moderate", "Mäßig"], ["fort", "Fort", "Strong", "Stark"], ["tempete", "Tempête", "Extreme", "Sturm"]] },
    direction: { k: "direction", l: ["Le vent vient du", "Wind from", "Wind aus"], kind: "aspect" },
    test: { k: "test", l: ["Test", "Test", "Test"], kind: "select", o: [["ECT", "Test de propagation (ECT)", "Extended column test (ECT)", "Erweiterter Säulentest (ECT)"], ["CT", "Test de compression (CT)", "Compression test (CT)", "Kompressionstest (CT)"], ["RB", "Bloc glissant (Rutschblock)", "Rutschblock", "Rutschblock"], ["autre", "Autre", "Other", "Anderer"]] },
    resultat: { k: "resultat", l: ["Résultat (ex. ECTP 12)", "Result (e.g. ECTP 12)", "Ergebnis (z. B. ECTP 12)"], kind: "text", max: 40 },
    profondeur: { k: "profondeur", l: ["Profondeur de la couche fragile (cm)", "Weak layer depth (cm)", "Tiefe der Schwachschicht (cm)"], kind: "number", min: 0, max: 600 },
    qualite: { k: "qualite", l: ["Qualité de la neige", "Snow quality", "Schneequalität"], kind: "select", o: [["poudreuse", "Poudreuse", "Powder", "Pulver"], ["ventee", "Ventée, cartonnée", "Wind-affected", "Windgepresst"], ["croute_portante", "Croûte portante", "Supportive crust", "Tragfähiger Harsch"], ["croute_cassante", "Croûte cassante", "Breakable crust", "Bruchharsch"], ["transformee", "Transformée (moquette)", "Corn", "Firn"], ["humide", "Humide, lourde", "Wet, heavy", "Nass, schwer"], ["dure", "Dure, glacée", "Hard, icy", "Hart, eisig"]] },
    action: { k: "action", l: ["Action", "Action", "Maßnahme"], kind: "select", o: [["fermeture", "Fermeture d'un secteur", "Area closed", "Sperrung"], ["preventif", "Déclenchement préventif", "Avalanche control", "Künstliche Auslösung"], ["reouverture", "Réouverture", "Reopened", "Wieder offen"]] },
    secteur: { k: "secteur", l: ["Secteur (nom)", "Sector (name)", "Bereich (Name)"], kind: "text", max: 80, req: true },
    glacier: { k: "glacier", l: ["Ce que vous avez vu", "What you saw", "Was Sie gesehen haben"], kind: "checks", o: [["crevasses", "Crevasses ouvertes", "Open crevasses", "Offene Spalten"], ["pont_fragile", "Pont de neige fragile", "Weak snow bridge", "Schwache Schneebrücke"], ["pont_effondre", "Pont de neige effondré", "Collapsed snow bridge", "Eingebrochene Schneebrücke"], ["glace_vive", "Glace vive", "Bare ice", "Blankeis"]] },
    serac: { k: "serac", l: ["Observation", "Observation", "Beobachtung"], kind: "select", o: [["chute", "Chute de sérac observée", "Serac fall observed", "Seracabbruch beobachtet"], ["menace", "Sérac menaçant", "Threatening serac", "Drohender Serac"]] },
    frequence: { k: "frequence", l: ["Chutes de pierres", "Rockfall", "Steinschlag"], kind: "select", o: [["isolees", "Isolées", "Occasional", "Vereinzelt"], ["frequentes", "Fréquentes", "Frequent", "Häufig"]] },
    moment: { k: "moment", l: ["Moment", "Time of day", "Tageszeit"], kind: "select", o: [["matin", "Matin", "Morning", "Morgens"], ["apres_midi", "Après-midi", "Afternoon", "Nachmittags"], ["toute", "Toute la journée", "All day", "Ganztägig"]] },
    cause: { k: "cause", l: ["Ce qui bloque", "What blocks it", "Was blockiert"], kind: "select", o: [["rimaye", "Rimaye", "Bergschrund", "Randkluft"], ["glacier", "Glacier (crevasses, recul)", "Glacier (crevasses, retreat)", "Gletscher (Spalten, Rückgang)"], ["eboulement", "Éboulement", "Rockslide", "Felssturz"], ["neige", "Neige ou glace", "Snow or ice", "Schnee oder Eis"], ["equipement", "Équipement absent ou abîmé", "Missing or damaged fixed gear", "Fehlende oder beschädigte Sicherungen"], ["autre", "Autre", "Other", "Anderes"]] },
    itineraire: { k: "itineraire", l: ["Itinéraire (nom)", "Route (name)", "Route (Name)"], kind: "text", max: 80, req: true }
  };

  // Types : saison, pictogramme, couleur, durée de vie (jours), champs. Les types d'été sont activés par la configuration.
  const TYPES = {
    avalanche: { s: "hiver", ic: "⚠️", c: "#ff3b2f", d: 7, l: ["Avalanche observée", "Avalanche observed", "Lawine beobachtet"], f: ["taille", "declenchement", "genre", "humidite", "orientation", "altitude", "cassure"] },
    signes: { s: "hiver", ic: "🔊", c: "#ff9a1f", d: 3, l: ["Signes d'alarme", "Warning signs", "Alarmzeichen"], f: ["signes", "orientation", "altitude"] },
    vent: { s: "hiver", ic: "💨", c: "#4aa3df", d: 2, l: ["Transport de neige par le vent", "Blowing snow", "Schneetransport durch Wind"], f: ["intensite", "direction", "altitude"] },
    stabilite: { s: "hiver", ic: "🧪", c: "#8e6bd8", d: 5, l: ["Test de stabilité", "Stability test", "Stabilitätstest"], f: ["test", "resultat", "profondeur", "orientation", "altitude"] },
    neige: { s: "hiver", ic: "❄️", c: "#2f7cff", d: 3, l: ["Qualité de la neige", "Snow quality", "Schneequalität"], f: ["qualite", "orientation", "altitude"] },
    fermeture: { s: "hiver", ic: "⛔", c: "#0c1620", d: 2, pro: true, l: ["Fermeture ou déclenchement préventif (pisteurs)", "Closure or avalanche control (ski patrol)", "Sperrung oder Sprengung (Pistendienst)"], f: ["action", "secteur"] },
    glacier: { s: "ete", ic: "🧊", c: "#29a3c7", d: 30, l: ["Glacier", "Glacier", "Gletscher"], f: ["glacier", "altitude"] },
    serac: { s: "ete", ic: "🧱", c: "#7a8b99", d: 14, l: ["Sérac", "Serac", "Serac"], f: ["serac", "altitude"] },
    pierres: { s: "ete", ic: "🪨", c: "#9a6b3f", d: 14, l: ["Chutes de pierres", "Rockfall", "Steinschlag"], f: ["frequence", "moment", "altitude"] },
    impraticable: { s: "ete", ic: "🚫", c: "#b0154a", d: 30, l: ["Itinéraire impraticable", "Route impassable", "Route nicht begehbar"], f: ["cause", "itineraire", "altitude"] }
  };
  const ROLES = { pratiquant: ["Pratiquant", "Recreationist", "Wintersportler/in"], guide: ["Guide", "Mountain guide", "Bergführer/in"], pisteur: ["Pisteur", "Ski patroller", "Pistenretter/in"] };

  const label = t => TYPES[t] ? L3(TYPES[t].l) : t;
  const icon = t => TYPES[t] ? TYPES[t].ic : "•";
  function fieldText(k, v) {
    const f = F[k];
    if (!f || v == null || v === "" || (Array.isArray(v) && !v.length)) return "";
    let val = v;
    if (f.kind === "select") { const o = (f.o || []).find(x => x[0] === String(v)); val = o ? T(o[1], o[2], o[3]) : v; }
    else if (f.kind === "checks") { val = [].concat(v).map(x => { const o = f.o.find(y => y[0] === x); return o ? T(o[1], o[2], o[3]) : x; }).join(", "); }
    else if (f.kind === "aspect") val = [].concat(v).map(aspName).join(", ");
    else if (k === "altitude") return v + " m";
    else if (f.kind === "number") val = v + " cm";
    const plain = ["qualite", "action", "serac", "cause", "frequence", "moment", "secteur", "itineraire"];
    if (f.kind === "checks" || plain.includes(k)) return String(val);
    return L3(f.l).replace(/ \(.*\)$/, "") + (root.LANG && root.LANG !== "fr" ? ": " : " : ") + val;
  }
  const details = it => (TYPES[it.type] ? TYPES[it.type].f : Object.keys(it.details || {})).map(k => fieldText(k, (it.details || {})[k])).filter(Boolean).join(" · ");
  function age(iso) {
    const t = new Date(iso).getTime();
    if (!isFinite(t)) return "";
    const h = Math.max(0, (Date.now() - t) / 36e5);
    if (h < 1) return T("il y a moins d'une heure", "less than an hour ago", "vor weniger als einer Stunde");
    if (h < 36) { const n = Math.round(h); return T(`il y a ${n} h`, `${n} h ago`, `vor ${n} Std.`); }
    const d = Math.round(h / 24);
    return T(`il y a ${d} jours`, `${d} days ago`, `vor ${d} Tagen`);
  }
  const trustNote = it => it.confiance
    ? T(`Signalé par un ${it.role === "pisteur" ? "pisteur" : "guide"} de confiance.`, `Reported by a trusted ${it.role === "pisteur" ? "ski patroller" : "mountain guide"}.`, `Gemeldet von ${it.role === "pisteur" ? "vertrauenswürdigem Pistendienst" : "vertrauenswürdigem Bergführer"}.`)
    : T("Observation d'un usager, non vérifiée par un service officiel.", "Observation by a user, not checked by an official service.", "Beobachtung eines Nutzers, nicht von einem offiziellen Dienst geprüft.");
  function card(it, opts) {
    const role = ROLES[it.role] ? L3(ROLES[it.role]) : "";
    const who = [it.pseudo, role].filter(Boolean).join(", ");
    const d = details(it);
    const ph = /^https:\/\//.test(it.photo || "") ? ` · <a href="${esc(it.photo)}" target="_blank" rel="noopener nofollow">${T("photo", "photo", "Foto")}</a>` : "";
    return `<div class="sigc"><b><span aria-hidden="true">${icon(it.type)}</span> ${esc(label(it.type))}</b> <span class="sigage">${esc(age(it.date))}</span>`
      + (d ? `<br><span>${esc(d)}</span>` : "") + (it.texte ? `<br><span>${esc(T("« " + it.texte + " »", "“" + it.texte + "”", "„" + it.texte + "“"))}</span>` : "")
      + `<br><small>${esc(who)}${ph}${opts && opts.massif ? " · " + esc(opts.massif) : ""}</small><br><small class="${it.confiance ? "sigok" : "signo"}">${esc(trustNote(it))}</small></div>`;
  }
  // Données publiées par le robot. Absentes ou vides : rien ne s'affiche.
  let dataP = null;
  function load() {
    if (!dataP) dataP = fetch("signalements.json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => {
      const now = Date.now();
      return ((j && j.items) || []).filter(it => TYPES[it.type] && isFinite(it.lat) && isFinite(it.lon) && (!it.expire || new Date(it.expire).getTime() > now));
    }).catch(() => []);
    return dataP;
  }
  let cfgP = null;
  function config() {
    if (!cfgP) cfgP = fetch("assets/signaler-config.json", { cache: "no-store" }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    return cfgP;
  }
  const ok = v => typeof v === "string" && v.length > 3 && !/REMPLACER/.test(v);
  // Le fournisseur choisi est-il complet ? Sinon, la page propose l'envoi par e-mail.
  function configured(c) {
    if (!c) return false;
    const p = c.provider || (c.form ? "google" : "email");
    if (p === "formbricks") { const f = c.formbricks || {}; return /^https:\/\/[\w.-]+(:\d+)?$/.test(f.base || "") && ok(f.environmentId) && ok(f.surveyId); }
    if (p === "google") { const g = c.google || c.form || {}; return /^https:\/\/docs\.google\.com\/forms\/.+\/formResponse$/.test(g.url || "") && ok(g.url); }
    return false;
  }
  const mailTo = c => (c && /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c.email || "") ? c.email : "team@labonnetrace.fr");
  // Envoi : promesse résolue si le fournisseur a reçu la réponse.
  function send(c, v) {
    const p = c.provider || "google";
    if (p === "formbricks") {
      const f = c.formbricks;
      return fetch(`${f.base}/api/v1/client/${encodeURIComponent(f.environmentId)}/responses`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surveyId: f.surveyId, finished: true, data: v, meta: { source: "labonnetrace", url: location.origin + location.pathname } })
      }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); });
    }
    // Google Forms ne renvoie pas de réponse lisible (mode no-cors) : un envoi sans erreur réseau vaut réussite.
    const g = c.google || c.form, E = g.entries || {}, body = new URLSearchParams();
    Object.entries(v).forEach(([k, x]) => { if (E[k] && x !== "") body.append(E[k], x); });
    return fetch(g.url, { method: "POST", mode: "no-cors", body }).then(() => {});
  }
  function divIcon(Lf, it) {
    const c = TYPES[it.type].c;
    return Lf.divIcon({ className: "sigm", html: `<span style="border-color:${c}${it.confiance ? ";box-shadow:0 0 0 2px #fff,0 0 0 4px " + c : ""}">${icon(it.type)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] });
  }

  // ---------- Formulaire (signaler.html) ----------
  function form(el, opts) {
    opts = opts || {};
    const Lf = root.L, st = { type: null, lat: null, lon: null };
    const q = new URLSearchParams(location.search);
    const css = `.sgt{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin:8px 0 14px}.sgt button{display:flex;gap:10px;align-items:center;text-align:start;min-height:56px;padding:8px 12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);cursor:pointer;font-weight:600}.sgt button[aria-pressed=true]{border:2px solid var(--ink);background:var(--snow)}.sgt span{font-size:24px}
#sgmap{height:300px;border-radius:12px;border:1px solid var(--line);margin:6px 0}
.sgf{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin:8px 0}.sgf .field textarea{font:inherit;font-size:16px;min-height:90px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
.sga{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}.sga label,.sgc2 label{display:flex;align-items:center;justify-content:center;gap:4px;min-height:40px;border:1px solid var(--line);border-radius:8px;font-weight:600;font-size:14px;cursor:pointer}.sgc2{display:grid;gap:6px}.sgc2 label{justify-content:flex-start;padding:4px 10px;font-weight:500}
.sga input:checked+span,.sgc2 input:checked+span{text-decoration:underline;text-decoration-thickness:3px}
.sgstep{margin:22px 0 6px;font-size:24px}.sgmsg{padding:12px 14px;border-radius:12px;background:var(--snow);margin:12px 0}.sgmsg pre{white-space:pre-wrap;font:14px/1.45 ui-monospace,monospace;margin:8px 0}
.sgpos{font-size:15px;margin:4px 0}`;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    config().then(cfg => {
      const ete = !!cfg.ete || q.get("ete") === "1";
      const types = Object.entries(TYPES).filter(([k, t]) => t.s === "hiver" || ete);
      const now = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
      el.innerHTML = `<div class="beta-note"><b>${T("Bêta.", "Beta.", "Beta.")}</b> ${T("Vos observations aident les autres à décider. Elles sont relues avant publication, sauf celles des guides et pisteurs de confiance. Une observation décrit un endroit et un moment : elle ne dit jamais qu'une pente est sûre.", "Your observations help others decide. They are reviewed before publication, except those of trusted guides and ski patrollers. An observation describes one place and one moment: it never says a slope is safe.", "Ihre Beobachtungen helfen anderen bei der Entscheidung. Sie werden vor der Veröffentlichung geprüft, außer die von vertrauenswürdigen Bergführern und Pistendiensten. Eine Beobachtung beschreibt einen Ort und einen Moment: Sie sagt nie, dass ein Hang sicher ist.")}</div>
<h2 class="sgstep">1. ${T("Ce que vous avez vu", "What you saw", "Was Sie gesehen haben")}</h2>
<div class="sgt" id="sgtypes" role="group">${types.filter(([k, t]) => t.s === "hiver").map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="false"><span aria-hidden="true">${t.ic}</span>${esc(L3(t.l))}</button>`).join("")}</div>
${ete ? `<p class="small" style="margin:6px 0 0">${T("Été", "Summer", "Sommer")}</p><div class="sgt" role="group">${types.filter(([k, t]) => t.s === "ete").map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="false"><span aria-hidden="true">${t.ic}</span>${esc(L3(t.l))}</button>`).join("")}</div>` : ""}
<div id="sgrest" hidden>
<h2 class="sgstep">2. ${T("Où", "Where", "Wo")}</h2>
<p class="small" style="margin:0">${T("Touchez la carte à l'endroit observé, ou utilisez votre position.", "Tap the map where you observed it, or use your location.", "Tippen Sie auf die Karte oder verwenden Sie Ihren Standort.")}</p>
<div id="sgmap"></div><p class="sgpos" id="sgpos"></p>
<button type="button" class="btn" id="sggps">${T("Utiliser ma position", "Use my location", "Meinen Standort verwenden")}</button>
<h2 class="sgstep">3. ${T("Les détails", "Details", "Details")}</h2>
<div class="sgf" id="sgdet"></div>
<div class="sgf">
<div class="field"><label for="sgdate">${T("Date et heure de l'observation", "Date and time observed", "Datum und Uhrzeit")}</label><input id="sgdate" type="datetime-local" value="${now}" max="${now}"></div>
<div class="field"><label for="sgrole">${T("Vous êtes", "You are", "Sie sind")}</label><select id="sgrole">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}">${esc(L3(v))}</option>`).join("")}</select></div>
<div class="field"><label for="sgpseudo">${T("Prénom ou pseudo (et station pour les pisteurs)", "First name or nickname (and resort for ski patrol)", "Vorname oder Spitzname (und Skigebiet für Pistendienst)")}</label><input id="sgpseudo" maxlength="40" autocomplete="nickname"></div>
<div class="field" id="sgcodef" hidden><label for="sgcode">${T("Code professionnel (facultatif)", "Professional code (optional)", "Profi-Code (optional)")}</label><input id="sgcode" maxlength="40" autocomplete="off"></div>
<div class="field"><label for="sgphoto">${T("Lien vers une photo (facultatif)", "Link to a photo (optional)", "Link zu einem Foto (optional)")}</label><input id="sgphoto" type="url" inputmode="url" placeholder="https://"></div>
<div class="field" style="grid-column:1/-1"><label for="sgtexte">${T("En quelques mots (facultatif)", "In a few words (optional)", "In wenigen Worten (optional)")}</label><textarea id="sgtexte" maxlength="500"></textarea></div>
</div>
<p class="small">${T("Confidentialité : nous publions le type, le lieu, l'heure, le pseudo, le rôle et votre texte. Pas de nom complet, pas d'e-mail, pas de compte. Évitez d'écrire des données personnelles. Pour retirer un signalement : " + mailTo(cfg) + ".", "Privacy: we publish the type, place, time, nickname, role and your text. No full name, no e-mail, no account. Please do not write personal data. To remove a report: " + mailTo(cfg) + ".", "Datenschutz: Veröffentlicht werden Art, Ort, Zeit, Spitzname, Rolle und Ihr Text. Kein voller Name, keine E-Mail, kein Konto. Bitte keine persönlichen Daten angeben. Zum Entfernen: " + mailTo(cfg) + ".")}${(cfg.provider || "") === "formbricks" ? " " + T("Les observations sont reçues par Formbricks, hébergé en Allemagne.", "Reports are received by Formbricks, hosted in Germany.", "Meldungen werden von Formbricks empfangen, gehostet in Deutschland.") : ""}</p>
<p><button type="button" class="btn primary" id="sgsend">${T("Envoyer l'observation", "Send the observation", "Beobachtung senden")}</button></p>
<div id="sgout" aria-live="polite"></div>
</div>`;
      let map = null, mk = null, G = null, names = {};
      const $ = id => el.querySelector("#" + id);
      const pos = () => {
        if (st.lat == null) { $("sgpos").textContent = T("Pas encore de position.", "No location yet.", "Noch kein Standort."); return; }
        const m = G && root.Common && Common.massifAt(G, st.lat, st.lon);
        $("sgpos").textContent = `${st.lat.toFixed(5)}, ${st.lon.toFixed(5)}` + (m ? " · " + T("massif", "area", "Gebiet") + " : " + (names[m] || m) : "");
      };
      const place = (lat, lon, fly) => {
        st.lat = +lat; st.lon = +lon;
        if (map) { if (mk) mk.setLatLng([lat, lon]); else mk = Lf.marker([lat, lon]).addTo(map); if (fly) map.setView([lat, lon], Math.max(map.getZoom(), 13)); }
        pos();
      };
      function initMap() {
        if (map || !Lf) return;
        map = Lf.map($("sgmap"), { zoomControl: true }).setView([45.6, 6.5], 7);
        if (root.IGNMap) { const Ly = IGNMap.layers(Lf); Ly.plan.addTo(map); IGNMap.abroad(map, Ly); }
        map.on("click", e => place(e.latlng.lat, e.latlng.lng));
        if (root.Common) Common.loadMassifs().then(g => {
          G = g;
          fetch("data.json").then(r => r.ok ? r.json() : null).then(d => { (d && d.massifs || []).forEach(m => names[m.id] = m.nom); pos(); }).catch(() => {});
          (g && g.features || []).forEach(f => { const p = f.properties; if (p.nom) names[p.id] = root.LANG === "de" && p.nom_de || root.LANG !== "fr" && p.nom_en || p.nom; });
          const mid = q.get("m"), f = mid && g && g.features.find(f => f.properties.id === mid);
          if (f && st.lat == null) map.fitBounds(Lf.geoJSON(f).getBounds());
          pos();
        });
        const la = parseFloat(q.get("lat")), lo = parseFloat(q.get("lon"));
        if (isFinite(la) && isFinite(lo)) place(la, lo, true);
        pos();
      }
      function fieldHtml(k) {
        const f = F[k], id = "sgx_" + k, lab = esc(L3(f.l));
        if (f.kind === "select") return `<div class="field"><label for="${id}">${lab}</label><select id="${id}" data-k="${k}"><option value="">—</option>${f.o.map(o => `<option value="${o[0]}">${esc(T(o[1], o[2], o[3]))}</option>`).join("")}</select></div>`;
        if (f.kind === "number") return `<div class="field"><label for="${id}">${lab}</label><input id="${id}" data-k="${k}" type="number" inputmode="numeric" min="${f.min}" max="${f.max}"></div>`;
        if (f.kind === "text") return `<div class="field"><label for="${id}">${lab}${f.req ? " *" : ""}</label><input id="${id}" data-k="${k}" maxlength="${f.max}"></div>`;
        if (f.kind === "aspect") return `<div class="field"><span class="small" style="font-weight:600">${lab}</span><div class="sga" data-k="${k}">${ASP.map(a => `<label><input type="checkbox" value="${a}" hidden><span>${aspName(a)}</span></label>`).join("")}</div></div>`;
        if (f.kind === "checks") return `<div class="field"><span class="small" style="font-weight:600">${lab}</span><div class="sgc2" data-k="${k}">${f.o.map(o => `<label><input type="checkbox" value="${o[0]}"><span>${esc(T(o[1], o[2], o[3]))}</span></label>`).join("")}</div></div>`;
        return "";
      }
      function pick(t) {
        st.type = t;
        el.querySelectorAll("[data-t]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.t === t)));
        $("sgdet").innerHTML = TYPES[t].f.map(fieldHtml).join("");
        if (TYPES[t].pro) { $("sgrole").value = "pisteur"; }
        $("sgrest").hidden = false; $("sgout").innerHTML = "";
        initMap(); setTimeout(() => map && map.invalidateSize(), 50);
        role();
      }
      function role() { $("sgcodef").hidden = $("sgrole").value === "pratiquant"; }
      el.addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (b) pick(b.dataset.t); });
      $("sgrole").addEventListener("change", role);
      $("sggps").addEventListener("click", () => {
        if (!navigator.geolocation) { $("sgpos").textContent = T("Position indisponible sur cet appareil.", "Location not available on this device.", "Standort auf diesem Gerät nicht verfügbar."); return; }
        $("sgpos").textContent = T("Localisation…", "Locating…", "Standort wird gesucht…");
        navigator.geolocation.getCurrentPosition(p => place(p.coords.latitude, p.coords.longitude, true), () => { $("sgpos").textContent = T("Position refusée : touchez la carte.", "Location refused: tap the map.", "Standort abgelehnt: auf die Karte tippen."); }, { enableHighAccuracy: true, timeout: 12000 });
      });
      function collect() {
        const det = {};
        $("sgdet").querySelectorAll("[data-k]").forEach(n => {
          const k = n.dataset.k;
          if (n.matches("select,input")) { if (n.value !== "") det[k] = F[k].kind === "number" ? +n.value : n.value.trim(); }
          else { const v = [...n.querySelectorAll("input:checked")].map(i => i.value); if (v.length) det[k] = v; }
        });
        const d = $("sgdate").value ? new Date($("sgdate").value) : new Date();
        return { type: st.type, lat: st.lat, lon: st.lon, date: (isFinite(d) ? d : new Date()).toISOString(), role: $("sgrole").value, pseudo: $("sgpseudo").value.trim().slice(0, 40), code: $("sgcode").value.trim().slice(0, 40), photo: $("sgphoto").value.trim(), texte: $("sgtexte").value.trim().slice(0, 500), details: det, langue: root.LANG || "fr" };
      }
      function check(r) {
        if (!r.type) return T("Choisissez ce que vous avez vu.", "Choose what you saw.", "Wählen Sie, was Sie gesehen haben.");
        if (r.lat == null) return T("Indiquez l'endroit sur la carte.", "Mark the place on the map.", "Markieren Sie den Ort auf der Karte.");
        const miss = TYPES[r.type].f.find(k => F[k].req && !r.details[k]);
        if (miss) return T("Complétez : ", "Please fill in: ", "Bitte ausfüllen: ") + L3(F[miss].l);
        if (TYPES[r.type].pro && r.role === "pratiquant") return T("Ce type est réservé aux pisteurs et aux guides.", "This type is for ski patrollers and guides.", "Diese Art ist Pistendienst und Bergführern vorbehalten.");
        if (TYPES[r.type].pro && !r.pseudo) return T("Indiquez votre nom et votre station.", "Give your name and resort.", "Geben Sie Namen und Skigebiet an.");
        if (r.photo && !/^https:\/\/\S+$/.test(r.photo)) return T("Le lien de la photo doit commencer par https://", "The photo link must start with https://", "Der Fotolink muss mit https:// beginnen.");
        if (new Date(r.date).getTime() > Date.now() + 36e5) return T("La date est dans le futur.", "The date is in the future.", "Das Datum liegt in der Zukunft.");
        return null;
      }
      function text(r) {
        const it = Object.assign({}, r, { date: r.date });
        return [label(r.type), `${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}`, new Date(r.date).toLocaleString(root.LOC || "fr-FR"), details(it), r.texte, [r.pseudo, ROLES[r.role] ? L3(ROLES[r.role]) : ""].filter(Boolean).join(", "), r.photo].filter(Boolean).join("\n") + "\n\n" + JSON.stringify({ type: r.type, lat: +r.lat.toFixed(5), lon: +r.lon.toFixed(5), date: r.date, role: r.role, details: r.details });
      }
      function fallback(r, why) {
        const body = text(r);
        $("sgout").innerHTML = `<div class="sgmsg"><b>${why || T("L'envoi direct n'est pas encore branché.", "Direct sending is not connected yet.", "Das direkte Senden ist noch nicht eingerichtet.")}</b> ${T("Envoyez-nous l'observation par e-mail, ou copiez-la.", "Send us the observation by e-mail, or copy it.", "Senden Sie uns die Beobachtung per E-Mail oder kopieren Sie sie.")}<pre>${esc(body)}</pre>
<a class="btn primary" style="display:inline-flex;align-items:center;text-decoration:none" href="mailto:${esc(mailTo(cfg))}?subject=${encodeURIComponent("Signalement : " + label(r.type))}&body=${encodeURIComponent(body)}">${T("Envoyer par e-mail", "Send by e-mail", "Per E-Mail senden")}</a> <button type="button" class="btn" id="sgcopy">${T("Copier", "Copy", "Kopieren")}</button></div>`;
        $("sgcopy").onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(body) : Promise.reject()).then(() => { $("sgcopy").textContent = T("Copié", "Copied", "Kopiert"); }).catch(() => {}); };
      }
      $("sgsend").addEventListener("click", () => {
        const r = collect(), err = check(r);
        if (err) { $("sgout").innerHTML = `<div class="sgmsg">${esc(err)}</div>`; return; }
        if (root.Stats) Stats.ev("signaler/envoi", r.type);
        if (!configured(cfg)) { fallback(r); return; }
        const v = { type: r.type, lat: r.lat.toFixed(5), lon: r.lon.toFixed(5), date: r.date, role: r.role, pseudo: r.pseudo, texte: r.texte, details: JSON.stringify(r.details), photo: r.photo, code: r.code, langue: r.langue };
        $("sgsend").disabled = true;
        send(cfg, v).then(() => {
          $("sgout").innerHTML = `<div class="sgmsg"><b>${T("Merci, c'est envoyé.", "Thank you, it has been sent.", "Danke, gesendet.")}</b> ${T("Votre observation sera publiée après relecture (en général dans la journée).", "Your observation will be published after review (usually within the day).", "Ihre Beobachtung wird nach Prüfung veröffentlicht (meist am selben Tag).")}</div>`;
          $("sgsend").disabled = false; $("sgtexte").value = "";
        }).catch(() => { $("sgsend").disabled = false; fallback(r, T("L'envoi a échoué (pas de réseau ?).", "Sending failed (no network?).", "Senden fehlgeschlagen (kein Netz?).")); });
      });
      const t0 = q.get("type");
      if (t0 && TYPES[t0] && (TYPES[t0].s === "hiver" || ete)) pick(t0);
    });
  }

  root.Signaler = { TYPES, F, ROLES, label, icon, details, age, trustNote, card, load, config, configured, send, divIcon, form, esc };
})(window);
