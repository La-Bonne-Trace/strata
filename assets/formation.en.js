// English version of the Learn modules. Replaces Formation when the site is in English.
(function (root) {
  if (root.LANG === "fr" || !root.Formation) return;
  const base = root.Formation;
  const LVL = {
    1: "Triggering is mainly possible with a high additional load (a tight group, a fall), on very few steep slopes.",
    2: "Triggering is mainly possible with a high additional load, mostly on the slopes described in the bulletin.",
    3: "Triggering is possible with a low additional load, a single skier, on many of the slopes described in the bulletin.",
    4: "Triggering is likely with a low additional load on many steep slopes. Natural avalanches are frequent.",
    5: "Many large natural avalanches, including in moderately steep terrain."
  };
  const ORI = o => ({ SW: "SW", W: "W", NW: "NW" })[o] || o;
  const PBN = t => (root.I18N && root.I18N.PB[t]) || t;

  const SVG_PLAQUE = `<svg viewBox="0 0 360 232" role="img" aria-label="Cross-section of a slope: a slab rests on a weak layer and gives way under a skier">
<polygon points="20,82 340,222 340,232 20,232" fill="#8a7560"/>
<polygon points="20,64 340,204 340,222 20,82" fill="var(--line)"/>
<polygon points="20,58 340,198 340,204 20,64" fill="#ff9a1f"/>
<polygon points="20,40 340,180 340,198 20,58" fill="#9cc3e6"/>
<path d="M120 84 l5 6 l-6 6 l5 6" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/>
<path d="M150 98 l14 6 M230 133 l14 6" stroke="var(--ink)" stroke-width="2" marker-end="url(#fl)"/>
<defs><marker id="fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>
<g stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round" fill="none"><circle cx="196" cy="92" r="5" fill="var(--ink)"/><path d="M196 97 l2 12 M198 109 l-8 6 M198 109 l8 4 M186 118 l26 8"/></g>
</svg>`;
  const SVG_PENTE = `<svg viewBox="0 0 360 200" role="img" aria-label="Slope angles: slabs mostly release between 30 and 45 degrees">
<path d="M20 190 L227.8 70 L189.7 20.3 Z" fill="#ff9a1f" opacity=".35"/>
<line x1="10" y1="190" x2="350" y2="190" stroke="var(--ink)" stroke-width="2"/>
<g stroke="var(--ink)" stroke-width="2"><line x1="20" y1="190" x2="237.5" y2="88.6" stroke-dasharray="4 4" opacity=".6"/><line x1="20" y1="190" x2="227.8" y2="70"/><line x1="20" y1="190" x2="216.6" y2="52.3"/><line x1="20" y1="190" x2="189.7" y2="20.3"/></g>
<g font-size="14" font-weight="600" fill="var(--ink)"><text x="244" y="92">25°</text><text x="234" y="72">30°</text><text x="223" y="52">35°</text><text x="196" y="20">45°</text></g>
<text x="120" y="150" font-size="14" fill="var(--soft)">where most slabs</text><text x="120" y="167" font-size="14" fill="var(--soft)">release</text>
</svg>`;

  const PB = [
    { t: "New snow", c: "#9cc3e6", ou: "All aspects, especially where the most snow fell.", quand: "During the snowfall and for one to three days after, longer in very cold weather.", signes: "A lot of new snow that fell quickly, especially with wind or on a smooth old surface.", faire: "Give the snow time to settle and stay on moderate slopes." },
    { t: "Wind slab", c: "#ffe23a", ou: "On the lee side of ridges and passes, in bowls, gullies and below breaks in slope.", quand: "During and after a wind event, sometimes for several days.", signes: "Cornices, ripples and dunes, dull snow that sounds hollow or feels like cardboard, cracks under your skis.", faire: "Work out where the wind came from, avoid loaded areas, prefer wind-scoured ridges." },
    { t: "Persistent weak layers", c: "#ff9a1f", ou: "Often on shady slopes and where the snowpack is thin: near rocks, early in the season.", quand: "Can last for weeks, even in fine weather.", signes: "Whumpfs, cracks… but often no signs at all. Remote triggering is possible, with wide slabs.", faire: "The most treacherous of the five: keep a wide margin, stay in moderate terrain, space out the group." },
    { t: "Wet snow", c: "#ff3b2f", ou: "Sunny slopes first, then all aspects with warmth or rain.", quand: "During the day as the snow softens; after a night without a refreeze; in rain.", signes: "You sink in deeply, snowballs roll, slides are already releasing.", faire: "Start early and be down before the snow softens. A good overnight refreeze is a good sign." },
    { t: "Gliding snow", c: "#8a7560", ou: "Steep slopes on smooth ground: flattened grass, rock slabs.", quand: "At any time of day, especially early in the season and in spring.", signes: "Glide cracks opening in the snowpack (\"fish mouths\").", faire: "Do not stop below these cracks or in their path: they release unpredictably." }
  ];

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
      id: "declenchement", titre: "How an avalanche releases", duree: 6,
      essentiel: [
        "The vast majority of skier accidents are caused by slab avalanches, often triggered by the victim or their group.",
        "Four ingredients are needed: a slab, a weak layer below it, a slope steep enough (from about 30°) and an additional load.",
        "Removing just one ingredient is enough. The one you control best is the steepness of the slope."
      ],
      theorie: [
        { h: "The slab", p: "A slab is a layer of snow whose grains are bonded together: it behaves like a block. On its own, it holds. The problem is what lies beneath it.", svg: SVG_PLAQUE, legende: [["#9cc3e6", "Slab: bonded snow that releases as a block"], ["#ff9a1f", "Weak layer: gives way under the load"], ["var(--line)", "Old snow"], ["#8a7560", "Ground"]] },
        { h: "The weak layer", p: "Below the slab, a poorly bonded layer (buried surface hoar, faceted crystals, poorly bonded new snow) can fracture. The fracture then spreads, sometimes over tens of metres, and the whole slab releases at once, with a clean crown at the top." },
        { h: "The slope", p: "A slab only slides if the slope is steep enough: below about 30°, slab avalanches are rare. But you can trigger a steep slope without being on it, from a flat area or the bottom of the slope, if the weak layer is continuous: this is remote triggering." },
        { h: "The trigger", p: "A single skier is a low additional load. A tight group, a fall or a jump are high additional loads. Snowfall, wind, rain or a falling cornice can also release a slope on their own: this is a natural avalanche." },
        { h: "Other types", p: "Loose snow avalanches start from a point and widen into a pear shape, mostly in new or wet snow on very steep slopes. Glide avalanches take the whole snowpack down over smooth ground." }
      ],
      terrain: [
        "A dull \"whumpf\" as the snowpack settles under you: a weak layer has just fractured. It is the clearest warning sign.",
        "Shooting cracks running from your skis.",
        "Recent avalanches on slopes similar to yours.",
        "Heavy snowfall, wind or a marked warm spell in the last few days."
      ],
      jour: (D, b, m) => `<p>In <b>${m.nom}</b>, the bulletin gives danger level <b>${b.risque}</b>${b.alt_limite ? " above " + b.alt_limite + " m" : ""}. At this level: ${LVL[b.risque].charAt(0).toLowerCase() + LVL[b.risque].slice(1)}</p>${b.titre ? `<p>The bulletin headline sums it up: <i>“${b.titre}”</i>.</p>` : ""}`,
      memo: ["Slab + weak layer + slope of 30° or more + additional load.", "A whumpf or a shooting crack: change the plan.", "You can trigger a slope above you, remotely."],
      quiz: [
        { q: "Which type of avalanche causes the vast majority of skier accidents?", c: ["Slab avalanche", "Loose snow avalanche", "Glide avalanche", "Powder cloud avalanche"], ok: 0, why: "A slab releases as a block when the weak layer gives way, often under the weight of the victim or their group." },
        { q: "Below which slope angle do slab avalanches become rare?", c: ["About 20°", "About 30°", "About 40°", "About 45°"], ok: 1, why: "Below about 30°, slabs rarely slide. Still watch out for a steep slope above a flat area." },
        { q: "On the way up you hear a \"whumpf\" and the snowpack settles. What does it mean?", c: ["The snow is settling, a good sign", "A weak layer has just failed: the snowpack is unstable", "It will freeze tonight", "Nothing in particular"], ok: 1, why: "The weak layer has fractured. On a steeper slope the same failure would release a slab: change the plan." },
        { q: "Can you trigger a steep slope without being on it?", c: ["No, never", "Yes, remotely, from a flat area or the bottom of the slope", "Only on the way down", "Only at danger level 5"], ok: 1, why: "If the weak layer is continuous, the fracture can spread up to the steep slope above you." }
      ]
    },
    {
      id: "problemes", titre: "The five avalanche problems", duree: 7,
      essentiel: [
        "European bulletins describe five typical situations, called avalanche problems.",
        "Each has its own places, times and signs: knowing which one is at play tells you where and when to be careful.",
        "Today's bulletin names the current problems; La Bonne Trace shows them for each region."
      ],
      theorie: [{ h: "The five problems", html: PB.map(p => `<article class="pb" style="border-color:${p.c}"><h4>${p.t}</h4><dl><dt>Where</dt><dd>${p.ou}</dd><dt>When</dt><dd>${p.quand}</dd><dt>Signs</dt><dd>${p.signes}</dd><dt>What to do</dt><dd>${p.faire}</dd></dl></article>`).join("") }],
      terrain: [
        "Look at the snow around you: cornices, ripples, wind marks, recent slides, snow that sticks or that you sink into.",
        "Ask where the wind came from in the last few days: lee slopes are the most loaded.",
        "In mild weather, watch the clock: wet snow becomes unstable as the day goes on."
      ],
      jour: (D, b, m) => { const t = [...new Set((b.problemes || []).map(p => p.type))]; return `<p>For <b>${m.nom}</b>, the bulletin highlights: ${t.length ? t.map(x => `<b>${PBN(x).toLowerCase()}</b>`).join(", ") : "no particular problem"}.</p>${b.anglais ? (b.problemes || []).slice(0, 2).filter(p => p.detail).map(p => `<blockquote>${p.detail}</blockquote>`).join("") : ""}`; },
      memo: ["New snow: let it settle, moderate slopes.", "Wind slab: where did the wind come from? Avoid loaded areas.", "Persistent weak layers: wide margin, moderate terrain, spacing.", "Wet snow: start early, be back before it softens.", "Gliding snow: never below the cracks."],
      quiz: [
        { q: "Where do wind slabs mostly form?", c: ["On the lee side of ridges, in bowls and gullies", "On the windward side", "In dense forest", "On the valley floor"], ok: 0, why: "Wind strips snow from one side and drops it on the sheltered side: ridges, passes, bowls, breaks in slope." },
        { q: "Which problem is the hardest to spot and can last for weeks?", c: ["New snow", "Persistent weak layers", "Wet snow", "Gliding snow"], ok: 1, why: "The weak layer stays buried and often gives few signs. It can fail remotely and release wide slabs." },
        { q: "In spring, with wet snow, which strategy is right?", c: ["Start late in the morning to enjoy the sun", "Start early and be down before the snow softens", "Wait for the afternoon to ski north slopes", "Wet snow is never dangerous"], ok: 1, why: "Snow refrozen overnight holds well in the morning and weakens as it warms: timing is the best protection." },
        { q: "You see glide cracks (\"fish mouths\") above your route. What do you do?", c: ["Pass quickly below them", "Do not stop below them or in their path", "Cross them to release them", "Wait for them to close"], ok: 1, why: "Glide avalanches release unpredictably and usually without any skier: avoid being below them." }
      ]
    },
    {
      id: "bera", titre: "Reading the bulletin", duree: 7,
      essentiel: [
        "Avalanche services publish the bulletin region by region, usually in the late afternoon for the next day; some update it in the morning. It applies outside open, marked pistes.",
        "The scale goes from 1 to 5, and the danger rises sharply from one level to the next.",
        "The number is not enough: read where (aspects, elevations) and why (avalanche problems)."
      ],
      theorie: [
        { h: "The danger scale", html: [1, 2, 3, 4, 5].map(n => `<div class="lv"><b style="background:var(--r${n})">${n}</b><div><strong>${["", "Low", "Moderate", "Considerable", "High", "Very high"][n]}</strong><p>${LVL[n]}</p></div></div>`).join("") + `<p class="small">Low additional load: a single skier. High additional load: a group without spacing, a fall.</p>` },
        { h: "The level 2 and 3 trap", p: "Most fatal accidents happen at level 2 (moderate) and 3 (considerable). These are the days when many people go out and the danger seems moderate. Level 3 is often underestimated: a single skier can trigger, on many slopes." },
        { h: "What the numbers say", html: `<div class="fig"><p class="fig-t">Level 2 is not nothing.</p><ul>
<li>From one level to the next, the accident risk rises almost exponentially (${a(SRC.slfRisk, "SLF, 784 accidents in Switzerland, 2005-2019")}).</li>
<li>On ski tours, there are as many accidents at level 2 as at level 3; off-piste, four times more at 3 than at 2 (${a(SRC.techel, "SLF, 1992-2012")}).</li>
<li>In France, almost half of fatal accidents happen at level 3, considerable (${a(SRC.anena, "ANENA, 50 years of accidents")}).</li>
<li>On snowshoes, the risk of dying per day out is about six times lower than on skis: lower, not zero (${a(SRC.raquette, "SLF, 2016")}).</li></ul></div>` },
        { h: "Where: the rose and the elevation", p: "The aspect rose colours the most exposed aspects. Elsewhere, the danger is lower, but not zero. The bulletin can also split the danger level by elevation, for example 3 above 2200 m and 2 below." },
        { h: "Why: the text", p: "The text describes the avalanche problems, where they are found and how easily they can be triggered, then the snowpack, the weather and the trend. That is where you find the precise places to avoid." },
        { h: "Its limits", p: "The bulletin describes a whole region, not your slope. Local conditions can be better or worse: it is completed by what you observe on site." }
      ],
      terrain: [
        "Read the bulletin the evening before, and read it again in the morning: it can be updated.",
        "Compare it with what you see: snowfall, wind, recent avalanches. If the terrain looks worse than forecast, the terrain wins.",
        "Near a border, have a look at the neighbouring bulletin."
      ],
      jour: (D, b, m) => `<p><b>${m.nom}</b>: danger level <b>${b.risque}</b>${b.alt_limite ? " above " + b.alt_limite + " m (" + (b.risque_bas || 1) + " below)" : ""}. Most exposed aspects: <b>${(b.orientations || []).length ? b.orientations.map(ORI).join(", ") : "no particular sector"}</b>.</p>
<div class="exo"><p><b>Exercise.</b> Your route crosses a steep slope. Choose its aspect and elevation:</p>
<div class="exo-f"><select id="exo-o" aria-label="Aspect">${["N", "NE", "E", "SE", "S", "SW", "W", "NW"].map(o => `<option value="${o}">${o}</option>`).join("")}</select><select id="exo-a" aria-label="Elevation">${[1500, 1800, 2000, 2200, 2500, 2800, 3200].map(a => `<option>${a}</option>`).join("")}</select><button type="button" class="btn" id="exo-go">Check</button></div><p id="exo-r" aria-live="polite"></p></div>`,
      exo: (b) => { const o = document.getElementById("exo-o").value, a = +document.getElementById("exo-a").value; const inO = (b.orientations || []).includes(o), hi = !b.alt_limite || a >= b.alt_limite, lv = hi ? b.risque : (b.risque_bas || 1); return inO ? `This slope is in a sector named by the bulletin, at danger level ${lv}${b.alt_limite ? (hi ? " (above " + b.alt_limite + " m)" : " (below " + b.alt_limite + " m)") : ""}. This is where vigilance matters most: check its steepness and the problems described.` : `This aspect is not coloured on the rose: the danger there is lower, but not zero (level ${lv} for the region). A steep slope still has to be assessed on site.`; },
      memo: ["Which level? Which sectors and elevations? Which problems?", "Level 3: a single skier can trigger.", "Bulletin the evening before, re-read in the morning, observe on site."],
      quiz: [
        { q: "When should you read the bulletin?", c: ["Only on the morning of the tour", "The evening before, and again in the morning", "Once a week", "Only when it snows"], ok: 1, why: "The bulletin comes out the day before and can be updated in the morning: read it twice." },
        { q: "What does danger level 3 \"Considerable\" mean?", c: ["Average danger, no consequence for a single skier", "A single skier can trigger, on many of the slopes described", "The pistes are closed", "Only natural avalanches are possible"], ok: 1, why: "At level 3, a low additional load is enough on many slopes: it is often underestimated." },
        { q: "The sectors left blank on the aspect rose are…", c: ["Free of any danger", "Less exposed, but not free of danger", "Forbidden", "Not studied by the forecaster"], ok: 1, why: "The rose shows where the danger is most marked. Elsewhere it is lower, not zero." },
        { q: "At which danger levels do most fatal accidents happen?", c: ["1", "2 and 3", "4", "5"], ok: 1, why: "At level 4 or 5, few people go out. At 2 and 3, many do, and the danger seems moderate." }
      ]
    },
    {
      id: "accidents", titre: "Who gets caught, when, where", duree: 5,
      essentiel: [
        "In France, avalanches kill about thirty people a year on average (50 years of ANENA data); in Switzerland, around twenty.",
        "Almost all during leisure: ski and snowshoe touring plus off-piste account for more than 8 fatal accidents in 10.",
        "The typical case: a level 2 or 3 day, a steep shady slope, in mid-winter, a slab triggered by the victim or their group."
      ],
      theorie: [
        { h: "Who", p: `In France, touring and off-piste account for 83.5% of fatal accidents over fifty years; in 2011-2021, touring made up 53% and off-piste 32%. Accidents at work or on roads have become rare (${a(SRC.anena, "ANENA")}). In Switzerland, a snowshoer runs about six times less risk of dying per day out than a ski tourer, but the risk is not zero (${a(SRC.raquette, "SLF")}).` },
        { h: "When: the danger level", p: `In France, 48% of fatal accidents happen at level 3, considerable (${a(SRC.anena, "ANENA")}). In Switzerland, touring accidents are split evenly between levels 2 and 3, while off-piste has four times more at 3 than at 2 (${a(SRC.techel, "SLF")}). At level 4 or 5, few people go out; at 2 and 3, many do and the danger seems moderate.` },
        { h: "When: the season", p: `Most fatal accidents happen in December, January and February. On ski tours, two in three now happen in mid-winter, against less than half in the 1980s (${a(SRC.anena, "ANENA")}).` },
        { h: "Where", p: `69% of fatal avalanches in France start on shady slopes, facing north-west to east: where weak layers persist. A typical fatal slab is about 95 m wide, drops 260 m and runs 380 m (${a(SRC.anena, "ANENA, 2001-2021")}). In Switzerland, touring accidents are twice as frequent in Valais and Graubünden as north of the Alps, for the same amount of touring, because the snowpack there is more often weak (${a(SRC.regions, "SLF")}).` },
        { h: "Buried: every minute counts", p: `In Switzerland, between 1981 and 2020, 91% of completely buried people were still alive after 10 minutes, 76% after 15 minutes and only 31% after 30 minutes (${a(SRC.survie, "Rauch et al., JAMA Network Open, 2024")}). Rescue teams rarely arrive within 15 minutes: companions who are equipped and trained are the ones who save lives.` },
        { h: "Where these numbers come from", html: `<p class="small">ANENA reports (fatal accidents in France, 1971-2021), statistics from the Swiss institute SLF, including its ${a(SRC.envidat, "open dataset of accidents since 1970")}, and a Swiss study on the survival of buried people. The numbers describe trends, not your tour: they help you know where to focus your attention.</p>` }
      ],
      terrain: [
        "At level 2 or 3, do not lower your guard: these are the days of most accidents.",
        "In mid-winter, steep shady slopes deserve the widest margin.",
        "Transceiver, shovel and probe for everyone, and search practice: if someone is buried, the first 15 minutes are up to you."
      ],
      jour: (D, b, m) => { const R = { 1: "Accidents are rare at level 1, but low does not mean zero: watch the very steep slopes.", 2: "In Switzerland, ski touring has as many accidents at level 2 as at level 3: level 2 is not nothing.", 3: "This is the level of almost half of fatal accidents in France: a single skier can trigger.", 4: "Few people go out at level 4, and those who do take big risks: gentle terrain, away from any slope above.", 5: "Very high danger: avalanches release naturally, even in moderate terrain. Stay away." }; const ombre = (b.orientations || []).some(o => ["NW", "N", "NE", "E"].includes(o)); return `<p>In <b>${m.nom}</b>, the bulletin gives danger level <b>${b.risque}</b>${b.alt_limite ? " above " + b.alt_limite + " m" : ""}. ${R[b.risque] || ""}</p>${ombre ? "<p>The most exposed aspects include shady slopes: where most fatal avalanches start.</p>" : ""}`; },
      memo: ["France: about thirty deaths a year, almost all on ski tours and off-piste.", "Level 3: almost half of fatal accidents; level 2: not harmless.", "Steep shady slopes in mid-winter: the widest margin.", "Buried: 76% survival at 15 min, 31% at 30 min. Companions save lives."],
      quiz: [
        { q: "In France, how many people die in avalanches each year on average?", c: ["About 5", "About 30", "About 150", "About 500"], ok: 1, why: "Over fifty years of ANENA data, the average is about 30 deaths a year, almost all during leisure." },
        { q: "At which danger level do almost half of fatal accidents happen in France?", c: ["1 · Low", "2 · Moderate", "3 · Considerable", "5 · Very high"], ok: 2, why: "48% of fatal accidents happen at level 3: a single skier can trigger, and many people go out." },
        { q: "According to Swiss data, what share of completely buried people is still alive after 30 minutes?", c: ["About 90%", "About 75%", "About 30%", "Almost all"], ok: 2, why: "91% at 10 minutes, 76% at 15 minutes, 31% at 30 minutes: an immediate search by companions is decisive." }
      ]
    },
    {
      id: "terrain", titre: "Reading the terrain", duree: 6,
      essentiel: [
        "The slope angle is the factor you control best: most slabs release between 30 and 45°.",
        "What also matters is the slope above you and what lies below.",
        "A slope-angle map helps you spot the steep sections before you go."
      ],
      theorie: [
        { h: "Steepness", p: "Below about 30°, slabs rarely release. Between 30 and 35° it is possible; above 35°, much more so. You measure steepness on a slope-angle map or on site with an inclinometer. What counts is the steepest part of the slope, not its average.", svg: SVG_PENTE },
        { h: "Aspect", p: "Shady slopes stay cold: weak layers persist there for a long time. Sunny slopes get wet earlier in the day and in the season. Lee slopes build up slabs." },
        { h: "Shapes", p: "Bowls and gullies collect snow and channel avalanches. Convex rolls put the slab under tension. Ridges and passes get loaded by the wind. Where the snowpack is thin, near rocks, the weak layer is easier to trigger." },
        { h: "Above and below", p: "A flat spot at the foot of a big steep slope is not a shelter: it is in the path. Below you, terrain traps (cliffs, gullies, hollows, lakes) turn a small avalanche into a serious one: you can be buried deeply. Sparse forest does not protect." }
      ],
      terrain: [
        "Choose broad ridges and gentle areas rather than loaded bowls.",
        "Spot safer places (rocks, ridges, flat areas out of the path) to regroup.",
        "On a steep section, one at a time, with the others out of the slope."
      ],
      jour: (D, b, m) => `<p>In <b>${m.nom}</b>, steep slopes facing <b>${(b.orientations || []).length ? b.orientations.map(ORI).join(", ") : "all directions"}</b>${b.alt_limite ? " above " + b.alt_limite + " m" : ""} need the most vigilance today.</p><p><a class="btn" href="index.html#${m.id}">See the region on the map</a></p>`,
      memo: ["Slabs: mostly between 30 and 45°, the steepest part counts.", "Look above (the slope over you) and below (terrain traps).", "Broad ridges rather than loaded bowls; one at a time on steep sections."],
      quiz: [
        { q: "Between which angles do most slab avalanches release?", c: ["10 to 20°", "20 to 30°", "30 to 45°", "Above 60°"], ok: 2, why: "Below 30°, slabs rarely slide; above 45-50°, the snow often sloughs off on its own." },
        { q: "You stop on a flat spot at the foot of a big, steep, loaded slope. Are you sheltered?", c: ["Yes, it is flat", "No: you are in the path and can trigger it remotely", "Yes, if you stay together", "Yes, if the slope faces north"], ok: 1, why: "The slope above counts as much as the one under your skis. Take breaks out of any avalanche path." },
        { q: "Why are convex rolls tricky?", c: ["The snow there is always colder", "The slab is put under tension", "You see the sun less", "They are always gentle"], ok: 1, why: "On a convex roll, the slab is stretched: fractures often start there." },
        { q: "What is the danger of a terrain trap (gully, hollow) below the slope?", c: ["None if the slope is short", "A small avalanche can bury you deeply", "It protects by stopping the avalanche", "It only matters in summer"], ok: 1, why: "Snow piles up there several metres deep: even a small slide becomes serious." }
      ]
    },
    {
      id: "preparer", titre: "Planning your tour", duree: 7,
      essentiel: [
        "You decide in three stages: at home, at the start and on the way, then in front of each slope.",
        "At each stage, you combine three things: conditions, terrain and the group. This is the 3×3 method of Swiss guide Werner Munter.",
        "A plan B and a turnaround time decided in advance make it easy to turn back."
      ],
      theorie: [
        { h: "The 3×3 method", html: `<div class="grid33" role="table" aria-label="3x3 method"><div role="row"><span role="columnheader"></span><span role="columnheader">Conditions</span><span role="columnheader">Terrain</span><span role="columnheader">Group</span></div>
<div role="row"><span role="rowheader">At home</span><span>Bulletin, weather, recent snow, wind</span><span>Route, slopes over 30°, aspects, plan B</span><span>Level, fitness, motivation, gear</span></div>
<div role="row"><span role="rowheader">At the start and on the way</span><span>Does what I see match the bulletin? Warning signs?</span><span>Tracks, loaded areas, visibility</span><span>Timing, fatigue, transceiver check</span></div>
<div role="row"><span role="rowheader">In front of the slope</span><span>Snow on this particular slope</span><span>Steepness, shape, what is above and below</span><span>Spacing, one at a time, safe spot</span></div></div>` },
        { h: "Plan B and decision points", p: "At home, set a turnaround time and points where you ask the question again, with a less steep alternative. Decided calmly beforehand, turning back costs much less in the field. Tell someone your route." },
        { h: "Reduction methods", p: "Simple methods help you decide by combining the danger level, the steepness and the aspect (Munter's reduction methods, for example). They are learnt and practised on a course, with an instructor." },
        { h: "With La Bonne Trace", p: "The evening before: the <a href=\"bulletin.html\">bulletin</a> for your region, then a <a href=\"sortie.html\">group outing</a> sheet with plan A, plan B and the forecasts. In the morning: a look at the bulletin update." }
      ],
      terrain: [
        "Transceiver check for the whole group at the start, on every tour.",
        "Everyone carries a transceiver, shovel and probe, and knows how to use them.",
        "At decision points, anyone can say \"I don't feel it\": one doubt is enough to choose plan B."
      ],
      jour: (D, b, m) => `<p>For a tour in <b>${m.nom}</b>:</p><ul class="chk">${["Danger level " + b.risque + (b.alt_limite ? " above " + b.alt_limite + " m" : "") + ": does my route go through the sectors named?", (b.problemes || []).length ? "Today's problems: " + [...new Set(b.problemes.map(p => PBN(p.type).toLowerCase()))].join(", ") + ". Where will I meet them?" : "No particular problem named: I still read the bulletin text.", b.tendance && b.tendance.date ? "Trend for " + b.tendance.date.slice(8) + "/" + b.tendance.date.slice(5, 7) + ": danger level " + b.tendance.risque + "." : "I read the bulletin trend.", "My turnaround time and plan B are set.", "Transceiver, shovel and probe for everyone; transceiver check at the start."].map((x, i) => `<li><label><input type="checkbox" data-k="${i}"> ${x}</label></li>`).join("")}</ul>`,
      memo: ["3 stages: home, start and route, slope.", "3 filters: conditions, terrain, group.", "Turnaround time and plan B set at home.", "Transceiver check at the start, every time."],
      quiz: [
        { q: "What are the three stages of the 3×3 method?", c: ["Morning, noon, evening", "At home, at the start and on the way, in front of the slope", "Ascent, summit, descent", "Before, during, after the season"], ok: 1, why: "The decision is refined at each stage, from the broadest (the region) to the finest (the slope)." },
        { q: "Which filters do you combine at each stage?", c: ["Conditions, terrain, group", "Weather, gear, timing", "Elevation, aspect, steepness", "Bulletin, map, GPS"], ok: 0, why: "Conditions (snow, weather), terrain (slopes, shapes) and the human factor (group): all three always count." },
        { q: "Why set a turnaround time at home?", c: ["Only to be back before dark", "Because a decision made calmly resists the urge to push on", "Because the bulletin changes at noon", "It is not useful"], ok: 1, why: "In the field, commitment and the summit push you on. A limit set beforehand helps you turn back." },
        { q: "When should transceivers be checked?", c: ["Once a season", "At the start of every tour, for the whole group", "Only at level 3 and above", "Only before crossing a steep slope"], ok: 1, why: "A transceiver left switched off or with weak batteries is useless: check sending and receiving at every start." }
      ]
    }
  ];
  const BIENTOT = [
    { titre: "The snowpack", p: "Layers, snow metamorphism, surface hoar, facets and depth hoar." },
    { titre: "Weather and snow", p: "Wind loading, new snow, warming and sun." },
    { titre: "In the field", p: "Warning signs, spacing, one at a time, safer spots to regroup." },
    { titre: "The human factor", p: "Decision traps: familiarity, summit fever, group dynamics, an existing track." },
    { titre: "Gear and rescue", p: "Transceiver, shovel, probe, organising the search and calling for help." }
  ];
  root.Formation = { MODULES, BIENTOT, bulletinOf: base.bulletinOf, LVL };
})(typeof window !== "undefined" ? window : globalThis);
