// Contenu de l'onglet Apprendre : modules de théorie, avec un quiz facultatif à la fin de chacun.
// Textes rédigés pour La Bonne Trace, d'après les références publiques (Météo-France, ANENA, EAWS, SLF).
(function (root) {
  const LVL = {
    1: "Déclenchement surtout possible par une forte surcharge (groupe serré, chute), sur de très rares pentes raides.",
    2: "Déclenchement surtout possible par une forte surcharge, principalement sur les pentes décrites par le bulletin.",
    3: "Déclenchement possible par une faible surcharge, un seul skieur, sur de nombreuses pentes décrites par le bulletin.",
    4: "Déclenchement probable par une faible surcharge sur de nombreuses pentes raides. Départs spontanés fréquents.",
    5: "Nombreux départs spontanés de grandes avalanches, y compris en terrain modérément raide."
  };

  const SVG_PLAQUE = `<svg viewBox="0 0 360 232" role="img" aria-label="Coupe d'une pente : une plaque repose sur une couche fragile, un skieur la fait céder">
<polygon points="20,82 340,222 340,232 20,232" fill="#8a7560"/>
<polygon points="20,64 340,204 340,222 20,82" fill="var(--line)"/>
<polygon points="20,58 340,198 340,204 20,64" fill="#ff9a1f"/>
<polygon points="20,40 340,180 340,198 20,58" fill="#9cc3e6"/>
<path d="M120 84 l5 6 l-6 6 l5 6" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/>
<path d="M150 98 l14 6 M230 133 l14 6" stroke="var(--ink)" stroke-width="2" marker-end="url(#fl)"/>
<defs><marker id="fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>
<g stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round" fill="none"><circle cx="196" cy="92" r="5" fill="var(--ink)"/><path d="M196 97 l2 12 M198 109 l-8 6 M198 109 l8 4 M186 118 l26 8"/></g>
</svg>`;

  const SVG_PENTE = `<svg viewBox="0 0 360 200" role="img" aria-label="Inclinaisons : les plaques partent surtout entre 30 et 45 degrés">
<path d="M20 190 L227.8 70 L189.7 20.3 Z" fill="#ff9a1f" opacity=".35"/>
<line x1="10" y1="190" x2="350" y2="190" stroke="var(--ink)" stroke-width="2"/>
<g stroke="var(--ink)" stroke-width="2"><line x1="20" y1="190" x2="237.5" y2="88.6" stroke-dasharray="4 4" opacity=".6"/><line x1="20" y1="190" x2="227.8" y2="70"/><line x1="20" y1="190" x2="216.6" y2="52.3"/><line x1="20" y1="190" x2="189.7" y2="20.3"/></g>
<g font-size="14" font-weight="600" fill="var(--ink)"><text x="244" y="92">25°</text><text x="234" y="72">30°</text><text x="223" y="52">35°</text><text x="196" y="20">45°</text></g>
<text x="120" y="150" font-size="14" fill="var(--soft)">zone où partent</text><text x="120" y="167" font-size="14" fill="var(--soft)">la plupart des plaques</text>
</svg>`;

  const PB = [
    { t: "Neige fraîche", c: "#9cc3e6", ou: "Toutes orientations, surtout là où il a le plus neigé.", quand: "Pendant la chute et dans les un à trois jours qui suivent, plus longtemps par grand froid.", signes: "Grosse épaisseur de neige nouvelle tombée vite, surtout avec du vent ou sur une neige ancienne lisse.", faire: "Laisser à la neige le temps de se stabiliser et rester sur des pentes modérées." },
    { t: "Plaques à vent", c: "#ffe23a", ou: "Sous le vent des crêtes et des cols, dans les combes, les couloirs et après les ruptures de pente.", quand: "Pendant et après un épisode de vent, parfois plusieurs jours.", signes: "Corniches, rides et dunes, neige mate qui sonne creux ou fait « carton », fissures sous les skis.", faire: "Repérer d'où venait le vent, contourner les zones chargées, préférer les croupes balayées." },
    { t: "Couche fragile persistante", c: "#ff9a1f", ou: "Souvent à l'ombre (ubacs) et là où le manteau est mince : près des rochers, en début de saison.", quand: "Peut durer des semaines, même par beau temps.", signes: "Bruits sourds, fissures… mais souvent aucun signe. Déclenchement possible à distance, plaques larges.", faire: "Le plus traître des cinq : garder de la marge, rester en terrain modéré, espacer le groupe." },
    { t: "Neige humide", c: "#ff3b2f", ou: "D'abord les pentes au soleil, puis toutes orientations avec la chaleur ou la pluie.", quand: "Dans la journée, quand la neige ramollit ; après une nuit sans regel ; sous la pluie.", signes: "On s'enfonce profondément, des boules de neige roulent, des coulées partent déjà.", faire: "Partir tôt et redescendre avant que la neige ne ramollisse. Un bon regel nocturne est bon signe." },
    { t: "Glissement", c: "#8a7560", ou: "Pentes raides sur sol lisse : herbe couchée, dalles rocheuses.", quand: "À toute heure, surtout en début de saison et au printemps.", signes: "Fissures de glissement qui s'ouvrent dans le manteau (« gueules de baleine »).", faire: "Ne pas stationner sous ces fissures ni dans leur trajectoire : leur départ est imprévisible." }
  ];

  function bulletinOf(D, id) {
    const l = (D.bulletins || []).filter(b => b.massif === id).sort((a, b) => a.date < b.date ? -1 : 1);
    const t = new Date(), iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    return l.find(b => b.date === iso(t)) || l[l.length - 1] || null;
  }

  // Chiffres publiés (ANENA, SLF, JAMA Network Open) : sources citées dans les modules.
  const SRC = {
    anena: "https://anena.org/wp-content/uploads/2023/12/50-ans-daccidents-davalanche-en-France.pdf",
    slfRisk: "https://www.slf.ch/en/news/avalanche-risk-recalculated/",
    techel: "https://www.slf.ch/fileadmin/user_upload/SLF/Lawinen/Unfaelle_Schadenlawinen/Unfallberichte_Publikationen/Englisch/Techel_Zweifel_Unfaelle_ISSW_2013_Poster.pdf",
    raquette: "https://arc.lib.montana.edu/snow-science/item.php?id=2277",
    regions: "https://www.slf.ch/fileadmin/user_upload/SLF/Lawinen/Unfaelle_Schadenlawinen/Unfallberichte_Publikationen/Englisch/2015_regional_patterns.pdf",
    survie: "https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2824053",
    envidat: "https://www.envidat.ch/metadata/avalanche-accidents-in-switzerland-since-1970-71"
  };
  const a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;

  const MODULES = [
    {
      id: "declenchement", titre: "Comment part une avalanche", duree: 6,
      essentiel: [
        "La grande majorité des accidents de skieurs sont dus à des avalanches de plaque, souvent déclenchées par la victime ou son groupe.",
        "Il faut quatre ingrédients : une plaque, une couche fragile dessous, une pente assez raide (à partir d'environ 30°) et une surcharge.",
        "Enlever un seul ingrédient suffit. Celui que vous maîtrisez le mieux, c'est la raideur de la pente."
      ],
      theorie: [
        { h: "La plaque", p: "Une plaque est une couche de neige dont les grains sont liés entre eux : elle se comporte comme un bloc. Seule, elle tient. Le problème vient de ce qu'il y a dessous.", svg: SVG_PLAQUE, legende: [["#9cc3e6", "Plaque : neige liée, qui part d'un bloc"], ["#ff9a1f", "Couche fragile : elle cède sous la surcharge"], ["var(--line)", "Neige ancienne"], ["#8a7560", "Sol"]] },
        { h: "La couche fragile", p: "Sous la plaque, une couche peu cohésive (givre enfoui, cristaux anguleux, neige fraîche mal liée) peut casser. La fracture se propage alors, parfois sur des dizaines de mètres, et toute la plaque part d'un coup, avec une cassure nette en haut." },
        { h: "La pente", p: "Une plaque ne glisse que si la pente est assez raide : en dessous d'environ 30°, les avalanches de plaque sont rares. Mais on peut déclencher une pente raide sans y être, depuis un replat ou le bas de la pente, si la couche fragile est continue : c'est le déclenchement à distance." },
        { h: "Le déclencheur", p: "Un skieur seul est une faible surcharge. Un groupe serré, une chute ou un saut sont de fortes surcharges. Les chutes de neige, le vent, la pluie ou une corniche qui tombe peuvent aussi faire partir une pente toute seule : on parle de départ spontané." },
        { h: "Les autres types", p: "Les avalanches de neige sans cohésion partent d'un point et s'élargissent en forme de poire, surtout en neige fraîche ou humide sur des pentes très raides. Les avalanches de glissement emportent tout le manteau sur un sol lisse." }
      ],
      terrain: [
        "Un bruit sourd (« woumpf ») quand le manteau s'affaisse sous vous : une couche fragile vient de casser. C'est le signal d'alarme le plus net.",
        "Des fissures qui partent de vos skis.",
        "Des avalanches récentes sur des pentes semblables à la vôtre.",
        "De fortes chutes de neige, du vent ou un redoux marqué ces derniers jours."
      ],
      jour: (D, b, m) => `<p>Dans le massif <b>${m.nom}</b>, le bulletin annonce un risque <b>${b.risque}</b>${b.alt_limite ? " au-dessus de " + b.alt_limite + " m" : ""}. À ce niveau : ${LVL[b.risque].charAt(0).toLowerCase() + LVL[b.risque].slice(1)}</p>${b.titre ? `<p>Le titre du bulletin résume la situation : <i>« ${b.titre} »</i>.</p>` : ""}`,
      memo: ["Plaque + couche fragile + pente de 30° ou plus + surcharge.", "Un « woumpf » ou une fissure : on change de plan.", "On peut déclencher une pente au-dessus de soi, à distance."],
      quiz: [
        { q: "Quel type d'avalanche cause la grande majorité des accidents de skieurs ?", c: ["L'avalanche de plaque", "L'avalanche de neige sans cohésion", "L'avalanche de glissement", "L'avalanche en aérosol"], ok: 0, why: "La plaque part d'un bloc quand la couche fragile cède, souvent sous le poids de la victime ou de son groupe." },
        { q: "En dessous de quelle inclinaison les avalanches de plaque deviennent-elles rares ?", c: ["Environ 20°", "Environ 30°", "Environ 40°", "Environ 45°"], ok: 1, why: "Sous 30° environ, la plaque glisse rarement. Attention quand même à la pente raide qui domine un replat." },
        { q: "En montant, vous entendez un « woumpf » et le manteau s'affaisse. Qu'est-ce que ça veut dire ?", c: ["La neige se tasse, c'est bon signe", "Une couche fragile vient de céder : le manteau est instable", "Il va geler cette nuit", "Rien de particulier"], ok: 1, why: "C'est la couche fragile qui casse. Sur une pente plus raide, la même rupture ferait partir une plaque : on change de plan." },
        { q: "Peut-on déclencher une pente raide sans être dessus ?", c: ["Non, jamais", "Oui, à distance, depuis un replat ou le bas de la pente", "Seulement en descente", "Seulement par risque 5"], ok: 1, why: "Si la couche fragile est continue, la fracture peut se propager jusqu'à la pente raide qui vous domine." }
      ]
    },
    {
      id: "problemes", titre: "Les cinq problèmes d'avalanche", duree: 7,
      essentiel: [
        "Les bulletins européens décrivent cinq situations typiques, appelées problèmes d'avalanche.",
        "Chacune a ses lieux, ses moments et ses signes : savoir laquelle est en jeu dit où et quand être prudent.",
        "Le bulletin du jour cite les problèmes en cours ; La Bonne Trace les repère dans son texte."
      ],
      theorie: [{ h: "Les cinq problèmes", html: PB.map(p => `<article class="pb" style="border-color:${p.c}"><h4>${p.t}</h4><dl><dt>Où</dt><dd>${p.ou}</dd><dt>Quand</dt><dd>${p.quand}</dd><dt>Signes</dt><dd>${p.signes}</dd><dt>Réflexe</dt><dd>${p.faire}</dd></dl></article>`).join("") }],
      terrain: [
        "Regardez la neige autour de vous : corniches, rides, traces de vent, coulées récentes, neige qui colle ou qui s'enfonce.",
        "Demandez-vous d'où venait le vent ces derniers jours : les pentes sous le vent sont les plus chargées.",
        "Par temps doux, surveillez l'heure : la neige humide devient instable au fil de la journée."
      ],
      jour: (D, b, m) => { const t = [...new Set((b.problemes || []).map(p => p.type))]; return `<p>Pour <b>${m.nom}</b>, le bulletin met en avant : ${t.length ? t.map(x => `<b>${x.toLowerCase()}</b>`).join(", ") : "aucun problème particulier repéré"}.</p>${(b.problemes || []).slice(0, 2).map(p => `<blockquote>${p.detail}</blockquote>`).join("")}`; },
      memo: ["Neige fraîche : laisser la neige se stabiliser, pentes modérées.", "Plaques à vent : d'où venait le vent ? Contourner les zones chargées.", "Couche fragile persistante : de la marge, terrain modéré, espacement.", "Neige humide : partir tôt, rentrer avant le ramollissement.", "Glissement : jamais sous les fissures."],
      quiz: [
        { q: "Où se forment surtout les plaques à vent ?", c: ["Sous le vent des crêtes, dans les combes et les couloirs", "Du côté exposé au vent", "En forêt dense", "En fond de vallée"], ok: 0, why: "Le vent arrache la neige d'un côté et la dépose de l'autre, à l'abri : crêtes, cols, combes, ruptures de pente." },
        { q: "Quel problème est le plus difficile à repérer et peut durer des semaines ?", c: ["La neige fraîche", "La couche fragile persistante", "La neige humide", "Le glissement"], ok: 1, why: "La couche fragile reste enfouie et donne souvent peu de signes. Elle peut céder à distance et faire partir de larges plaques." },
        { q: "Au printemps, par neige humide, quelle stratégie est la bonne ?", c: ["Partir en fin de matinée pour profiter du soleil", "Partir tôt et redescendre avant que la neige ne ramollisse", "Attendre l'après-midi pour skier en pente nord", "La neige humide n'est jamais dangereuse"], ok: 1, why: "La neige regelée la nuit tient bien le matin et se déstabilise en chauffant : l'horaire est la meilleure protection." },
        { q: "Vous voyez des fissures de glissement (« gueules de baleine ») au-dessus de l'itinéraire. Que faire ?", c: ["Passer vite dessous", "Ne pas stationner dessous ni dans leur trajectoire", "Les traverser pour les purger", "Attendre qu'elles se referment"], ok: 1, why: "Le départ d'un glissement est imprévisible et souvent indépendant des skieurs : on évite d'être dessous." }
      ]
    },
    {
      id: "bera", titre: "Lire le bulletin (BERA)", duree: 7,
      essentiel: [
        "Le BERA est publié par Météo-France vers 16h pour le lendemain, massif par massif. Il vaut hors des pistes balisées et ouvertes.",
        "L'échelle va de 1 à 5, et le danger grimpe fortement d'un niveau à l'autre.",
        "Le chiffre ne suffit pas : lisez où (orientations, altitudes) et pourquoi (problèmes d'avalanche)."
      ],
      theorie: [
        { h: "L'échelle de risque", html: [1, 2, 3, 4, 5].map(n => `<div class="lv"><b style="background:var(--r${n})">${n}</b><div><strong>${["", "Faible", "Limité", "Marqué", "Fort", "Très fort"][n]}</strong><p>${LVL[n]}</p></div></div>`).join("") + `<p class="small">Faible surcharge : un skieur seul. Forte surcharge : un groupe sans espacement, une chute.</p>` },
        { h: "Le piège des niveaux 2 et 3", p: "La majorité des accidents mortels ont lieu par risque 2 (limité) et 3 (marqué). Ce sont les jours où beaucoup de monde sort et où le danger paraît modéré. Le 3 est souvent sous-estimé : un seul skieur peut déclencher, sur de nombreuses pentes." },
        { h: "Ce que disent les chiffres", html: `<div class="fig"><p class="fig-t">2, ce n'est pas rien.</p><ul>
<li>D'un niveau à l'autre, le risque d'accident grimpe presque de façon exponentielle (${a(SRC.slfRisk, "SLF, 784 accidents en Suisse, 2005-2019")}).</li>
<li>En randonnée, on compte autant d'accidents par risque 2 que par risque 3 ; en hors-piste, quatre fois plus au 3 qu'au 2 (${a(SRC.techel, "SLF, 1992-2012")}).</li>
<li>En France, près de la moitié des accidents mortels ont lieu par risque 3 « marqué » (${a(SRC.anena, "ANENA, 50 ans d'accidents")}).</li>
<li>À raquettes, le risque de mourir par jour de sortie est environ six fois plus faible qu'à ski : plus faible, pas nul (${a(SRC.raquette, "SLF, 2016")}).</li></ul></div>` },
        { h: "Où : la rose et l'altitude", p: "La rose des pentes colore les orientations les plus exposées. Ailleurs, le risque est plus faible, mais pas nul. Le bulletin peut aussi séparer deux niveaux selon l'altitude, par exemple 3 au-dessus de 2200 m et 2 en dessous." },
        { h: "Pourquoi : le texte", p: "Le texte explique les déclenchements provoqués (par les skieurs) et les départs spontanés, puis la qualité de la neige, l'enneigement, la météo et la tendance pour le surlendemain. C'est là qu'on trouve les problèmes d'avalanche et les endroits précis à éviter." },
        { h: "Ses limites", p: "Le bulletin décrit un massif entier, pas votre pente. Les conditions locales peuvent être meilleures ou pires : il se complète par vos observations sur place." }
      ],
      terrain: [
        "Lisez le bulletin la veille au soir, et relisez-le le matin : il peut être corrigé.",
        "Comparez avec ce que vous voyez : chutes de neige, vent, avalanches récentes. Si le terrain est pire que prévu, c'est le terrain qui compte.",
        "Près d'une frontière, jetez un œil au bulletin voisin."
      ],
      jour: (D, b, m) => `<p><b>${m.nom}</b> : risque <b>${b.risque}</b>${b.alt_limite ? " au-dessus de " + b.alt_limite + " m (" + (b.risque_bas || 1) + " en dessous)" : ""}. Orientations les plus exposées : <b>${(b.orientations || []).length ? b.orientations.map(o => ({ N: "N", NE: "NE", E: "E", SE: "SE", S: "S", SW: "SO", W: "O", NW: "NO" })[o]).join(", ") : "pas de secteur particulier"}</b>.</p>
<div class="exo"><p><b>Exercice.</b> Votre itinéraire passe par une pente raide. Choisissez son orientation et son altitude :</p>
<div class="exo-f"><select id="exo-o" aria-label="Orientation">${["N", "NE", "E", "SE", "S", "SW", "W", "NW"].map(o => `<option value="${o}">${({ SW: "SO", W: "O", NW: "NO" })[o] || o}</option>`).join("")}</select><select id="exo-a" aria-label="Altitude">${[1500, 1800, 2000, 2200, 2500, 2800, 3200].map(a => `<option>${a}</option>`).join("")}</select><button type="button" class="btn" id="exo-go">Voir</button></div><p id="exo-r" aria-live="polite"></p></div>`,
      exo: (b) => { const o = document.getElementById("exo-o").value, a = +document.getElementById("exo-a").value; const inO = (b.orientations || []).includes(o), hi = !b.alt_limite || a >= b.alt_limite, lv = hi ? b.risque : (b.risque_bas || 1); return inO ? `Cette pente est dans un secteur signalé par le bulletin, avec un risque ${lv}${b.alt_limite ? (hi ? " (au-dessus de " + b.alt_limite + " m)" : " (sous " + b.alt_limite + " m)") : ""}. C'est là que la vigilance compte le plus : vérifiez sa raideur et les problèmes décrits.` : `Cette orientation n'est pas colorée sur la rose : le risque y est plus faible, mais pas nul (niveau ${lv} sur le massif). Une pente raide reste à évaluer sur place.`; },
      memo: ["Quel niveau ? Quels secteurs et quelles altitudes ? Quels problèmes ?", "Risque 3 : un seul skieur peut déclencher.", "Bulletin la veille, relecture le matin, observation sur place."],
      quiz: [
        { q: "À quelle heure le BERA du lendemain est-il en général publié ?", c: ["Vers 8h", "Vers 12h", "Vers 16h", "Vers 22h"], ok: 2, why: "Météo-France le diffuse en fin d'après-midi, vers 16h, pour le lendemain. Il peut être corrigé le matin." },
        { q: "Que signifie un risque 3 « Marqué » ?", c: ["Un danger moyen, sans conséquence pour un skieur seul", "Un seul skieur peut déclencher, sur de nombreuses pentes décrites", "Les pistes sont fermées", "Seuls des départs spontanés sont possibles"], ok: 1, why: "Au niveau 3, une faible surcharge suffit sur de nombreuses pentes : c'est un niveau souvent sous-estimé." },
        { q: "Les secteurs laissés en blanc sur la rose des pentes sont…", c: ["Sans aucun danger", "Moins exposés, mais pas sans danger", "Interdits", "Non étudiés par le prévisionniste"], ok: 1, why: "La rose montre où le danger est le plus marqué. Ailleurs, le risque est plus faible, pas nul." },
        { q: "Par quels niveaux de risque ont lieu la majorité des accidents mortels ?", c: ["1", "2 et 3", "4", "5"], ok: 1, why: "Par risque 4 ou 5, peu de gens sortent. Par 2 et 3, beaucoup sortent et le danger paraît modéré." }
      ]
    },
    {
      id: "accidents", titre: "Qui se fait prendre, quand, où", duree: 5,
      essentiel: [
        "En France, les avalanches tuent en moyenne une trentaine de personnes par an (50 ans de données ANENA) ; en Suisse, une vingtaine.",
        "Presque toutes pendant les loisirs : randonnée (à ski et à raquettes) et hors-piste totalisent plus de 8 accidents mortels sur 10.",
        "Le cas typique : un jour de risque 2 ou 3, une pente raide à l'ombre, en plein hiver, une plaque déclenchée par la victime ou son groupe."
      ],
      theorie: [
        { h: "Qui", p: `En France, randonnée et hors-piste représentent 83,5 % des accidents mortels sur cinquante ans ; sur 2011-2021, la randonnée en compte 53 % et le hors-piste 32 %. Les accidents de travail ou sur les routes, eux, sont devenus rares (${a(SRC.anena, "ANENA")}). En Suisse, un raquettiste court environ six fois moins de risque de mourir par jour de sortie qu'un skieur de randonnée, mais ce risque n'est pas nul (${a(SRC.raquette, "SLF")}).` },
        { h: "Quand : le niveau de risque", p: `En France, 48 % des accidents mortels ont lieu par risque 3 « marqué » (${a(SRC.anena, "ANENA")}). En Suisse, les accidents de randonnée se répartissent à parts égales entre les niveaux 2 et 3, alors que le hors-piste en compte quatre fois plus au 3 qu'au 2 (${a(SRC.techel, "SLF")}). Les jours de risque 4 ou 5, peu de gens sortent ; les jours de 2 et de 3, beaucoup sortent et le danger paraît modéré.` },
        { h: "Quand : la saison", p: `La majorité des accidents mortels a lieu en décembre, janvier et février. En randonnée, deux sur trois tombent désormais en plein hiver, contre moins de la moitié dans les années 1980 (${a(SRC.anena, "ANENA")}).` },
        { h: "Où", p: `69 % des avalanches mortelles en France partent de pentes à l'ombre, orientées du nord-ouest à l'est : là où les couches fragiles durent. Une plaque mortelle typique mesure environ 95 m de large, 260 m de dénivelée et 380 m de long (${a(SRC.anena, "ANENA, 2001-2021")}). En Suisse, les accidents de randonnée sont deux fois plus fréquents en Valais et aux Grisons qu'au nord des Alpes, à fréquentation égale, à cause d'un manteau neigeux plus souvent fragile (${a(SRC.regions, "SLF")}).` },
        { h: "Enseveli : chaque minute compte", p: `En Suisse, entre 1981 et 2020, 91 % des personnes complètement ensevelies sont encore en vie après 10 minutes, 76 % après 15 minutes, 31 % seulement après 30 minutes (${a(SRC.survie, "Rauch et al., JAMA Network Open, 2024")}). Les secours arrivent rarement en moins de 15 minutes : ce sont les compagnons, équipés et entraînés, qui sauvent.` },
        { h: "D'où viennent ces chiffres", html: `<p class="small">Bilans de l'ANENA (accidents mortels en France, 1971-2021), statistiques de l'institut suisse SLF, dont le ${a(SRC.envidat, "jeu de données ouvert des accidents depuis 1970")}, et une étude suisse sur la survie des ensevelis. Les chiffres décrivent des tendances, pas votre sortie : ils aident à savoir où mettre sa vigilance.</p>` }
      ],
      terrain: [
        "Par risque 2 ou 3, ne baissez pas la garde : ce sont les jours de la plupart des accidents.",
        "En plein hiver, les pentes raides à l'ombre méritent le plus de marge.",
        "DVA, pelle, sonde pour chacun, et un entraînement à la recherche : en cas d'ensevelissement, les 15 premières minutes se jouent entre vous."
      ],
      jour: (D, b, m) => { const R = { 1: "Les accidents sont rares par risque 1, mais faible ne veut pas dire nul : restez attentif aux pentes très raides.", 2: "En Suisse, la randonnée compte autant d'accidents par risque 2 que par risque 3 : 2, ce n'est pas rien.", 3: "C'est le niveau de près de la moitié des accidents mortels en France : un seul skieur peut déclencher.", 4: "Peu de gens sortent par risque 4, et ceux qui sortent prennent de gros risques : terrain peu raide, loin de toute pente qui domine.", 5: "Risque très fort : des avalanches partent seules, y compris en terrain modéré. Restez à l'écart." }; const ombre = (b.orientations || []).some(o => ["NW", "N", "NE", "E"].includes(o)); return `<p>Dans <b>${m.nom}</b>, le bulletin annonce un risque <b>${b.risque}</b>${b.alt_limite ? " au-dessus de " + b.alt_limite + " m" : ""}. ${R[b.risque] || ""}</p>${ombre ? "<p>Les orientations les plus exposées comprennent des pentes à l'ombre : celles d'où partent la plupart des avalanches mortelles.</p>" : ""}`; },
      memo: ["France : une trentaine de morts par an, presque tous en randonnée et hors-piste.", "Risque 3 : près de la moitié des accidents mortels ; risque 2 : pas anodin.", "Pentes raides à l'ombre en plein hiver : le plus de marge.", "Enseveli : 76 % de survie à 15 min, 31 % à 30 min. Les compagnons sauvent."],
      quiz: [
        { q: "En France, combien de personnes meurent en moyenne chaque année dans une avalanche ?", c: ["Environ 5", "Environ 30", "Environ 150", "Environ 500"], ok: 1, why: "Sur cinquante ans de données de l'ANENA, la moyenne est d'environ 30 morts par an, presque tous pendant les loisirs." },
        { q: "Par quel niveau de risque a lieu près de la moitié des accidents mortels en France ?", c: ["1 · Faible", "2 · Limité", "3 · Marqué", "5 · Très fort"], ok: 2, why: "48 % des accidents mortels ont lieu par risque 3 : un seul skieur peut déclencher, et beaucoup de monde sort." },
        { q: "D'après les données suisses, quelle part des personnes complètement ensevelies est encore en vie après 30 minutes ?", c: ["Environ 90 %", "Environ 75 %", "Environ 30 %", "Presque toutes"], ok: 2, why: "91 % à 10 minutes, 76 % à 15 minutes, 31 % à 30 minutes : la recherche par les compagnons, tout de suite, est décisive." }
      ]
    },
    {
      id: "terrain", titre: "Lire le terrain", duree: 6,
      essentiel: [
        "La pente est le facteur que vous maîtrisez le mieux : la plupart des plaques partent entre 30 et 45°.",
        "Ce qui compte, c'est aussi la pente au-dessus de vous et ce qu'il y a en dessous.",
        "La carte des pentes et l'outil Vérifier aident à repérer les passages raides avant de partir."
      ],
      theorie: [
        { h: "L'inclinaison", p: "Sous 30° environ, les plaques partent rarement. Entre 30 et 35°, c'est possible ; au-delà de 35°, nettement plus. On mesure la raideur sur une carte des pentes (comme celle de l'IGN, affichée sur la carte du site) ou sur place avec un inclinomètre. Ce qui compte, c'est la partie la plus raide de la pente, pas sa moyenne.", svg: SVG_PENTE },
        { h: "L'orientation", p: "Les pentes à l'ombre (ubacs) restent froides : les couches fragiles y persistent longtemps. Les pentes au soleil (adrets) s'humidifient plus tôt dans la journée et dans la saison. Les pentes sous le vent accumulent des plaques." },
        { h: "Les formes", p: "Combes et couloirs accumulent la neige et canalisent l'avalanche. Les bombements (ruptures de pente convexes) mettent la plaque en tension. Crêtes et cols sont chargés par le vent. Là où le manteau est mince, près des rochers, la couche fragile se déclenche plus facilement." },
        { h: "Au-dessus et en dessous", p: "Un replat au pied d'une grande pente raide n'est pas un abri : il est dans la trajectoire. En dessous, les pièges (falaise, ravin, creux, lac) rendent une petite avalanche grave : on peut y être enseveli profondément. Une forêt clairsemée ne protège pas." }
      ],
      terrain: [
        "Choisissez les croupes larges et les zones peu raides plutôt que les combes chargées.",
        "Repérez les zones refuges (rochers, crêtes, replats hors trajectoire) pour vous regrouper.",
        "Dans un passage raide, un par un, en gardant les autres hors de la pente."
      ],
      jour: (D, b, m) => `<p>Dans <b>${m.nom}</b>, les pentes raides orientées <b>${(b.orientations || []).length ? b.orientations.map(o => ({ SW: "SO", W: "O", NW: "NO" })[o] || o).join(", ") : "dans toutes les directions"}</b>${b.alt_limite ? " au-dessus de " + b.alt_limite + " m" : ""} demandent le plus de vigilance aujourd'hui.</p><p><a class="btn" href="index.html#${m.id}">Voir les pentes sur la carte</a> <a class="btn" href="itineraire.html">Vérifier un itinéraire</a></p><p class="small">Sur la carte, activez « Pentes &gt; 30° » et zoomez.</p>`,
      memo: ["Plaques : surtout entre 30 et 45°, la partie la plus raide compte.", "Regarder au-dessus (pente qui domine) et en dessous (pièges).", "Croupes larges plutôt que combes chargées ; un par un dans les passages raides."],
      quiz: [
        { q: "Entre quelles inclinaisons partent la plupart des avalanches de plaque ?", c: ["10 à 20°", "20 à 30°", "30 à 45°", "Au-delà de 60°"], ok: 2, why: "Sous 30°, la plaque glisse rarement ; au-delà de 45-50°, la neige se purge souvent d'elle-même." },
        { q: "Vous faites une pause sur un replat au pied d'une grande pente raide et chargée. Êtes-vous à l'abri ?", c: ["Oui, le replat est plat", "Non : vous êtes dans la trajectoire et pouvez déclencher à distance", "Oui, si vous restez groupés", "Oui, si la pente est au nord"], ok: 1, why: "La pente au-dessus compte autant que celle sous vos skis. Faites la pause hors de toute trajectoire." },
        { q: "Pourquoi les bombements (ruptures de pente convexes) sont-ils délicats ?", c: ["La neige y est toujours plus froide", "La plaque y est mise en tension", "On y voit moins bien le soleil", "Ils sont toujours peu raides"], ok: 1, why: "Sur un bombement, la plaque est étirée : c'est souvent là que la fracture démarre." },
        { q: "Quel est le danger d'un piège topographique (ravin, creux) sous la pente ?", c: ["Aucun si la pente est courte", "Une petite avalanche peut y ensevelir profondément", "Il protège en arrêtant l'avalanche", "Il ne concerne que l'été"], ok: 1, why: "La neige s'y accumule sur plusieurs mètres : même une petite coulée devient grave." }
      ]
    },
    {
      id: "preparer", titre: "Préparer sa sortie", duree: 7,
      essentiel: [
        "On décide en trois temps : à la maison, au départ et en route, puis devant chaque pente.",
        "À chaque étape, on croise trois choses : les conditions, le terrain et le groupe. C'est la méthode 3×3 du guide suisse Werner Munter.",
        "Un plan B et une heure de demi-tour décidés à l'avance rendent le renoncement facile."
      ],
      theorie: [
        { h: "La méthode 3×3", html: `<div class="grid33" role="table" aria-label="Méthode 3x3"><div role="row"><span role="columnheader"></span><span role="columnheader">Conditions</span><span role="columnheader">Terrain</span><span role="columnheader">Groupe</span></div>
<div role="row"><span role="rowheader">À la maison</span><span>Bulletin, météo, neige récente, vent</span><span>Itinéraire, pentes de plus de 30°, orientations, plan B</span><span>Niveau, forme, envie, matériel</span></div>
<div role="row"><span role="rowheader">Au départ et en route</span><span>Ce que je vois correspond-il au bulletin ? Signes d'alarme ?</span><span>Traces, zones chargées, visibilité</span><span>Horaire, fatigue, test des DVA</span></div>
<div role="row"><span role="rowheader">Devant la pente</span><span>Neige de cette pente précise</span><span>Raideur, forme, ce qu'il y a au-dessus et en dessous</span><span>Espacement, un par un, zone refuge</span></div></div>` },
        { h: "Le plan B et les points de décision", p: "À la maison, on fixe une heure de demi-tour et des points où l'on se repose la question, avec une variante moins raide. Décidé à froid, le renoncement coûte beaucoup moins sur le terrain. Prévenez quelqu'un de votre itinéraire." },
        { h: "Les méthodes de réduction", p: "Des méthodes simples aident à trancher en croisant le niveau de risque, la raideur et l'orientation (méthodes de réduction de Munter, par exemple). Elles s'apprennent et se pratiquent en stage, avec un formateur." },
        { h: "Avec La Bonne Trace", p: "La veille : le <a href=\"bulletin.html\">Bulletin</a> de votre massif, puis <a href=\"itineraire.html\">Vérifier</a> votre itinéraire pente par pente, ou <a href=\"sorties.html\">Trouver</a> une alternative compatible. Le matin : un coup d'œil à la mise à jour du bulletin." }
      ],
      terrain: [
        "Test des DVA de tout le groupe au départ, à chaque sortie.",
        "Chacun porte DVA, pelle et sonde, et sait s'en servir.",
        "Aux points de décision, chacun peut dire « je ne le sens pas » : un seul doute suffit pour choisir le plan B."
      ],
      jour: (D, b, m) => `<p>Pour une sortie dans <b>${m.nom}</b> :</p><ul class="chk">${["Risque " + b.risque + (b.alt_limite ? " au-dessus de " + b.alt_limite + " m" : "") + " : mon itinéraire passe-t-il dans les secteurs signalés ?", (b.problemes || []).length ? "Problèmes du jour : " + [...new Set(b.problemes.map(p => p.type.toLowerCase()))].join(", ") + ". Où les rencontrerai-je ?" : "Pas de problème particulier repéré : je relis quand même le texte du bulletin.", b.tendance ? "Tendance pour le " + b.tendance.date.slice(8) + "/" + b.tendance.date.slice(5, 7) + " : risque " + b.tendance.risque + "." : "Je relis la tendance du bulletin.", "Mon heure de demi-tour et mon plan B sont fixés.", "DVA, pelle, sonde pour chacun ; test des DVA au départ."].map((x, i) => `<li><label><input type="checkbox" data-k="${i}"> ${x}</label></li>`).join("")}</ul>`,
      memo: ["3 temps : maison, départ et route, pente.", "3 filtres : conditions, terrain, groupe.", "Heure de demi-tour et plan B fixés à la maison.", "Test DVA au départ, à chaque fois."],
      quiz: [
        { q: "Quels sont les trois temps de la méthode 3×3 ?", c: ["Matin, midi, soir", "À la maison, au départ et en route, devant la pente", "Montée, sommet, descente", "Avant, pendant, après la saison"], ok: 1, why: "On affine la décision à chaque étape, de la plus large (le massif) à la plus fine (la pente)." },
        { q: "Quels filtres croise-t-on à chaque étape ?", c: ["Conditions, terrain, groupe", "Météo, matériel, horaire", "Altitude, orientation, raideur", "Bulletin, carte, GPS"], ok: 0, why: "Conditions (neige, météo), terrain (pentes, formes) et facteur humain (groupe) : les trois comptent toujours." },
        { q: "Pourquoi fixer une heure de demi-tour dès la maison ?", c: ["Pour rentrer avant la nuit uniquement", "Parce qu'une décision prise à froid résiste mieux à l'envie d'aller au bout", "Parce que le bulletin change à midi", "Ce n'est pas utile"], ok: 1, why: "Sur le terrain, l'engagement et l'objectif poussent à continuer. Une limite fixée avant aide à renoncer." },
        { q: "Quand faut-il tester les DVA ?", c: ["Une fois par saison", "Au départ de chaque sortie, pour tout le groupe", "Seulement par risque 3 et plus", "Seulement si on traverse une pente raide"], ok: 1, why: "Un DVA oublié en mode arrêt ou à piles faibles ne sert à rien : on vérifie émission et réception à chaque départ." }
      ]
    }
  ];

  const BIENTOT = [
    { titre: "Le manteau neigeux", p: "Couches, transformation de la neige, givre de surface, faces planes et gobelets." },
    { titre: "Météo et neige", p: "Le vent qui charge les pentes, la neige fraîche, le redoux et le soleil." },
    { titre: "Sur le terrain", p: "Signaux d'alarme, espacement, passages un par un, îlots de sécurité." },
    { titre: "Le facteur humain", p: "Les pièges de décision : familiarité, objectif, effet de groupe, trace déjà faite." },
    { titre: "Matériel et secours", p: "DVA, pelle, sonde, organisation de la recherche et alerte." }
  ];

  root.Formation = { MODULES, BIENTOT, bulletinOf, LVL };
})(typeof window !== "undefined" ? window : globalThis);
