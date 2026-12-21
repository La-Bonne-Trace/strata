// Langue du site : français par défaut ; allemand pour les appareils en allemand ; anglais pour les autres.
// ?lang=fr|en|de force la langue et la garde en mémoire. En français, ce fichier ne change rien.
// L'allemand est une couche posée sur l'anglais : chaque phrase anglaise a sa version allemande (dictionnaire DE plus bas),
// ou tx(fr, en, de) quand la phrase est fabriquée par le code. Ce qui manque reste en anglais.
(function (root) {
  let L = null;
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "fr" || q === "de") localStorage.setItem("lang", q);
    L = localStorage.getItem("lang");
  } catch (e) {}
  if (L !== "en" && L !== "fr" && L !== "de") {
    const nl = (navigator.languages && navigator.languages[0]) || navigator.language || "fr";
    L = /^fr\b/i.test(nl) ? "fr" : /^de\b/i.test(nl) ? "de" : "en";
  }
  const EN = L !== "fr", DEU = L === "de";
  root.LANG = L;
  root.LOC = DEU ? "de-DE" : EN ? "en-GB" : "fr-FR";
  const norm = s => String(s).replace(/\s+/g, " ").trim();
  let deT = s => null;  // remplacé plus bas en allemand
  const LOG = /[?&]i18nlog/.test(location.search) ? (root.__I18NLOG = new Set()) : null;  // phrases sans allemand (tests)
  const keep = (s, g) => g == null ? s : String(s).match(/^\s*/)[0] + g + String(s).match(/\s*$/)[0];
  // tx("texte français", "English text", "deutscher Text") : la bonne version selon la langue.
  root.tx = (fr, en, de) => {
    if (!EN || en == null) return fr;
    if (!DEU) return en;
    if (de != null) return de;
    if (typeof en !== "string") return en;
    const g = deT(norm(en));
    if (g == null && LOG && /[a-z]{2}/i.test(en)) LOG.add(norm(en));
    return keep(en, g);
  };
  document.documentElement.lang = L;

  // Niveaux, problèmes, orientations, pays : vocabulaire officiel européen (EAWS).
  const LV = DEU ? { "Faible": "Gering", "Limité": "Mäßig", "Marqué": "Erheblich", "Fort": "Groß", "Très fort": "Sehr groß" }
    : { "Faible": "Low", "Limité": "Moderate", "Marqué": "Considerable", "Fort": "High", "Très fort": "Very high" };
  const PB = DEU ? { "Neige fraîche": "Neuschnee", "Plaques à vent": "Triebschnee", "Plaques": "Schneebretter", "Couche fragile persistante": "Altschnee", "Neige humide": "Nassschnee", "Glissement": "Gleitschnee", "Corniches": "Wechten" }
    : { "Neige fraîche": "New snow", "Plaques à vent": "Wind slab", "Plaques": "Slabs", "Couche fragile persistante": "Persistent weak layers", "Neige humide": "Wet snow", "Glissement": "Gliding snow", "Corniches": "Cornices" };
  const PAYS = DEU ? { "Suisse": "Schweiz", "Autriche": "Österreich", "Bavière": "Bayern", "Allemagne": "Deutschland", "Italie": "Italien", "Slovénie": "Slowenien", "Espagne": "Spanien", "Espagne et Andorre": "Spanien und Andorra", "Andorre": "Andorra", "Norvège": "Norwegen", "Suède": "Schweden", "Finlande": "Finnland", "Islande": "Island", "Royaume-Uni": "Vereinigtes Königreich", "Écosse": "Schottland", "Pologne": "Polen", "Slovaquie": "Slowakei", "Tchéquie": "Tschechien", "Ukraine": "Ukraine", "France": "Frankreich" }
    : { "Suisse": "Switzerland", "Autriche": "Austria", "Bavière": "Bavaria", "Allemagne": "Germany", "Italie": "Italy", "Slovénie": "Slovenia", "Espagne": "Spain", "Espagne et Andorre": "Spain and Andorra", "Andorre": "Andorra", "Norvège": "Norway", "Suède": "Sweden", "Finlande": "Finland", "Islande": "Iceland", "Royaume-Uni": "United Kingdom", "Écosse": "Scotland", "Pologne": "Poland", "Slovaquie": "Slovakia", "Tchéquie": "Czechia", "Ukraine": "Ukraine", "France": "France" };
  // Services d'avalanche : leur propre nom, sans la région en français.
  const SV = { "Tyrol (LWD Tirol)": "LWD Tirol", "Haut-Adige (Lawinenwarndienst Südtirol)": "Lawinenwarndienst Südtirol", "Trentin (Meteotrentino)": "Meteotrentino",
    "Carinthie (LWD Kärnten)": "LWD Kärnten", "Vorarlberg (LWD Vorarlberg)": "LWD Vorarlberg", "Salzbourg (LWD Salzburg)": "LWD Salzburg", "Styrie (LWD Steiermark)": "LWD Steiermark",
    "Haute-Autriche (LWD Oberösterreich)": "LWD Oberösterreich", "Basse-Autriche (LWD Niederösterreich)": "LWD Niederösterreich", "Bavière (Lawinenwarndienst Bayern)": "Lawinenwarndienst Bayern" };
  const sv = s => EN && SV[s] || s;
  // Orientations : lettres françaises (O = ouest) vers lettres anglaises, ou allemandes (O = Ost).
  const ORI = DEU ? { SO: "SW", O: "W", NO: "NW", E: "O", NE: "NO", SE: "SO" } : { SO: "SW", O: "W", NO: "NW" };
  const ori = s => s.replace(DEU ? /\b(SO|NO|O|NE|SE|E)\b/g : /\b(SO|NO|O)\b/g, m => ORI[m]);
  const lv = s => s.replace(/Très fort|Faible|Limité|Marqué|Fort/g, m => LV[m]).replace(/ au-dessus de (\d+) m/g, DEU ? " über $1 m" : " above $1 m").replace(/, (low|moderate|considerable|high|very high|gering|mäßig|erheblich|groß|sehr groß) en dessous/gi, (m, x) => ", " + x.toLowerCase() + (DEU ? " darunter" : " below"));
  root.I18N = { lang: L, LV, PB, PAYS, ori, lv, sv };
  if (!EN) { root.I18N.t = s => s; root.I18N.set = set; return; }

  const D = {
    // Barre de navigation, en-tête, commun
    "Carte": "Map", "Bulletin": "Bulletin", "Vérifier": "Check", "Trouver": "Find", "Apprendre": "Learn",
    "Bon spot. Bon jour. Belle descente": "Right spot. Right day. Great run",
    "Bon spot. Bon jour. Belle descente.": "Right spot. Right day. Great run.",
    "La Bonne Trace, accueil": "La Bonne Trace, home", "Pages": "Pages",
    "Carte des massifs et du risque": "Map of areas and avalanche danger",
    "Bulletin détaillé d'un massif": "Detailed bulletin for an area",
    "Vérifier un itinéraire": "Check a route", "Trouver une sortie": "Find a tour",
    "Formation, glossaire et aide": "Learning, glossary and help",
    "Donner mon avis": "Give feedback", "Rejoindre les testeurs": "Join the testers",
    // Carte
    "La Bonne Trace · risque d'avalanche et idées de sorties": "La Bonne Trace · avalanche danger and tour ideas",
    "Carte des massifs et du risque d'avalanche": "Map of areas and avalanche danger",
    "À quoi ça sert ?": "What is this?", "À quoi sert ce site ?": "What is this site for?",
    "La Bonne Trace : à propos": "La Bonne Trace: about",
    "Où skiez-vous ? Station, village, massif": "Where are you skiing? Resort, village, area",
    "Chercher un massif, une station ou un village": "Search an area, a resort or a village",
    "Me localiser": "Locate me", "Jour": "Day", "Aller à une région": "Go to a region", "Aller à un pays": "Go to a country",
    "Niveaux de risque": "Danger levels", "Risque": "Danger", "Agrandir ou réduire le panneau": "Expand or collapse the panel",
    "Version du site": "Site version", "Affichage": "Display", "Pentes > 30°": "Slopes > 30°", "Satellite": "Satellite",
    "Alpes du Nord": "Northern French Alps", "Alpes du Sud": "Southern French Alps", "Pyrénées": "Pyrenees", "Corse": "Corsica",
    "Aujourd'hui": "Today", "Demain": "Tomorrow", "Hier": "Yesterday",
    "La belle descente près de chez vous": "A great run near you", "Vérifier mon itinéraire": "Check my route",
    "Votre trace passée au crible": "Your track, checked against the bulletin", "Lire le bulletin": "Read the bulletin",
    "Le BERA, sans jargon": "The bulletin, without jargon", "5 modules, 30 minutes": "5 modules, 30 minutes", "6 modules, 35 minutes": "6 modules, 35 minutes",
    "Sortie en groupe": "Group outing", "Plan A, plan B, tout le monde au courant": "Plan A, plan B, everyone in the loop",
    "Ailleurs en Europe": "Elsewhere in Europe", "Pas de bulletin pour ce jour.": "No bulletin for this day.",
    "Comment lire le bulletin ?": "How to read the bulletin?",
    "Où être prudent :": "Where to be careful:", "À surveiller :": "Watch out for:", "Tendance :": "Trend:",
    "Bulletin détaillé": "Detailed bulletin", "Suivre": "Follow", "Suivi": "Following", "Vue d'ensemble": "Overview",
    "Fermer le massif": "Close", "Suivre ce massif": "Follow this area", "Ne plus suivre ce massif": "Unfollow this area",
    "Neige mesurée": "Measured snow", "Le texte du bulletin": "Bulletin text", "Météo indisponible pour l'instant.": "Weather unavailable for now.",
    "Météo prévue : chargement…": "Forecast: loading…", "Chargement des bulletins…": "Loading bulletins…",
    "Impossible de charger les bulletins pour le moment.": "Bulletins cannot be loaded right now.",
    "Localisation…": "Locating…", "Aucun lieu trouvé.": "No place found.", "Massifs les plus proches :": "Nearest areas:",
    "Localisation indisponible sur cet appareil.": "Location is not available on this device.",
    "Localisation refusée ou indisponible : tapez un nom.": "Location refused or unavailable: type a name.",
    "Hors des massifs suivis": "Outside the areas covered", "Zoomez pour voir les pentes de plus de 30°.": "Zoom in to see slopes steeper than 30°.",
    "Le fond de carte IGN ne se charge pas ici : seuls les contours sont affichés. Sur le site public, la carte complète s'affiche.": "The base map does not load here: only outlines are shown.",
    "Pas de bulletin reçu pour cette région": "No bulletin received for this region",
    "Méthode": "Method",
    // Bulletin
    "Bulletin d'avalanche par massif · La Bonne Trace": "Avalanche bulletin by area · La Bonne Trace",
    "Massif": "Area", "Choisir un massif": "Choose an area", "Près de moi": "Near me", "Service": "Service", "Langue": "Language",
    "Touchez l'étoile pour garder ce massif sous la main.": "Tap the star to keep this area at hand.",
    "Tapez un massif, une station ou un village, ou laissez-vous localiser.": "Type an area, a resort or a village, or use your location.",
    "Ex. Karellis, Val d'Isère, Cauterets": "e.g. Davos, St. Anton, Garmisch",
    "Jour du bulletin": "Bulletin day", "Le bulletin de demain paraît vers 16 h": "Tomorrow's bulletin comes out around 4 pm",
    "Météo prévue": "Forecast", "Indisponible pour l'instant.": "Unavailable for now.",
    "Pentes les plus exposées": "Most exposed slopes", "Versant nord": "North side", "Versant sud": "South side",
    "Ciel": "Sky", "Rédigé": "Issued", "Vent prévu": "Forecast wind", "Pluie-neige": "Rain-snow line", "Neige prévue": "Forecast snow",
    "Ce que dit le bulletin": "What the bulletin says", "Enneigement": "Snowpack", "Qualité de la neige": "Snow quality",
    "Bulletin officiel complet (PDF)": "Full official bulletin (PDF)",
    "Pas de données de vent pour ce massif.": "No wind data for this area.",
    "Barre du haut : 2500 m": "Upper bar: 2500 m", "Barre du bas : 3500 m": "Lower bar: 3500 m", "Trait : seuil de 35 km/h": "Line: 35 km/h threshold",
    "Couches fragiles suivies": "Weak layers being tracked", "Journal de la saison": "Season log", "Bilan de la semaine": "Weekly summary",
    "Un mot vous échappe ?": "A word you don't know?", "Ouvrir l'aide": "Open help",
    "Échelle de risque, rosace, plaques à vent, couches fragiles : tout est expliqué dans l'aide, avec un glossaire et la liste des sources.": "Danger scale, aspect rose, wind slabs, weak layers: it is all explained in the help pages, with a glossary and the list of sources.",
    "À lire avant de partir": "Read before you go",
    "Cette page résume les bulletins officiels. Elle ne dit pas si une pente est sûre. Le BERA décrit un massif entier : l'observation sur place et votre jugement décident.": "This page summarises the official bulletins. It does not tell you whether a slope is safe. A bulletin describes a whole region: what you observe on site and your own judgement decide.",
    "Limites des données": "Data limits", "Sources": "Sources", "Ajouter à mes massifs": "Add to my areas", "Mes massifs": "My areas", "Fermer": "Close",
    "Coupe de montagne avec épaisseurs de neige": "Mountain cross-section with snow depths", "Rose des orientations à risque": "Rose of the aspects at risk",
    "Méthode météo": "Weather method", "Définition": "Definition", "source": "source",
    "Risque jour par jour": "Danger day by day",
    // Sortie
    "Sortie en groupe · La Bonne Trace": "Group outing · La Bonne Trace",
    "Préparez la sortie ensemble : plan A, plan B, bulletin et météo à jour, niveau du groupe. Une fiche, un lien à partager dans WhatsApp.": "Plan the day together: plan A, plan B, up-to-date bulletin and weather, group level. One sheet, one link to share on WhatsApp.",
    "Quand et où": "When and where", "Les plans": "The plans", "Le groupe": "The group", "Nom de la sortie": "Outing name", "Date": "Date",
    "Rendez-vous (heure)": "Meeting time", "Rendez-vous (lieu)": "Meeting place", "Organisateur": "Organiser", "Heure de demi-tour": "Turnaround time",
    "Suivant : les plans": "Next: the plans", "Plan A": "Plan A", "Plan B": "Plan B", "Lien Camptocamp": "Camptocamp link", "Ou sans lien :": "Or without a link:",
    "Nom": "Name", "Massif (détecté avec un lien Camptocamp)": "Area (detected from a Camptocamp link)", "Altitude max (m)": "Highest point (m)",
    "Cotation ski": "Ski grade", "Plan B (moins engagé)": "Plan B (less committing)", "Points de décision, consignes": "Decision points, instructions",
    "Suivant : le groupe": "Next: the group", "Retour": "Back",
    "Ajoutez les participants au fil de leurs réponses dans WhatsApp. Le niveau du groupe se cale sur le moins à l'aise.": "Add participants as they reply on WhatsApp. The group level follows the least confident person.",
    "+ Ajouter un participant": "+ Add a participant", "Créer la fiche": "Create the sheet", "D'ici la sortie": "Until the day",
    "Analyse des prévisions…": "Analysing forecasts…", "Partager dans le groupe": "Share with the group", "Répondre": "Reply", "Modifier": "Edit",
    "📅 Ajouter à mon agenda": "📅 Add to my calendar", "Décisions": "Decisions", "Briefing du matin": "Morning briefing",
    "À cocher sur place, avant de partir.": "Tick on site, before setting off.",
    "Les conditions de cette fiche se mettent à jour à chaque ouverture. Elles résument le bulletin et la météo : elles ne disent jamais qu'une pente est sûre.": "The conditions on this sheet update each time it is opened. They summarise the bulletin and the weather: they never say a slope is safe.",
    "Répondre au groupe": "Reply to the group", "Prénom": "First name", "Je viens ?": "Am I coming?", "Je viens": "I'm in", "Peut-être": "Maybe", "Je ne viens pas": "I'm out",
    "Mon niveau (cotation max)": "My level (max grade)", "1 · moins de 30°": "1 · under 30°", "2 · jusqu'à 35°": "2 · up to 35°", "3 · jusqu'à 40°": "3 · up to 40°",
    "4 · jusqu'à 45°": "4 · up to 45°", "5 · au-delà": "5 · steeper", "DVA": "Transceiver", "Pelle": "Shovel", "Sonde": "Probe", "Ma préférence": "My preference",
    "Le site prépare votre message ; vous l'envoyez vous-même dans le groupe. Rien n'est enregistré chez nous.": "The site drafts your message; you send it to the group yourself. Nothing is stored on our side.",
    "Préparer le message": "Draft the message",
    "Une fiche de sortie aide à se préparer ensemble. Sur place, chacun peut dire « je ne le sens pas » : un seul doute suffit pour passer au plan B.": "An outing sheet helps you prepare together. On site, anyone can say \"I don't feel it\": one doubt is enough to switch to plan B.",
    "Sortie du samedi": "Saturday tour", "Parking du village, covoiturage…": "Village car park, car sharing…", "Votre prénom": "Your first name",
    "Sommet, voie": "Summit, route", "Ex. : on décide au col à 10h30 ; un par un dans la combe finale.": "e.g. we decide at the col at 10:30; one at a time in the final gully.",
    "Ajoute la sortie à votre agenda, avec un rappel à J-3 et la veille à 18h": "Adds the outing to your calendar, with reminders 3 days before and at 6 pm the day before",
    "Aperçu": "Preview", "Lecture des fiches…": "Reading route sheets…",
    "Indiquez un massif ou un lien Camptocamp pour analyser les prévisions.": "Give an area or a Camptocamp link to analyse the forecasts.",
    "Pas de bulletin pour ce secteur et ce jour.": "No bulletin for this area and day.",
    "Personne n'est encore inscrit. Les participants répondent dans WhatsApp avec le bouton « Répondre » ; l'organisateur les ajoute avec « Modifier ».": "Nobody has signed up yet. Participants reply on WhatsApp with the \"Reply\" button; the organiser adds them with \"Edit\".",
    "Heure de demi-tour :": "Turnaround time:", "Bulletin du jour relu (paru la veille vers 16h, parfois corrigé le matin)": "Today's bulletin re-read (published the day before, sometimes updated in the morning)",
    "Météo du jour vérifiée": "Today's weather checked", "Test des DVA de tout le groupe": "Transceiver check for the whole group",
    "Plan B et heure de demi-tour rappelés à tous": "Plan B and turnaround time reminded to everyone",
    "Chacun sait qu'il peut dire « je ne le sens pas »": "Everyone knows they can say \"I don't feel it\"",
    "à définir": "to be decided", "Plan A : à définir": "Plan A: to be decided",

    "Niveau": "Level", "Matériel": "Gear", "Retirer": "Remove", "Modifier la sortie": "Edit the outing", "Enregistrer": "Save", "Indifférent": "No preference",
    "Cette sortie est passée.": "This outing is in the past.", "Météo : chargement…": "Weather: loading…", "Météo : disponible à 15 jours de la sortie.": "Weather: available 15 days before the outing.",
    "Analyser pente par pente": "Analyse slope by slope (France)", "Bulletin du massif": "Area bulletin", "Météo indisponible pour le moment.": "Weather unavailable for now.",
    "DVA · pelle · sonde ✓": "Transceiver · shovel · probe ✓", "incomplet": "incomplete", "Prévision fiable": "Reliable forecast", "Assez fiable": "Fairly reliable", "Incertaine": "Uncertain",
    "Texte original": "Original text", "Le texte du bulletin": "Bulletin text", "Mer de nuages": "Cloud sea", "Iso 0 °C": "0 °C level",
    "Prévisions d'ensemble": "Ensemble forecasts",
    // Apprendre
    "Apprendre · La Bonne Trace": "Learn · La Bonne Trace", "Apprendre la neige et le terrain": "Learn snow and terrain",
    "Des modules courts pour comprendre les avalanches et mieux choisir sa sortie, illustrés avec le bulletin du jour. Mieux lire la neige, c'est partir plus serein et profiter davantage de la descente. Chaque module se termine par un quiz facultatif.": "Short modules to understand avalanches and choose your tour better, illustrated with today's bulletin. Reading the snow better means setting off with a clearer mind and enjoying the descent more. Each module ends with an optional quiz.",
    "← Tous les modules": "← All modules", "Les modules": "The modules", "Bientôt": "Coming soon",
    "Le manteau neigeux": "The snowpack", "Couches, transformation de la neige, givre de surface, faces planes et gobelets.": "Layers, snow metamorphism, surface hoar, facets and depth hoar.",
    "Météo et neige": "Weather and snow", "Le vent qui charge les pentes, la neige fraîche, le redoux et le soleil.": "Wind loading, new snow, warming and sun.",
    "Sur le terrain": "In the field", "Signaux d'alarme, espacement, passages un par un, îlots de sécurité.": "Warning signs, spacing, one at a time, safer spots to regroup.",
    "Le facteur humain": "The human factor", "Les pièges de décision : familiarité, objectif, effet de groupe, trace déjà faite.": "Decision traps: familiarity, summit fever, group dynamics, an existing track.",
    "Matériel et secours": "Gear and rescue", "DVA, pelle, sonde, organisation de la recherche et alerte.": "Transceiver, shovel, probe, organising the search and calling for help.",
    "Se former sur le terrain": "Train in the field",
    "La théorie ne remplace pas une formation pratique : utiliser un DVA, sonder, pelleter, évaluer une pente se pratiquent avec un formateur. Ces modules préparent à un stage, ils ne le remplacent pas.": "Theory does not replace hands-on training: using a transceiver, probing, shovelling and assessing a slope are learnt with an instructor. These modules prepare you for a course; they do not replace it.",
    "ANENA": "ANENA (France)", "Association nationale pour l'étude de la neige et des avalanches : stages et ressources.": "French national association for snow and avalanche studies: courses and resources.",
    "Club alpin (FFCAM)": "German Alpine Club (DAV)", "Formations encadrées par des bénévoles dans les sections locales.": "Volunteer-led courses in local sections.",
    "Guide avalanche de Météo-France": "SLF (Switzerland)", "La référence officielle pour comprendre le bulletin (PDF).": "The Swiss avalanche institute: bulletin, snow and avalanche knowledge.",
    "Notre méthode météo": "Our weather method", "D'où vient la météo affichée, comment on la croise avec le bulletin, et ses limites.": "Where the weather comes from, how it is combined with the bulletin, and its limits.",
    "Aide et glossaire": "Help", "Le vocabulaire du bulletin, les sources du site et les mentions légales.": "About the site, sources, privacy and legal notice.",
    "Ces modules aident à comprendre. Ils ne disent jamais qu'une pente est sûre : l'observation sur place, une formation pratique et votre jugement décident.": "These modules help you understand. They never say a slope is safe: what you observe on site, hands-on training and your own judgement decide.",
    // Aide, 404
    "Aide, glossaire et sources · La Bonne Trace": "Help and sources · La Bonne Trace", "Comment se servir du site, et ce que veulent dire les mots": "How to use the site", "Ce site résume les bulletins officiels et aide à préparer une sortie. Il ne dit jamais qu'une pente est sûre : l'observation sur place et votre jugement décident.": "This site summarises the official bulletins and helps you plan a tour. It never says a slope is safe: what you observe on site and your own judgement decide.", "Comprendre le bulletin d'avalanche : échelle de risque, rose des pentes, plaques à vent, couches fragiles. Glossaire, sources et mentions légales.": "About La Bonne Trace: how to use it, sources, privacy and legal notice.",
    "Page introuvable · La Bonne Trace": "Page not found · La Bonne Trace", "Cette page n'existe pas": "This page does not exist", "Vous êtes arrivé ici par un lien ?": "Did a link bring you here?", "Dites-le-nous": "Tell us", ", on le répare.": ", we will fix it.", "Retour à": "Back to",
    // Pages France seulement
    "Vérifier un itinéraire · La Bonne Trace": "Check a route · La Bonne Trace", "Trouver une sortie · La Bonne Trace": "Find a tour · La Bonne Trace"
  };
  Object.entries(LV).forEach(([k, v]) => { D[k] = v; });
  Object.entries(PB).forEach(([k, v]) => { D[k] = v; });
  Object.entries(PAYS).forEach(([k, v]) => { D[k] = v; });
  [1, 2, 3, 4, 5].forEach(n => { const f = Object.keys(LV)[n - 1]; D[n + " " + f] = n + " " + LV[f]; });

  // Phrases fabriquées par le code : motifs.
  const P = s => PAYS[s] || s;
  const RX = [
    [/^Risque (\d) · (.+)$/, (m, n, x) => `Danger ${n} · ${lv(x)}`],
    [/^Risque (\d) à (\d) · (\d) sur (.+)$/, (m, a, b, c, x) => `Danger ${a} to ${b} · ${c} in ${x}`],
    [/^Risque (\d) partout\.$/, (m, n) => `Danger ${n} everywhere.`],
    [/^Autres pays \((\d+)\) ▾$/, (m, n) => `Other countries (${n}) ▾`],
    [/^\((\d+) pays\)$/, (m, n) => `(${n} countries)`],
    [/^Officiel \((.+)\)$/, (m, s) => `Official (${s})`],
    [/^Bulletin officiel \((.+)\)$/, (m, s) => `Official bulletin (${s})`],
    [/^Voir les (\d+) stations$/, (m, n) => `See all ${n} stations`],
    [/^Stations automatiques (.+), terrain plat et abrité\.$/, (m, s) => `${s} automatic stations, on flat sheltered ground.`],
    [/^· \+(\d+) cm en 24 h · (.+)$/, (m, n, d) => `· +${n} cm in 24 h · ${d}`],
    [/^Bulletin (.+), publié le (.+) à (\d+)h\.?$/, (m, s, d, h) => `${s} bulletin, published ${d} at ${h}:00.`],
    [/^(.+) · bulletin (.+)$/, (m, p, s) => PAYS[p] ? `${P(p)} · ${s} bulletin` : null],
    [/^Bulletins mis à jour le (.+) à (\d+)h(\d+)( ·)?$/, (m, d, h, mn, e) => `Bulletins updated ${d} at ${h}:${mn}${e || ""}`],
    [/^⚠ Données anciennes : dernière mise à jour le (.+) à (\d+)h(\d+)\. Consultez le bulletin officiel sur meteofrance\.com( ·)?$/, (m, d, h, mn, e) => `⚠ Old data: last updated ${d} at ${h}:${mn}. Check the official bulletin${e || ""}`],
    [/^Pays voisins : bulletins officiels \((.+)\), lus le (.+) à (\d+)h(\d+)\.$/, (m, s, d, h, mn) => `Other countries: official bulletins (${s}), read ${d} at ${h}:${mn}.`],
    [/^· (.+) · (au-dessus de|sous) (\d+) m$/, (m, o, w, a) => `· ${ori(o === "toutes orientations" ? "all aspects" : o)} · ${w === "sous" ? "below" : "above"} ${a} m`],
    [/^· (toutes orientations|[NESO, ]+)$/, (m, o) => `· ${o === "toutes orientations" ? "all aspects" : ori(o)}`],
    [/^Orientations : (.+)$/, (m, o) => `Aspects: ${ori(o.replace(/ au-dessus de (\d+) m/, " above $1 m"))}`],
    [/^(\d+|Ensemble) modules? sur (\d+) terminés?$/, (m, a, b) => `${a} of ${b} modules completed`],
    [/^(\d+) min$/, (m, n) => `${n} min`],
    [/^Vent des (\d+ )?derniers jours · (.+)$/, (m, n, x) => `Wind over the last ${n || ""}days · ${x}`],
    [/^Risque jour par jour · (.+)$/, (m, x) => `Danger day by day · ${x}`],
    [/^Tendance (.+) : (\d)$/, (m, d, n) => `Trend ${d}: ${n}`]
  ];

  // Allemand : traduction des phrases anglaises (carte, bulletin, navigation). Le reste du site reste en anglais.
  if (DEU) {
    const DE = {
      "Map": "Karte", "Bulletin": "Bulletin", "Check": "Prüfen", "Find": "Finden", "Learn": "Lernen", "Pages": "Seiten",
      "Right spot. Right day. Great run": "Richtiger Ort. Richtiger Tag. Schöne Abfahrt", "Right spot. Right day. Great run.": "Richtiger Ort. Richtiger Tag. Schöne Abfahrt.",
      "La Bonne Trace, home": "La Bonne Trace, Startseite", "Map of areas and avalanche danger": "Karte der Gebiete und der Lawinengefahr",
      "Detailed bulletin for an area": "Ausführliches Bulletin eines Gebiets", "Check a route": "Route prüfen", "Find a tour": "Tour finden",
      "Learning, glossary and help": "Lernen, Glossar und Hilfe", "Give feedback": "Feedback geben", "Join the testers": "Testerin oder Tester werden",
      "La Bonne Trace · avalanche danger and tour ideas": "La Bonne Trace · Lawinengefahr und Tourenideen",
      "What is this?": "Was ist das?", "What is this site for?": "Wozu dient diese Seite?", "La Bonne Trace: about": "La Bonne Trace: über uns",
      "Where are you skiing? Resort, village, area": "Wo sind Sie unterwegs? Skigebiet, Ort, Gebiet",
      "Search an area, a resort or a village": "Gebiet, Skigebiet oder Ort suchen",
      "Locate me": "Mein Standort", "Day": "Tag", "Go to a region": "Zu einer Region", "Go to a country": "Zu einem Land",
      "Danger levels": "Gefahrenstufen", "Danger": "Gefahr", "Expand or collapse the panel": "Bereich vergrößern oder verkleinern",
      "Site version": "Version", "Display": "Anzeige", "Slopes > 30°": "Hänge > 30°", "Satellite": "Satellit",
      "Northern French Alps": "Französische Nordalpen", "Southern French Alps": "Französische Südalpen", "Pyrenees": "Pyrenäen", "Corsica": "Korsika",
      "Today": "Heute", "Tomorrow": "Morgen", "Yesterday": "Gestern",
      "A great run near you": "Die schöne Abfahrt in Ihrer Nähe", "Check my route": "Meine Route prüfen",
      "Your track, checked against the bulletin": "Ihre Spur, mit dem Bulletin abgeglichen", "Read the bulletin": "Bulletin lesen",
      "The bulletin, without jargon": "Das Bulletin, ohne Fachchinesisch", "5 modules, 30 minutes": "5 Module, 30 Minuten (Englisch)", "6 modules, 35 minutes": "6 Module, 35 Minuten (Englisch)",
      "Group outing": "Gruppentour", "Plan A, plan B, everyone in the loop": "Plan A, Plan B, alle auf dem Laufenden",
      "Elsewhere in Europe": "Anderswo in Europa", "No bulletin for this day.": "Kein Bulletin für diesen Tag.",
      "How to read the bulletin?": "Wie lese ich das Bulletin?", "Where to be careful:": "Vorsicht:", "Watch out for:": "Lawinenprobleme:", "Trend:": "Tendenz:", "Trend": "Tendenz",
      "Detailed bulletin": "Ausführliches Bulletin", "Follow": "Folgen", "Following": "Gefolgt", "Overview": "Übersicht",
      "Close": "Schließen", "Follow this area": "Diesem Gebiet folgen", "Unfollow this area": "Nicht mehr folgen",
      "Measured snow": "Gemessene Schneehöhe", "<b>Measured snow</b>:": "<b>Gemessene Schneehöhe</b>:", "Bulletin text": "Text des Bulletins",
      "Weather unavailable for now.": "Wetter derzeit nicht verfügbar.", "Forecast: loading…": "Wetter: wird geladen…", "Loading…": "Wird geladen…",
      "Loading bulletins…": "Bulletins werden geladen…", "Bulletins cannot be loaded right now.": "Die Bulletins können gerade nicht geladen werden.",
      "Locating…": "Standort wird gesucht…", "No place found.": "Kein Ort gefunden.", "Nearest areas:": "Nächste Gebiete:",
      "Location is not available on this device.": "Standort auf diesem Gerät nicht verfügbar.",
      "Location refused or unavailable: type a name.": "Standort abgelehnt oder nicht verfügbar: Namen eingeben.",
      "Outside the areas covered": "Außerhalb der abgedeckten Gebiete", "Zoom in to see slopes steeper than 30°.": "Hineinzoomen, um Hänge über 30° zu sehen.",
      "The base map does not load here: only outlines are shown.": "Die Hintergrundkarte lädt hier nicht: nur die Umrisse werden angezeigt.",
      "No bulletin received for this region": "Kein Bulletin für diese Region erhalten",
      "Services sometimes publish less often early or late in the season.": "Zu Saisonbeginn und -ende veröffentlichen manche Dienste seltener.",
      "Method": "Methode", "Tap a coloured zone on the map or search for your resort: each zone is a region of the official avalanche bulletin.": "Tippen Sie auf eine farbige Zone der Karte oder suchen Sie Ihr Skigebiet: Jede Zone ist eine Region des offiziellen Lawinenbulletins.",
      "Avalanche bulletin by area · La Bonne Trace": "Lawinenbulletin nach Gebiet · La Bonne Trace",
      "Area": "Gebiet", "Choose an area": "Gebiet wählen", "Near me": "In meiner Nähe", "Service": "Dienst", "Language": "Sprache",
      "Tap the star to keep this area at hand.": "Tippen Sie auf den Stern, um dieses Gebiet griffbereit zu halten.",
      "Type an area, a resort or a village, or use your location.": "Gebiet, Skigebiet oder Ort eingeben oder Standort verwenden.",
      "e.g. Davos, St. Anton, Garmisch": "z. B. Davos, St. Anton, Garmisch",
      "Bulletin day": "Tag des Bulletins", "Tomorrow's bulletin comes out around 4 pm": "Das Bulletin für morgen erscheint gegen 16 Uhr", "Tomorrow · 4 pm": "Morgen · 16 Uhr", "· 4 pm": "· 16 Uhr",
      "Forecast": "Wetter", "Unavailable for now.": "Derzeit nicht verfügbar.",
      "Most exposed slopes": "Am stärksten betroffene Hänge", "North side": "Nordseite", "South side": "Südseite",
      "Sky": "Himmel", "Issued": "Veröffentlicht", "Forecast wind": "Wind (Prognose)", "Rain-snow line": "Schneefallgrenze", "Forecast snow": "Neuschnee (Prognose)",
      "What the bulletin says": "Was das Bulletin sagt", "Snowpack": "Schneedecke", "Snow quality": "Schneequalität",
      "Full official bulletin (PDF)": "Vollständiges offizielles Bulletin (PDF)", "No wind data for this area.": "Keine Winddaten für dieses Gebiet.",
      "Upper bar: 2500 m": "Oberer Balken: 2500 m", "Lower bar: 3500 m": "Unterer Balken: 3500 m", "Line: 35 km/h threshold": "Linie: Schwelle 35 km/h",
      "Weak layers being tracked": "Beobachtete Schwachschichten", "Season log": "Saisontagebuch", "Weekly summary": "Wochenrückblick",
      "A word you don't know?": "Ein unbekanntes Wort?", "Open help": "Hilfe öffnen",
      "Danger scale, aspect rose, wind slabs, weak layers: it is all explained in the help pages, with a glossary and the list of sources.": "Gefahrenskala, Expositionsrose, Triebschnee, Schwachschichten: Die Hilfe (auf Englisch) erklärt alles, mit Glossar und Quellen.",
      "Read before you go": "Vor dem Aufbruch lesen",
      "This page summarises the official bulletins. It does not tell you whether a slope is safe. A bulletin describes a whole region: what you observe on site and your own judgement decide.": "Diese Seite fasst die offiziellen Bulletins zusammen. Sie sagt nicht, ob ein Hang sicher ist. Ein Bulletin beschreibt eine ganze Region: Ihre Beobachtungen vor Ort und Ihr eigenes Urteil entscheiden.",
      "Data limits": "Grenzen der Daten", "Sources": "Quellen", "Add to my areas": "Zu meinen Gebieten", "My areas": "Meine Gebiete",
      "Mountain cross-section with snow depths": "Bergprofil mit Schneehöhen", "Rose of the aspects at risk": "Rose der gefährdeten Expositionen",
      "Weather method": "Wettermethode", "Definition": "Definition", "source": "Quelle", "Danger day by day": "Gefahrenstufe Tag für Tag", "Danger day by day ·": "Gefahrenstufe Tag für Tag ·",
      "Recent wind ·": "Wind der letzten Tage ·", "Original text": "Originaltext", "0 °C level": "Nullgradgrenze",
      "No measuring station read for this region: see the official bulletin.": "Keine Messstation für diese Region: siehe offizielles Bulletin.",
      ". Automatic stations, on flat sheltered ground.": ". Automatische Stationen, ebenes und geschütztes Gelände.",
      "The history fills in day by day.": "Der Verlauf füllt sich Tag für Tag.", "No bulletin": "Kein Bulletin",
      ": danger": ": Stufe", "everywhere": "überall", "to": "bis", "in": "in", ". Then:": ". Danach:", "and $1": "und $1",
      "above": "über", "below": "unter", "· above": "· über", "· below": "· unter", "all aspects": "alle Expositionen", "Aspects:": "Expositionen:", "Below": "Unter", "Above": "Über",
      "in 24 h": "in 24 h", "cm in 24 h": "cm in 24 h", "increasing": "steigend", "steady": "gleichbleibend", "decreasing": "abnehmend",
      "above the treeline": "über der Waldgrenze", "below the treeline": "unter der Waldgrenze", "later in the day": "später am Tag",
      "Area:": "Gebiet:", "national service": "Lawinenwarndienst",
      "🌨️ Snow": "🌨️ Schneefall", "🌧️ Rain": "🌧️ Regen", "💨 Strong wind": "💨 Starker Wind", "🌦️ Showers": "🌦️ Schauer", "☀️ Sunny": "☀️ Sonnig", "🌥️ Cloudy": "🌥️ Bewölkt", "☁️ Overcast": "☁️ Bedeckt",
      "gusts": "Böen", "0 °C at": "0 °C auf", "snow": "Neuschnee", "(8 am–2 pm, model)": "(8–14 Uhr, Modell)",
      // Pages restées en anglais : titre traduit, contenu en anglais
      "Group outing · La Bonne Trace": "Gruppentour · La Bonne Trace", "Learn · La Bonne Trace": "Lernen · La Bonne Trace",
      "Help and sources · La Bonne Trace": "Hilfe und Quellen · La Bonne Trace", "Page not found · La Bonne Trace": "Seite nicht gefunden · La Bonne Trace",
      "Check a route · La Bonne Trace": "Route prüfen · La Bonne Trace", "Find a tour · La Bonne Trace": "Tour finden · La Bonne Trace"
    };
    const svn = x => SV[x] || x;
    const DRX = [
      [/^Danger (\d) · (.+)$/, (m, n, x) => `Gefahrenstufe ${n} · ${x}`],
      [/^Danger (\d) to (\d) · (\d) in (.+)$/, (m, a, b, c, x) => `Stufe ${a} bis ${b} · ${c} in ${x}`],
      [/^Danger (\d) everywhere(\.?)$/, (m, n, p) => `Stufe ${n} überall${p}`],
      [/^Danger (\d)$/, (m, n) => `Gefahrenstufe ${n}`],
      [/^Other countries \((\d+)\) ▾$/, (m, n) => `Weitere Länder (${n}) ▾`],
      [/^\((\d+) countries\)$/, (m, n) => `(${n} Länder)`],
      [/^Official \((.+)\)$/, (m, x) => `Offiziell (${svn(x)})`],
      [/^Official bulletin \((.+)\)$/, (m, x) => `Offizielles Bulletin (${svn(x)})`],
      [/^Official bulletin \($/, () => "Offizielles Bulletin ("],
      [/^See all (\d+) stations$/, (m, n) => `Alle ${n} Stationen anzeigen`],
      [/^(.+) automatic stations, on flat sheltered ground\.$/, (m, x) => `Automatische Stationen (${x}), ebenes und geschütztes Gelände.`],
      [/^· \+(\d+) cm in 24 h · (.+)$/, (m, n, d) => `· +${n} cm in 24 h · ${d}`],
      [/^(.+) bulletin, published (.+) at (\d+):00\.$/, (m, x, d, h) => `Lawinenbulletin ${svn(x)}, veröffentlicht am ${d} um ${h}:00 Uhr.`],
      [/^Bulletins updated (.+) at (\d+:\d+)( ·)?$/, (m, d, h, e) => `Bulletins aktualisiert am ${d} um ${h} Uhr${e || ""}`],
      [/^⚠ Old data: last updated (.+) at (\d+:\d+)\. Check the official bulletin( ·)?$/, (m, d, h, e) => `⚠ Alte Daten: zuletzt aktualisiert am ${d} um ${h} Uhr. Bitte das offizielle Bulletin prüfen${e || ""}`],
      [/^· (.+) · (above|below) (\d+) m$/, (m, o, w, a) => `· ${o === "all aspects" ? "alle Expositionen" : o} · ${w === "below" ? "unter" : "über"} ${a} m`],
      [/^· all aspects$/, () => "· alle Expositionen"],
      [/^Aspects: (.+)$/, (m, o) => `Expositionen: ${o.replace(/ above (\d+) m/, " über $1 m")}`],
      [/^Wind over the last (\d+ )?days · (.+)$/, (m, n, x) => `Wind der letzten ${n || ""}Tage · ${x}`],
      [/^Danger day by day · (.+)$/, (m, x) => `Gefahrenstufe Tag für Tag · ${x}`],
      [/^Trend (.+): (\d)$/, (m, d, n) => `Tendenz ${d}: ${n}`],
      [/^You are in (.+):$/, (m, x) => `Sie sind im Gebiet ${x}:`]
    ];
    deT = k => {
      if (DE[k] != null) return DE[k];
      for (const [re, f] of DRX) { const m = k.match(re); if (m) return f(...m); }
      return null;
    };
  }
  function t(s) {
    if (s == null) return s;
    const e = t0(s);
    if (!DEU) return e;
    const g = deT(e != null ? e : norm(String(s)));
    if (g == null && e != null && LOG) LOG.add(e);
    return g != null ? g : e;
  }
  function t0(s) {
    const k = norm(String(s));
    if (!k) return null;
    if (D[k] != null) return D[k];
    for (const [re, f] of RX) { const m = k.match(re); if (m) { const r = f(...m); if (r != null) return r; } }
    return null;
  }
  function node(n) {
    const v = n.nodeValue, r = t(v);
    if (r != null && r !== norm(v)) n.nodeValue = v.match(/^\s*/)[0] + r + v.match(/\s*$/)[0];
  }
  const ATTR = ["placeholder", "aria-label", "title", "alt", "label"];
  function attrs(el) { if (el.closest && el.closest("[translate=no]")) return; ATTR.forEach(a => { const v = el.getAttribute && el.getAttribute(a); if (v) { const r = t(v); if (r != null && r !== v) el.setAttribute(a, r); } }); }
  const skip = el => el && el.closest && el.closest("script,style,[translate=no],textarea");
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!skip(root.parentElement)) node(root); return; }
    if (root.nodeType !== 1) return;
    attrs(root);
    if (skip(root)) return;
    root.querySelectorAll("[placeholder],[aria-label],[title],[alt],[label]").forEach(attrs);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; const list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(x => { if (!skip(x.parentElement)) node(x); });
  }
  function set(l) {
    try { localStorage.setItem("lang", l); } catch (e) {}
    const u = new URL(location.href); u.searchParams.delete("lang"); location.replace(u.pathname + u.search + u.hash);
  }
  root.I18N = Object.assign(root.I18N, { t: s => t(s) ?? s, walk, set });

  // Pas de texte français qui clignote avant la traduction.
  const st = document.createElement("style");
  st.textContent = "html.i18n body{visibility:hidden}";
  document.head.appendChild(st);
  document.documentElement.classList.add("i18n");
  const show = () => document.documentElement.classList.remove("i18n");
  setTimeout(show, 1500);
  function start() {
    const ti = t(document.title); if (ti) document.title = ti;
    if (DEU && /(sortie|apprendre|aide|404)\.html$/.test(location.pathname)) {
      const n = document.createElement("div");
      n.setAttribute("translate", "no"); n.lang = "de";
      n.style.cssText = "background:#eef6ff;border-bottom:1px solid #9cc3e8;color:#0d2a44;padding:10px max(5vw,16px);font-size:15px;line-height:1.4";
      n.innerHTML = 'Diese Seite gibt es vorerst nur auf Englisch. Auf Deutsch: die <a href="index.html">Karte</a> und das <a href="bulletin.html">Bulletin</a>.';
      document.body.insertBefore(n, document.body.firstChild);
    }
    if (/(itineraire|sorties)\.html$/.test(location.pathname)) {
      const n = document.createElement("div");
      n.setAttribute("translate", "no");
      n.style.cssText = "background:#fff7e6;border-bottom:1px solid #f2b44c;color:#3b2a06;padding:12px max(5vw,16px);font-size:15px;line-height:1.4";
      n.innerHTML = DEU ? '<b>Vorerst nur für Frankreich.</b> Dieses Werkzeug nutzt französische Geländedaten (IGN) und funktioniert für Routen in Frankreich. Für die Schweiz, Österreich, Bayern und Südtirol: <a href="index.html">Karte</a> und <a href="bulletin.html">Bulletin</a>. Der Rest der Seite ist auf Französisch.' : '<b>France only for now.</b> This tool relies on French terrain data (IGN), so it works for routes in France. For Switzerland, Austria and Bavaria, use the <a href="index.html">Map</a>, the <a href="bulletin.html">Bulletin</a> and the <a href="sortie.html">Group outing</a>. The rest of this page is in French.';
      document.body.insertBefore(n, document.body.firstChild);
    }
    walk(document.body); show();
    new MutationObserver(ms => ms.forEach(m => {
      if (m.type === "characterData") { if (!skip(m.target.parentElement)) node(m.target); }
      else if (m.type === "attributes") attrs(m.target);
      else m.addedNodes.forEach(walk);
    })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})(window);
