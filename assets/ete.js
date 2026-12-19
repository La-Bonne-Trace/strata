// Conditions d'été (bêta) : regel, isotherme, orages, chaleur et dernières sorties, massif par massif.
// Lit conditions-ete.json (robot) et, s'il existe, signalements.json (glacier, sérac, chutes de pierres, itinéraire).
(function () {
  const $ = id => document.getElementById(id);
  const T = (fr, en, de) => (typeof tx === "function" ? tx(fr, en, de) : fr);
  const loc = typeof LOC !== "undefined" ? LOC : "fr-FR";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const st = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const pd = s => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const fd = (s, o) => pd(s).toLocaleDateString(loc, o || { weekday: "long", day: "numeric", month: "long" });
  const n0 = x => Number(x).toLocaleString(loc);

  const GROUPES = {
    alpes: T("Alpes du Nord", "Northern French Alps", "Französische Nordalpen"),
    "alpes-sud": T("Alpes du Sud", "Southern French Alps", "Französische Südalpen"),
    pyrenees: T("Pyrénées", "Pyrenees", "Pyrenäen"), corse: T("Corse", "Corsica", "Korsika"),
    suisse: T("Suisse", "Switzerland", "Schweiz"), autriche: T("Autriche", "Austria", "Österreich"), italie: T("Italie", "Italy", "Italien")
  };
  const COND = {
    excellent: T("Excellentes", "Excellent", "Ausgezeichnet"), good: T("Bonnes", "Good", "Gut"),
    average: T("Moyennes", "Average", "Mittel"), poor: T("Mauvaises", "Poor", "Schlecht"), awful: T("Exécrables", "Awful", "Sehr schlecht")
  };
  const ACT = {
    snow_ice_mixed: T("neige, glace, mixte", "snow, ice, mixed", "Schnee, Eis, kombiniert"), mountain_climbing: T("rocher haute montagne", "alpine rock", "alpiner Fels"),
    ice_climbing: T("cascade de glace", "ice climbing", "Eisklettern"), rock_climbing: T("escalade", "rock climbing", "Klettern")
  };
  const SIG = {
    glacier: T("Glacier", "Glacier", "Gletscher"), serac: T("Sérac", "Serac", "Séracs"),
    pierres: T("Chutes de pierres", "Rockfall", "Steinschlag"), itineraire: T("Itinéraire impraticable", "Route impassable", "Route nicht begehbar")
  };

  document.title = T("Conditions d'été · La Bonne Trace", "Summer conditions · La Bonne Trace", "Sommerverhältnisse · La Bonne Trace");
  $("lead").textContent = T("Conditions d'été", "Summer conditions", "Sommerverhältnisse");
  $("sub").textContent = T("Alpinisme : regel, isotherme 0 °C, orages de l'après-midi et dernières sorties publiées, massif par massif.",
    "Mountaineering: overnight refreeze, freezing level, afternoon storms and the latest published outings, area by area.",
    "Hochtouren: nächtliches Gefrieren, Nullgradgrenze, Nachmittagsgewitter und die zuletzt veröffentlichten Touren, Gebiet für Gebiet.");
  $("mlab").textContent = T("Massif", "Area", "Gebiet");
  $("ld").textContent = T("Chargement…", "Loading…", "Wird geladen…");
  $("warn").textContent = T("Cette page résume des prévisions et des sorties publiées. Elle ne dit jamais qu'un passage est sûr : vos observations sur place et votre jugement décident.",
    "This page summarises forecasts and published outings. It never says a passage is safe: what you observe on site and your own judgement decide.",
    "Diese Seite fasst Prognosen und veröffentlichte Touren zusammen. Sie sagt nie, dass eine Stelle sicher ist: Ihre Beobachtungen vor Ort und Ihr eigenes Urteil entscheiden.");
  $("src").innerHTML = T(
    'Météo : <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0), modèle à l\'altitude indiquée. Sorties : <a href="https://www.camptocamp.org" target="_blank" rel="noopener">Camptocamp</a>, titre et lien seulement ; le récit reste sur Camptocamp.',
    'Weather: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0), model at the stated altitude. Outings: <a href="https://www.camptocamp.org" target="_blank" rel="noopener">Camptocamp</a>, title and link only; the full report stays on Camptocamp.',
    'Wetter: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0), Modell auf der angegebenen Höhe. Touren: <a href="https://www.camptocamp.org" target="_blank" rel="noopener">Camptocamp</a>, nur Titel und Link; der Bericht bleibt auf Camptocamp.');

  const BETA = `<span class="beta">${T("Bêta", "Beta", "Beta")}</span>`;
  const NOTE = `<div class="beta-note">${T("<b>En évaluation.</b> Les conditions changent vite en montagne ; les sorties publiées décrivent un jour passé. Ne dit jamais qu'un passage est sûr.",
    "<b>Under evaluation.</b> Conditions change fast in the mountains; published outings describe a past day. Never says a passage is safe.",
    "<b>In Erprobung.</b> Die Verhältnisse ändern sich in den Bergen schnell; veröffentlichte Touren beschreiben einen vergangenen Tag. Sagt nie, dass eine Stelle sicher ist.")}</div>`;

  let E = null, S = [];
  const LG = typeof LANG !== "undefined" ? LANG : "fr";
  const nom = m => (LG === "de" && m.nom_de) || (LG !== "fr" && m.nom_en) || m.nom;

  function dayLabel(d) {
    const t = new Date(), a = iso(t), b = iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1));
    const w = fd(d);
    return d === a ? T("Aujourd'hui", "Today", "Heute") + " · " + w : d === b ? T("Demain", "Tomorrow", "Morgen") + " · " + w : w.charAt(0).toUpperCase() + w.slice(1);
  }
  const ind = (cls, title, detail) => `<div class="ind"><i class="dot ${cls}" aria-hidden="true"></i><div><b>${title}</b>${detail ? `<span>${detail}</span>` : ""}</div></div>`;

  function day(j, alt) {
    const A = n0(alt) + " m";
    const rows = [];
    if (j.regel) {
      const R = {
        bon: ["ok", T(`Bon regel probable à ${A}`, `Refreeze likely at ${A}`, `Gefrieren auf ${A} wahrscheinlich`)],
        partiel: ["mid", T(`Regel partiel à ${A}`, `Partial refreeze at ${A}`, `Teilweises Gefrieren auf ${A}`)],
        faible: ["mid", T(`Regel faible à ${A}, nuit nuageuse`, `Weak refreeze at ${A}, cloudy night`, `Schwaches Gefrieren auf ${A}, bewölkte Nacht`)],
        absent: ["bad", T(`Pas de regel à ${A}`, `No refreeze at ${A}`, `Kein Gefrieren auf ${A}`)]
      }[j.regel] || ["na", "?"];
      const det = (j.iso_nuit_min != null ? T(`Isotherme 0 °C descendue vers ${n0(j.iso_nuit_min)} m la nuit`, `Freezing level down to about ${n0(j.iso_nuit_min)} m overnight`, `Nullgradgrenze nachts bis etwa ${n0(j.iso_nuit_min)} m`) : "") +
        (j.nuages_nuit != null ? T(` · nuages ${j.nuages_nuit} %`, ` · cloud ${j.nuages_nuit}%`, ` · Bewölkung ${j.nuages_nuit} %`) : "");
      rows.push(ind(R[0], R[1], T("Nuit précédente. ", "Previous night. ", "Vorherige Nacht. ") + det));
    }
    if (j.iso_jour_max != null) {
      const c = j.iso_jour_max > alt + 500 ? "bad" : j.iso_jour_max > alt ? "mid" : "ok";
      rows.push(ind(c, T(`Isotherme 0 °C vers ${n0(j.iso_jour_max)} m en journée`, `Freezing level around ${n0(j.iso_jour_max)} m during the day`, `Nullgradgrenze tagsüber bei etwa ${n0(j.iso_jour_max)} m`),
        T("Plus elle monte au-dessus de l'itinéraire, plus la neige ramollit et les ponts de neige s'affaiblissent.", "The higher it rises above the route, the softer the snow and the weaker the snow bridges.", "Je höher sie über der Route liegt, desto weicher der Schnee und desto schwächer die Schneebrücken.")));
    }
    if (j.orage) {
      const O = {
        probable: ["bad", T("Orages probables l'après-midi", "Afternoon thunderstorms likely", "Nachmittags Gewitter wahrscheinlich")],
        possible: ["mid", T("Orages possibles l'après-midi", "Afternoon thunderstorms possible", "Nachmittags Gewitter möglich")],
        faible: ["ok", T("Orages peu probables l'après-midi", "Afternoon thunderstorms unlikely", "Nachmittags Gewitter wenig wahrscheinlich")]
      }[j.orage];
      rows.push(ind(O[0], O[1], T(`Énergie orageuse (CAPE) jusqu'à ${n0(j.cape_max)} J/kg · risque de pluie ${j.prob_precip_max} % (12 h-20 h)`,
        `Storm energy (CAPE) up to ${n0(j.cape_max)} J/kg · chance of rain ${j.prob_precip_max}% (12:00-20:00)`,
        `Gewitterenergie (CAPE) bis ${n0(j.cape_max)} J/kg · Regenwahrscheinlichkeit ${j.prob_precip_max} % (12-20 Uhr)`)));
    }
    if (j.t_ref_max != null) {
      const c = j.t_ref_max >= 8 ? "bad" : j.t_ref_max >= 3 ? "mid" : "ok";
      rows.push(ind(c, T(`Chaleur à ${A} : jusqu'à ${j.t_ref_max} °C`, `Heat at ${A}: up to ${j.t_ref_max} °C`, `Wärme auf ${A}: bis ${j.t_ref_max} °C`),
        j.t_ref_min != null ? T(`Minimum la nuit : ${j.t_ref_min} °C. La chaleur favorise les chutes de pierres et de séracs.`, `Night minimum: ${j.t_ref_min} °C. Heat favours rockfall and serac falls.`, `Nachtminimum: ${j.t_ref_min} °C. Wärme begünstigt Stein- und Eisschlag.`) : ""));
    }
    return `<article class="day"><h3>${esc(dayLabel(j.date))}</h3>${rows.join("") || `<p class="empty">${T("Pas de prévision.", "No forecast.", "Keine Prognose.")}</p>`}</article>`;
  }

  function outing(o) {
    const meta = [o.date ? fd(o.date, { day: "numeric", month: "short" }) : "", o.cotation || "", o.alt ? n0(o.alt) + " m" : "",
      (o.act || []).map(a => ACT[a] || a).join(", ")].filter(Boolean).join(" · ");
    return `<li><a href="${esc(o.lien)}" target="_blank" rel="noopener">${esc(o.titre)}</a><div class="meta">${o.cond ? `<span class="tag">${T("Conditions", "Conditions", "Verhältnisse")} : ${esc(COND[o.cond] || o.cond)}</span>` : ""}${esc(meta)}${o.auteur ? esc(T(" · par ", " · by ", " · von ") + o.auteur) : ""}</div></li>`;
  }

  function near(s, m) {
    if (s.massif && s.massif === m.id) return true;
    const la = +s.lat, lo = +s.lon;
    if (!isFinite(la) || !isFinite(lo) || !m.centre) return false;
    const dy = (la - m.centre[0]) * 111, dx = (lo - m.centre[1]) * 111 * Math.cos(m.centre[0] * Math.PI / 180);
    return Math.hypot(dx, dy) <= 20;
  }

  function show(id) {
    const m = E.massifs.find(x => x.id === id) || E.massifs[0];
    if (!m) return;
    st.set("ete", m.id);
    const age = (Date.now() - new Date(E.maj + ":00").getTime()) / 36e5;
    const old = age > 30 ? `<p class="beta-note">${T(`Données du ${esc(fd(E.maj))} : la mise à jour automatique ne tourne qu'en saison (mai à octobre).`, `Data from ${esc(fd(E.maj))}: automatic updates only run in season (May to October).`, `Daten vom ${esc(fd(E.maj))}: Die automatische Aktualisierung läuft nur in der Saison (Mai bis Oktober).`)}</p>` : "";
    const jours = (m.jours || []).map(j => day(j, m.alt_ref)).join("");
    const outs = m.sorties || [];
    const sig = S.filter(s => SIG[s.type] && near(s, m));
    $("out").innerHTML = `<h2>${esc(nom(m))} ${BETA}</h2>${NOTE}${old}
      <div class="days">${jours || `<p class="empty">${T("Météo indisponible pour ce massif.", "Weather unavailable for this area.", "Wetter für dieses Gebiet nicht verfügbar.")}</p>`}</div>
      <h2 class="sec">${T("Dernières sorties publiées", "Latest published outings", "Zuletzt veröffentlichte Touren")}</h2>
      ${outs.length ? `<ul class="outs">${outs.map(outing).join("")}</ul><p class="small">${T("Sorties des 14 derniers jours sur Camptocamp. Chacune décrit un jour passé : lisez le récit complet sur Camptocamp.", "Outings from the last 14 days on Camptocamp. Each one describes a past day: read the full report on Camptocamp.", "Touren der letzten 14 Tage auf Camptocamp. Jede beschreibt einen vergangenen Tag: Lesen Sie den ganzen Bericht auf Camptocamp.")}</p>`
        : `<p class="empty">${T("Aucune sortie d'alpinisme publiée ces 14 derniers jours dans ce secteur.", "No mountaineering outing published in this area in the last 14 days.", "In den letzten 14 Tagen keine Hochtour in diesem Gebiet veröffentlicht.")}</p>`}
      ${sig.length ? `<h2 class="sec">${T("Signalements", "Reports", "Meldungen")}</h2><ul class="outs">${sig.slice(0, 12).map(s => `<li><span class="tag">${esc(SIG[s.type])}</span>${s.date ? esc(fd(s.date, { day: "numeric", month: "short" })) + " · " : ""}${esc(s.titre || s.texte || "")}${s.lien ? ` · <a href="${esc(s.lien)}" target="_blank" rel="noopener">${T("Voir", "View", "Ansehen")}</a>` : ""}</li>`).join("")}</ul>` : ""}`;
  }

  function fill() {
    const G = {};
    E.massifs.forEach(m => (G[m.groupe] = G[m.groupe] || []).push(m));
    const order = ["alpes", "alpes-sud", "pyrenees", "corse", "suisse", "italie", "autriche"];
    $("m").innerHTML = Object.keys(G).sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .map(g => `<optgroup label="${esc(GROUPES[g] || g)}">${G[g].map(m => `<option value="${esc(m.id)}" translate="no">${esc(nom(m))}</option>`).join("")}</optgroup>`).join("");
    const h = location.hash.slice(1), last = st.get("ete", null), ok = id => E.massifs.some(m => m.id === id);
    const start = ok(h) ? h : ok(last) ? last : ok("mont-blanc") ? "mont-blanc" : E.massifs[0].id;
    $("m").value = start;
    show(start);
    $("m").onchange = () => { history.replaceState(null, "", "#" + $("m").value); show($("m").value); };
  }

  function spring() {
    $("m").closest(".pick").hidden = true;
    $("out").innerHTML = `<h2>${T("Bientôt", "Coming soon", "Demnächst")} ${BETA}</h2>
      <p>${T("Cette page s'active au printemps, quand la saison d'alpinisme commence : regel, isotherme 0 °C, orages de l'après-midi et dernières sorties publiées, massif par massif.",
        "This page switches on in spring, when the mountaineering season starts: overnight refreeze, freezing level, afternoon storms and the latest published outings, area by area.",
        "Diese Seite wird im Frühjahr aktiviert, wenn die Hochtourensaison beginnt: nächtliches Gefrieren, Nullgradgrenze, Nachmittagsgewitter und die zuletzt veröffentlichten Touren, Gebiet für Gebiet.")}</p>
      <p><a href="index.html">${T("En attendant, la carte du risque d'avalanche", "Meanwhile, the avalanche danger map", "Bis dahin: die Karte der Lawinengefahr")}</a></p>`;
  }

  fetch("signalements.json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => {
    S = Array.isArray(j) ? j : (j && (j.signalements || j.items)) || [];
    if (E) show($("m").value);
  }).catch(() => {});
  fetch("conditions-ete.json", { cache: "no-store" }).then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(j => { if (!j || !j.massifs || !j.massifs.length) throw 0; E = j; fill(); })
    .catch(spring);
  addEventListener("hashchange", () => { const h = location.hash.slice(1); if (E && E.massifs.some(m => m.id === h)) { $("m").value = h; show(h); } });
})();
