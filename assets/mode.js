// Mode simple (par défaut) ou avancé, retenu sur l'appareil.
// Tout élément marqué class="adv" n'apparaît qu'en mode avancé (règle injectée plus bas).
// Les pages écoutent l'événement « lbt-mode » pour couper ce qui doit l'être.
(function (root) {
  const KEY = "lbt-mode", doc = root.document, html = doc.documentElement;
  const get = () => { try { return localStorage.getItem(KEY) === "avance" ? "avance" : "simple"; } catch (e) { return "simple"; } };
  const t = (fr, en, de) => root.tx ? root.tx(fr, en, de) : fr;
  // Avis des testeurs : page avis.html (questionnaire « après », assets/beta.js).
  function avisHref() {
    const page = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
    return "avis.html?de=" + encodeURIComponent(page);
  }
  const SANS_AVIS = /\/(avis|beta)\.html$/.test(location.pathname);
  function avis() {
    if (SANS_AVIS) return doc.createTextNode("");
    const a = doc.createElement("a");
    a.className = "avisbtn"; a.textContent = t("Votre avis", "Feedback", "Feedback");
    a.href = avisHref();
    a.addEventListener("click", () => { if (root.Stats && root.Stats.ev) root.Stats.ev("avis/clic"); });
    return a;
  }
  let mode = get();
  html.dataset.mode = mode;
  // Styles du sélecteur, injectés ici pour valoir sur toutes les pages (bulletin.html n'a pas site.css).
  const st = doc.createElement("style");
  st.textContent = 'html:not([data-mode=avance]) .adv{display:none!important}' +
    '.modesw{display:flex;flex:none;gap:2px;background:#1d2c38;border-radius:999px;padding:2px}' +
    '.modesw button{min-height:40px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:#c9d5de;font:600 14px/1 Barlow,system-ui,sans-serif;cursor:pointer}' +
    '.modesw button[aria-pressed=true]{background:#eef3f7;color:#0c1620}' +
    '.modesw button[data-mode=avance][aria-pressed=true]{background:#ff9a1f;color:#0c1620}' +
    'header .top .avisbtn{margin-left:auto}header .top .modesw{margin-left:auto}header .top .avisbtn+.modesw{margin-left:0}' +
    '.avisbtn{display:inline-flex;align-items:center;min-height:40px;padding:0 12px;border-radius:999px;border:1px solid #ff9a1f;color:#ff9a1f;font:600 14px/1 Barlow,system-ui,sans-serif;text-decoration:none;flex:none}.avisbtn:hover{background:#ff9a1f;color:#0c1620}' +
    '.modebar .avisbtn{color:#b35f00;border-color:#b35f00}' +
    '.avisfab{position:fixed;right:16px;bottom:20px;z-index:3100;display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 16px 0 14px;border-radius:999px;background:#ff9a1f;color:#0c1620;font:700 15px/1 Barlow,system-ui,sans-serif;text-decoration:none;box-shadow:0 4px 14px rgba(12,22,32,.3);transition:opacity .2s,transform .2s}.avisfab:hover,.avisfab:focus-visible{background:#ffb04d}.avisfab[data-cache]{opacity:0;transform:translateY(12px);pointer-events:none}' +
    '@media(max-width:760px){.avisfab{bottom:calc(58px + env(safe-area-inset-bottom,0px) + 14px);padding:0 14px}.avisfab span{display:none}}' +
    '@media(prefers-reduced-motion:reduce){.avisfab{transition:none}}' +
    '.avisbar{padding:22px 20px;border-top:1px solid rgba(127,127,127,.25)}.avisbar p{margin:0 0 10px}.avisbar p:last-child{margin:0;display:flex;flex-wrap:wrap;gap:12px;align-items:center}.avisbar .btn{display:inline-flex;align-items:center;text-decoration:none}' +
    '@media(max-width:430px){header .top .modesw{margin-left:auto}.mbrand .brand small{display:none}.mbrand .about span{display:none}.mbrand .about::after{content:"?";font-size:16px}.mbrand .about{min-width:40px;min-height:40px}.modesw button{padding:0 10px}}';
  (doc.head || html).appendChild(st);
  function paint() {
    doc.querySelectorAll(".modesw button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  }
  function set(m) {
    mode = m === "avance" ? "avance" : "simple";
    html.dataset.mode = mode;
    try { localStorage.setItem(KEY, mode); } catch (e) {}
    paint();
    if (root.Stats && root.Stats.ev) root.Stats.ev("mode/" + mode);
    root.dispatchEvent(new CustomEvent("lbt-mode", { detail: mode }));
  }
  function make() {
    const g = doc.createElement("div");
    g.className = "modesw";
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", t("Affichage", "Display", "Anzeige"));
    [["simple", t("Simple", "Simple", "Einfach")], ["avance", t("Avancé", "Advanced", "Erweitert")]].forEach(([k, l]) => {
      const b = doc.createElement("button");
      b.type = "button"; b.dataset.mode = k; b.textContent = l;
      b.addEventListener("click", () => set(k));
      g.appendChild(b);
    });
    return g;
  }
  function mount() {
    // Bandeau du haut (ordinateur, et téléphone hors carte) puis bandeau de la carte sur téléphone.
    doc.querySelectorAll("header .top").forEach(top => {
      if (top.querySelector(".modesw")) return;
      const h1 = top.querySelector("h1");
      const sw = make();
      h1 && h1.nextSibling ? top.insertBefore(sw, h1.nextSibling) : top.appendChild(sw);
      if (/\/(index\.html)?$/.test(location.pathname)) top.insertBefore(avis(), sw); // sur la carte seulement : ailleurs, le bouton flottant suffit
    });
    doc.querySelectorAll("[data-modesw]").forEach(el => { if (!el.querySelector(".modesw")) { el.appendChild(avis()); el.appendChild(make()); } });
    // Invitation à donner son avis, juste avant le pied de page, adaptée à la page.
    const page = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
    const ft = doc.querySelector("footer");
    if (ft && !SANS_AVIS && !doc.querySelector(".avisbar")) {
      const M = {
        bulletin: t("Ce bulletin était clair ? Quelque chose vous a manqué ?", "Was this bulletin clear? Anything missing?", "War dieser Bericht verständlich? Hat etwas gefehlt?"),
        itineraire: t("Le résultat colle à ce que vous connaissez du terrain ?", "Does the result match what you know of the terrain?", "Passt das Ergebnis zu dem, was Sie vom Gelände kennen?"),
        sorties: t("Ces idées de sorties vous parlent ?", "Do these outing ideas suit you?", "Passen diese Tourenideen zu Ihnen?"),
        apprendre: t("Un module pas clair, un sujet qui manque ?", "A module unclear, a topic missing?", "Ein Modul unklar, ein Thema fehlt?"),
        apropos: t("Une question qui manque, une idée, une suggestion ?", "A missing question, an idea, a suggestion?", "Eine fehlende Frage, eine Idee, ein Vorschlag?")
      };
      const bar = doc.createElement("aside");
      bar.className = "avisbar";
      bar.innerHTML = '<div class="wrap"><p><b>' + (M[page] || t("Une idée, un bug, une suggestion ?", "An idea, a bug, a suggestion?", "Eine Idee, ein Fehler, ein Vorschlag?")) + '</b> ' +
        t("Ce site se construit avec ceux qui l'utilisent.", "This site is built with the people who use it.", "Diese Seite entsteht mit denen, die sie nutzen.") + '</p><p><a class="btn primary" href="avis.html?de=' + encodeURIComponent(page) + '">' + t("Donner mon avis", "Give feedback", "Feedback geben") + '</a> <a href="mailto:team@labonnetrace.fr">' + t("ou écrivez-nous", "or write to us", "oder schreiben Sie uns") + '</a></p></div>';
      ft.parentNode.insertBefore(bar, ft);
    }
    // Bouton flottant « Votre avis » en bas à droite (pas sur la carte, ni sur les pages d'avis).
    // Il s'efface quand l'invitation du bas de page est visible, pour ne pas faire doublon.
    if (!SANS_AVIS && page !== "index" && page !== "" && !doc.querySelector(".avisfab")) {
      const f = doc.createElement("a");
      f.className = "avisfab"; f.href = "avis.html?de=" + encodeURIComponent(page);
      f.setAttribute("aria-label", t("Donner mon avis ou une suggestion", "Give feedback or a suggestion", "Feedback oder Vorschlag geben"));
      f.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 9h8M8 12h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + t("Une suggestion ?", "A suggestion?", "Ein Vorschlag?") + '</span>';
      f.addEventListener("click", () => { if (root.Stats && root.Stats.ev) root.Stats.ev("avis/flottant"); });
      doc.body.appendChild(f);
      const bas = doc.querySelector(".avisbar") || doc.querySelector("footer");
      if (bas && "IntersectionObserver" in root) new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? f.setAttribute("data-cache", "") : f.removeAttribute("data-cache"))).observe(bas);
    }
    // Liens « Qui sommes-nous » et questions fréquentes en pied de page.
    doc.querySelectorAll("footer .wrap").forEach(w => {
      if (w.querySelector(".lbt-liens")) return;
      const p = doc.createElement("p"); p.className = "small lbt-liens";
      p.innerHTML = '<a href="apropos.html">' + t("Qui sommes-nous", "About us", "Über uns") + '</a> · <a href="apropos.html#faq">' + t("Questions fréquentes", "FAQ", "Häufige Fragen") + '</a>';
      w.appendChild(p);
    });
    const mb = doc.querySelector(".mbrand");
    if (mb && !mb.querySelector(".modesw")) { const ab = mb.querySelector(".about"); ab ? mb.insertBefore(make(), ab) : mb.appendChild(make()); }
    paint();
  }
  doc.readyState === "loading" ? doc.addEventListener("DOMContentLoaded", mount) : mount();
  root.LbtMode = { get: () => mode, set, advanced: () => mode === "avance" };
})(window);
