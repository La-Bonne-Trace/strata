// Parcours des testeurs bêta : questionnaire « avant » (beta.html), puis « après » (avis.html).
// Les formulaires sont affichés ici, dans la langue du visiteur ; les réponses partent chez Formbricks
// (API publique, sans clé, identifiants dans assets/beta-config.json, écrits par robot/beta_questionnaires.py).
// Sans configuration : e-mail prérempli à team@. Les valeurs envoyées sont des libellés français stables.
(function (root) {
  const T = (fr, en, de) => root.tx ? root.tx(fr, en, de) : fr;
  const LANG = root.LANG || "fr";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  // Testeur anonyme et groupe d'invitation (?g=guides, ?g=dav…).
  function tid() {
    let t = store.get("lbt-tid");
    if (!t) { t = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); store.set("lbt-tid", t); }
    return t;
  }
  const g0 = new URLSearchParams(location.search).get("g");
  if (g0 && /^[\w-]{1,30}$/.test(g0)) store.set("lbt-g", g0);
  const groupe = () => store.get("lbt-g") || "";
  // Parrain : le testeur qui a partagé le lien (?par=<son identifiant>).
  const p0 = new URLSearchParams(location.search).get("par");
  if (p0 && /^\w{6,20}$/.test(p0) && !store.get("lbt-par")) store.set("lbt-par", p0);

  // Bloc « partager à 2-3 potes » : partage du téléphone, WhatsApp, copie du lien.
  function lienPartage() {
    return "https://labonnetrace.fr/beta.html?" + new URLSearchParams(Object.assign(groupe() ? { g: groupe() } : {}, { par: tid() })).toString();
  }
  function partage(el) {
    const url = lienPartage();
    const msg = T("Je teste La Bonne Trace, un outil gratuit fait par un pratiquant pour préparer ses sorties : bulletin avalanche, météo, pentes et itinéraires au même endroit. Il cherche des retours, ça prend 2 minutes : ",
      "I'm testing La Bonne Trace, a free tool made by a ski tourer to plan outings: avalanche bulletin, weather, slopes and routes in one place. He's looking for feedback, it takes 2 minutes: ",
      "Ich teste La Bonne Trace, ein kostenloses Tool von einem Tourengeher zur Tourenplanung: Lawinenbericht, Wetter, Hangneigung und Touren an einem Ort. Er sucht Feedback, dauert 2 Minuten: ") + url;
    const box = document.createElement("div");
    box.className = "bq-share";
    box.innerHTML = `<h3>${esc(T("Ça vous a plu ? Donnez-moi un coup de pouce", "Liked it? Give me a hand", "Hat es gefallen? Hilf mir weiter"))}</h3>
      <p>${esc(T("Partagez le lien à 2 ou 3 personnes avec qui vous partez en montagne. Plus on est de pratiquants à tester, meilleur sera l'outil.", "Share the link with 2 or 3 people you go to the mountains with. The more people test it, the better the tool gets.", "Teile den Link mit 2 oder 3 Leuten, mit denen du in die Berge gehst. Je mehr testen, desto besser wird das Tool."))}</p>
      <div class="bq-sharebtns">
        ${navigator.share ? `<button type="button" class="btn primary" data-s="natif">${esc(T("Partager", "Share", "Teilen"))}</button>` : ""}
        <a class="btn${navigator.share ? "" : " primary"}" data-s="whatsapp" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>
        <button type="button" class="btn" data-s="copier">${esc(T("Copier le lien", "Copy link", "Link kopieren"))}</button>
      </div><p class="small" data-s="ok" hidden>${esc(T("Lien copié !", "Link copied!", "Link kopiert!"))}</p>`;
    box.addEventListener("click", e => {
      const b = e.target.closest("[data-s]"); if (!b) return;
      if (root.Stats && root.Stats.ev) root.Stats.ev("beta/partage-" + b.dataset.s);
      if (b.dataset.s === "natif") navigator.share({ title: "La Bonne Trace", text: msg.replace(url, "").trim(), url }).catch(() => {});
      if (b.dataset.s === "copier") (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { box.querySelector('[data-s="ok"]').hidden = false; }).catch(() => { prompt(T("Copiez ce lien :", "Copy this link:", "Diesen Link kopieren:"), url); });
    });
    el.lastElementChild ? el.insertBefore(box, el.lastElementChild) : el.appendChild(box);
  }

  // [code, libellé français envoyé, anglais, allemand]
  const O = (...l) => l.map(([c, fr, en, de]) => ({ c, fr, l: T(fr, en, de) }));
  const OUTILS_FR = [["c2c", "Camptocamp", "Camptocamp", "Camptocamp"], ["skitour", "Skitour.fr", "Skitour.fr", "Skitour.fr"], ["bera", "Site de Météo-France (BERA)", "Météo-France website (BERA)", "Météo-France (BERA)"], ["iphigenie", "Iphigénie", "Iphigénie", "Iphigénie"]];
  const OUTILS_DE = [["bergfex", "bergfex", "bergfex", "bergfex"], ["ava", "alpenvereinaktiv", "alpenvereinaktiv", "alpenvereinaktiv"], ["lwd", "Site d'un service avalanche (LWD, avalanche.report…)", "An avalanche service website (LWD, avalanche.report…)", "Website eines Lawinenwarndienstes (LWD, avalanche.report…)"], ["skitourenguru", "Skitourenguru", "Skitourenguru", "Skitourenguru"]];
  const OUTILS_TOUS = [["whiterisk", "White Risk", "White Risk", "White Risk"], ["komoot", "Komoot", "Komoot", "Komoot"], ["outdooractive", "Outdooractive", "Outdooractive", "Outdooractive"], ["strava", "Strava", "Strava", "Strava"],
    ["humain", "Un guide, un club ou des amis", "A guide, a club or friends", "Ein Bergführer, ein Verein oder Freunde"], ["rien", "Rien de particulier", "Nothing in particular", "Nichts Bestimmtes"], ["autre", "Autre", "Other", "Anderes"]];
  const outils = () => O(...(LANG === "de" ? [...OUTILS_DE, ...OUTILS_FR] : [...OUTILS_FR, ...OUTILS_DE]), ...OUTILS_TOUS);

  const Q = {
    profil: () => ({ t: "un", q: T("Vous êtes…", "You are…", "Sie sind…"), o: O(["pratiquant", "Pratiquant·e", "A recreational skier / mountaineer", "Freizeitsportler·in"], ["guide", "Guide, accompagnateur·rice ou moniteur·rice", "Mountain guide, leader or instructor", "Bergführer·in, Wanderführer·in oder Skilehrer·in"], ["pisteur", "Pisteur·se ou secouriste", "Ski patrol or rescuer", "Pistenretter·in oder Bergretter·in"], ["autre_pro", "Autre professionnel de la montagne", "Other mountain professional", "Andere Bergberufe"]) }),
    hiver: () => ({ t: "plusieurs", q: T("L'hiver, vous pratiquez…", "In winter, you do…", "Im Winter machen Sie…"), o: O(["skirando", "Ski de randonnée", "Ski touring", "Skitouren"], ["freeride", "Freeride, hors-piste", "Freeride, off-piste", "Freeride, Variantenfahren"], ["raquettes", "Raquettes", "Snowshoeing", "Schneeschuhwandern"], ["piste_montee", "Montée sur piste en peau", "Uphill on groomed pistes", "Pistentouren"], ["alpi", "Alpinisme hivernal", "Winter mountaineering", "Winterbergsteigen"], ["cascade", "Cascade de glace", "Ice climbing", "Eisklettern"], ["piste", "Ski de piste seulement", "Resort skiing only", "Nur Pistenskifahren"]) }),
    ete: () => ({ t: "plusieurs", q: T("Et hors de l'hiver, quelles autres activités de montagne pratiquez-vous ?", "And outside winter, what other mountain activities do you do?", "Und außerhalb des Winters: Welche anderen Bergsportarten machen Sie?"), facultatif: true, o: O(["rando", "Randonnée", "Hiking", "Wandern"], ["trail", "Trail", "Trail running", "Trailrunning"], ["alpinisme", "Alpinisme", "Mountaineering", "Hochtouren"], ["escalade", "Escalade", "Climbing", "Klettern"], ["viaferrata", "Via ferrata", "Via ferrata", "Klettersteig"], ["vtt", "VTT", "Mountain biking", "Mountainbiken"], ["canyoning", "Canyoning", "Canyoning", "Canyoning"], ["parapente", "Parapente", "Paragliding", "Gleitschirmfliegen"], ["aucune", "Pas de montagne l'été", "No mountain sports in summer", "Im Sommer kein Bergsport"]) }),
    sorties: () => ({ t: "un", q: T("Combien de sorties en montagne l'hiver ?", "How many mountain outings per winter?", "Wie viele Touren pro Winter?"), o: O(["0-5", "0 à 5", "0 to 5", "0 bis 5"], ["6-15", "6 à 15", "6 to 15", "6 bis 15"], ["16-30", "16 à 30", "16 to 30", "16 bis 30"], ["30+", "Plus de 30", "More than 30", "Mehr als 30"]) }),
    outil: () => ({ t: "un", q: T("Pour préparer une sortie, votre outil principal ?", "To plan an outing, your main tool?", "Ihr wichtigstes Werkzeug für die Tourenplanung?"), aide: T("Un seul choix : celui que vous ouvrez en premier.", "One choice: the one you open first.", "Eine Wahl: das, was Sie zuerst öffnen."), o: outils() }),
    outil_autre: () => ({ t: "texte", q: T("Lequel ?", "Which one?", "Welches?"), si: ["outil", "autre"] }),
    autres_outils: () => ({ t: "texte", q: T("D'autres outils que vous utilisez parfois ?", "Other tools you sometimes use?", "Andere Werkzeuge, die Sie manchmal nutzen?"), facultatif: true }),
    manque: () => ({ t: "long", q: T("Qu'est-ce qui vous manque dans les outils que vous utilisez ?", "What is missing in the tools you use?", "Was fehlt Ihnen bei den Werkzeugen, die Sie nutzen?"), facultatif: true }),
    essaye: () => ({ t: "plusieurs", q: T("Qu'avez-vous essayé ?", "What did you try?", "Was haben Sie ausprobiert?"), o: O(["carte", "La carte", "The map", "Die Karte"], ["bulletin", "Le bulletin", "The bulletin", "Den Lawinenbericht"], ["verifier", "Vérifier un itinéraire", "Check a route", "Tour prüfen"], ["trouver", "Trouver une sortie", "Find an outing", "Tour finden"], ["apprendre", "Apprendre", "Learn", "Lernen"], ["groupe", "Sortie en groupe", "Group outing", "Gruppentour"]) }),
    compare: () => ({ t: "un", q: T("Par rapport à ce que vous utilisez déjà, La Bonne Trace…", "Compared with what you already use, La Bonne Trace…", "Im Vergleich zu dem, was Sie schon nutzen, würde La Bonne Trace…"), o: O(["remplace", "le remplacerait", "would replace it", "es ersetzen"], ["complete", "le compléterait", "would complement it", "es ergänzen"], ["non", "ne m'apporte pas grand-chose", "doesn't add much for me", "mir wenig bringen"]) }),
    aide: () => ({ t: "long", q: T("Qu'est-ce qui vous a été utile ?", "What was useful?", "Was war nützlich?"), facultatif: true }),
    gene: () => ({ t: "long", q: T("Qu'est-ce qui vous a gêné, ou qu'est-ce qui manque ?", "What got in the way, or what is missing?", "Was hat gestört, oder was fehlt?"), facultatif: true }),
    nps: () => ({ t: "note", q: T("Le recommanderiez-vous à un·e ami·e qui fait de la montagne ?", "Would you recommend it to a friend who goes to the mountains?", "Würden Sie es einer Freundin oder einem Freund aus den Bergen empfehlen?"), bas: T("Pas du tout", "Not at all", "Gar nicht"), haut: T("Sans hésiter", "Without hesitation", "Auf jeden Fall") }),
    email: () => ({ t: "email", q: T("Envie de suivre la suite ?", "Want to follow what comes next?", "Möchten Sie dranbleiben?"), aide: T("Laissez votre e-mail : on vous écrira quand une nouveauté arrive, ou pour vous demander votre avis sur une idée. Jamais de pub, et vous pouvez vous retirer quand vous voulez.", "Leave your e-mail: we'll write when something new arrives, or to ask your opinion on an idea. Never any ads, and you can opt out any time.", "Hinterlassen Sie Ihre E-Mail: Wir schreiben, wenn es etwas Neues gibt, oder um Ihre Meinung zu einer Idee zu hören. Nie Werbung, und Sie können sich jederzeit abmelden."), facultatif: true }),
    contact: () => ({ t: "plusieurs", q: "", o: O(["oui", "J'accepte d'être recontacté·e pour contribuer", "I agree to be contacted to contribute", "Ich bin einverstanden, zum Mitwirken kontaktiert zu werden"]), si: ["email", "*"], facultatif: true })
  };
  const AVANT = ["profil", "hiver", "sorties", "outil", "outil_autre", "autres_outils", "manque"];
  const APRES = ["essaye", "compare", "aide", "gene", "nps", "ete", "email", "contact"];
  const APRES_SANS_AVANT = ["profil", "hiver", "outil", "outil_autre"];

  function champ(id, d) {
    const n = "q-" + id, aide = d.aide ? `<p class="small bq-aide">${esc(d.aide)}</p>` : "";
    const leg = d.q ? `<legend>${esc(d.q)}${d.facultatif ? ` <span class="small">${T("(facultatif)", "(optional)", "(freiwillig)")}</span>` : ""}</legend>` : "";
    let body = "";
    if (d.t === "un" || d.t === "plusieurs") {
      const ty = d.t === "un" ? "radio" : "checkbox";
      body = `<div class="bq-opts">${d.o.map(o => `<label class="bq-opt"><input type="${ty}" name="${n}" value="${esc(o.c)}"> <span>${esc(o.l)}</span></label>`).join("")}</div>`;
    } else if (d.t === "note") {
      body = `<div class="bq-nps" role="radiogroup">${Array.from({ length: 11 }, (_, i) => `<label><input type="radio" name="${n}" value="${i}"><span>${i}</span></label>`).join("")}</div><div class="bq-npsl small"><span>${esc(d.bas)}</span><span>${esc(d.haut)}</span></div>`;
    } else if (d.t === "long") {
      body = `<textarea name="${n}" rows="3"></textarea>`;
    } else {
      body = `<input name="${n}" type="${d.t === "email" ? "email" : "text"}" autocomplete="${d.t === "email" ? "email" : "off"}">`;
    }
    return `<fieldset class="bq" data-q="${id}"${d.si ? ` data-si="${d.si.join("|")}" hidden` : ""}>${leg}${aide}${body}</fieldset>`;
  }
  // Valeur d'une question : libellé français (choix), tableau (plusieurs), nombre (note), texte.
  function valeur(form, id, d) {
    const n = "q-" + id;
    if (d.t === "un") { const x = form.querySelector(`[name="${n}"]:checked`); return x ? d.o.find(o => o.c === x.value).fr : ""; }
    if (d.t === "plusieurs") return [...form.querySelectorAll(`[name="${n}"]:checked`)].map(x => d.o.find(o => o.c === x.value).fr);
    if (d.t === "note") { const x = form.querySelector(`[name="${n}"]:checked`); return x ? +x.value : ""; }
    return (form.querySelector(`[name="${n}"]`).value || "").trim().slice(0, 2000);
  }
  function brut(form, id) { const x = form.querySelector(`[name="q-${id}"]:checked`); return x ? x.value : (form.querySelector(`[name="q-${id}"]`) || {}).value || ""; }

  let CFG = null;
  const cfg = () => CFG || (CFG = fetch("assets/beta-config.json", { cache: "no-store" }).then(r => r.ok ? r.json() : {}).catch(() => ({})));
  const pret = (c, k) => c && /^https:\/\/[\w.-]+$/.test(c.base || "") && /^\w{10,40}$/.test(c.environmentId || "") && /^\w{10,40}$/.test((c[k] || ""));

  function envoyer(k, data) {
    return cfg().then(c => {
      if (!pret(c, k)) throw new Error("sans-config");
      return fetch(`${c.base}/api/v1/client/${encodeURIComponent(c.environmentId)}/responses`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surveyId: c[k], finished: true, data, meta: { source: "labonnetrace", url: location.origin + location.pathname } })
      }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); });
    });
  }
  function courriel(k, data) {
    const txt = Object.entries(data).map(([a, b]) => a + " : " + (Array.isArray(b) ? b.join(", ") : b)).join("\n");
    location.href = "mailto:team@labonnetrace.fr?subject=" + encodeURIComponent("Bêta La Bonne Trace · " + k) + "&body=" + encodeURIComponent(txt);
  }

  // k : "avant" ou "apres" ; fin(el) : ce qu'on affiche une fois envoyé.
  function questionnaire(el, k, fin) {
    const ids = k === "avant" ? AVANT : (store.get("lbt-avant") ? APRES : [...APRES_SANS_AVANT, ...APRES]);
    const D = Object.fromEntries(ids.map(id => [id, Q[id]()]));
    el.innerHTML = `<form class="bqf" novalidate>${ids.map(id => champ(id, D[id])).join("")}
      <p class="small" id="bq-err" role="alert" hidden></p>
      <button class="btn primary bq-go" type="submit">${k === "avant" ? T("Valider et découvrir le site", "Submit and discover the site", "Absenden und die Seite entdecken") : T("Envoyer mon avis", "Send my feedback", "Feedback senden")}</button>
      <p class="small">${T("Réponses anonymes, reçues par Formbricks (hébergé en Allemagne). Votre e-mail n'est demandé qu'à la fin, si vous le souhaitez.", "Anonymous answers, received by Formbricks (hosted in Germany). Your e-mail is only asked at the end, if you wish.", "Anonyme Antworten, empfangen von Formbricks (gehostet in Deutschland). Ihre E-Mail wird nur am Ende erfragt, wenn Sie möchten.")}</p></form>`;
    const f = el.querySelector("form");
    const maj = () => f.querySelectorAll("[data-si]").forEach(fs => { const [q, v] = fs.dataset.si.split("|"); const b = brut(f, q); fs.hidden = v === "*" ? !b : b !== v; });
    f.addEventListener("input", maj); f.addEventListener("change", maj);
    f.addEventListener("submit", e => {
      e.preventDefault();
      const manque = ids.filter(id => !D[id].facultatif && !D[id].si && (D[id].t === "un" || D[id].t === "note") && valeur(f, id, D[id]) === "");
      const err = f.querySelector("#bq-err");
      if (manque.length) { err.hidden = false; err.textContent = T("Il manque une réponse : ", "An answer is missing: ", "Eine Antwort fehlt: ") + D[manque[0]].q; f.querySelector(`[data-q="${manque[0]}"]`).scrollIntoView({ block: "center" }); return; }
      const data = { tid: tid(), groupe: groupe(), par: store.get("lbt-par") || "", langue: LANG, mode: (root.LbtMode && root.LbtMode.get()) || "", page: new URLSearchParams(location.search).get("de") || "" };
      ids.forEach(id => { const fs = f.querySelector(`[data-q="${id}"]`); if (fs.hidden) return; const v = valeur(f, id, D[id]); if (v !== "" && !(Array.isArray(v) && !v.length)) data[id] = v; });
      const b = f.querySelector(".bq-go"); b.disabled = true; b.textContent = T("Envoi…", "Sending…", "Wird gesendet…");
      if (root.Stats && root.Stats.ev) root.Stats.ev("beta/" + k);
      envoyer(k, data).then(() => { if (k === "avant") store.set("lbt-avant", "1"); fin(el, true); })
        .catch(x => { if (k === "avant") store.set("lbt-avant", "1"); if (x && x.message === "sans-config") { courriel(k, data); fin(el, false); } else { b.disabled = false; b.textContent = T("Réessayer", "Try again", "Erneut versuchen"); err.hidden = false; err.textContent = T("L'envoi n'a pas marché. Réessayez, ou écrivez à team@labonnetrace.fr.", "Sending failed. Try again, or write to team@labonnetrace.fr.", "Senden fehlgeschlagen. Erneut versuchen oder an team@labonnetrace.fr schreiben."); } });
    });
  }
  root.Beta = { questionnaire, tid, groupe, partage, Q, AVANT, APRES };
})(window);
