// Mode simple (par défaut) ou avancé, retenu sur l'appareil.
// Tout élément marqué class="adv" n'apparaît qu'en mode avancé (règle injectée plus bas).
// Les pages écoutent l'événement « lbt-mode » pour couper ce qui doit l'être.
(function (root) {
  const KEY = "lbt-mode", doc = root.document, html = doc.documentElement;
  const get = () => { try { return localStorage.getItem(KEY) === "avance" ? "avance" : "simple"; } catch (e) { return "simple"; } };
  const t = (fr, en, de) => root.tx ? root.tx(fr, en, de) : fr;
  let mode = get();
  html.dataset.mode = mode;
  // Styles du sélecteur, injectés ici pour valoir sur toutes les pages (bulletin.html n'a pas site.css).
  const st = doc.createElement("style");
  st.textContent = 'html:not([data-mode=avance]) .adv{display:none!important}' +
    '.modesw{display:flex;flex:none;gap:2px;background:#1d2c38;border-radius:999px;padding:2px}' +
    '.modesw button{min-height:40px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:#c9d5de;font:600 14px/1 Barlow,system-ui,sans-serif;cursor:pointer}' +
    '.modesw button[aria-pressed=true]{background:#eef3f7;color:#0c1620}' +
    '.modesw button[data-mode=avance][aria-pressed=true]{background:#ff9a1f;color:#0c1620}' +
    'header .top .modesw{margin-left:auto}' +
    '@media(max-width:430px){.mbrand .brand small{display:none}.mbrand .about span{display:none}.mbrand .about::after{content:"?";font-size:16px}.mbrand .about{min-width:40px;min-height:40px}.modesw button{padding:0 10px}}';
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
      h1 && h1.nextSibling ? top.insertBefore(make(), h1.nextSibling) : top.appendChild(make());
    });
    doc.querySelectorAll("[data-modesw]").forEach(el => { if (!el.querySelector(".modesw")) el.appendChild(make()); });
    const mb = doc.querySelector(".mbrand");
    if (mb && !mb.querySelector(".modesw")) { const ab = mb.querySelector(".about"); ab ? mb.insertBefore(make(), ab) : mb.appendChild(make()); }
    paint();
  }
  doc.readyState === "loading" ? doc.addEventListener("DOMContentLoaded", mount) : mount();
  root.LbtMode = { get: () => mode, set, advanced: () => mode === "avance" };
})(window);
