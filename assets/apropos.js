// Page « Qui sommes-nous » et questions fréquentes, en français, anglais et allemand.
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  document.title = tx("Qui sommes-nous · La Bonne Trace", "About us · La Bonne Trace", "Über uns · La Bonne Trace");
  $("alead").textContent = tx("Qui sommes-nous ?", "Who's behind it?", "Wer steckt dahinter?");
  $("asub").textContent = tx("Un projet de pratiquant, pour les pratiquants.", "A project by a ski tourer, for people who love the mountains.", "Ein Projekt von einem Tourengeher, für alle, die in die Berge gehen.");

  $("quiw").innerHTML = `<img class="qui-ski" src="assets/leo-ski.jpg" width="1200" height="672" alt="${esc(tx("Léo en ski de rando, dans la poudreuse", "Léo ski touring in powder", "Léo auf Skitour im Pulverschnee"))}" onerror="this.remove()"><div class="qui"><img src="assets/leo-qui.jpg" alt="${esc(tx("Léo, qui a créé La Bonne Trace", "Léo, who built La Bonne Trace", "Léo, der La Bonne Trace gebaut hat"))}" width="120" height="120" onerror="this.remove()"><div>
<p>${tx("Derrière La Bonne Trace, il n'y a pas de grande entreprise : il y a moi, Léo. Je fais du ski de rando, et avant chaque sortie je jonglais entre le bulletin avalanche, la météo, la carte des pentes et les topos. Il manquait un endroit qui rassemble tout ça et le rende lisible.",
  "There's no big company behind La Bonne Trace: there's me, Léo. I'm a ski tourer, and before every outing I was juggling the avalanche bulletin, the weather, the slope map and route guides. There was no single place that brought it all together and made it easy to read.",
  "Hinter La Bonne Trace steckt kein großes Unternehmen, sondern ich, Léo. Ich gehe auf Skitour, und vor jeder Tour habe ich zwischen Lawinenbericht, Wetter, Hangneigungskarte und Tourenbeschreibungen jongliert. Es fehlte ein Ort, der all das bündelt und verständlich macht.")}</p>
<p>${tx("Alors je l'ai construit, le soir et le week-end. Le but : choisir le bon spot, le bon jour, et profiter de la descente en ayant mieux préparé sa sortie.",
  "So I built it, in the evenings and at weekends. The goal: pick the right spot on the right day, and enjoy the descent after planning your outing better.",
  "Also habe ich ihn gebaut, abends und am Wochenende. Das Ziel: den richtigen Ort am richtigen Tag finden und die Abfahrt genießen, weil die Tour besser vorbereitet ist.")}</p>
<p>${tx("Le site avance grâce à celles et ceux qui le testent : pratiquants, guides, pisteurs, amis. Si vous avez une idée, une critique ou un coup de main à proposer, écrivez-moi, je lis tout.",
  "The site grows thanks to the people who test it: skiers, guides, patrollers, friends. If you have an idea, a criticism or a helping hand to offer, write to me, I read everything.",
  "Die Seite wächst dank derer, die sie testen: Tourengeher, Bergführer, Pistenretter, Freunde. Wenn ihr eine Idee, Kritik oder Hilfe habt, schreibt mir, ich lese alles.")}</p>
<p style="display:flex;flex-wrap:wrap;gap:10px"><a class="btn primary" style="display:inline-flex;align-items:center;text-decoration:none" href="avis.html?de=apropos">${tx("Donner mon avis", "Give feedback", "Feedback geben")}</a> <a class="btn" style="display:inline-flex;align-items:center" href="mailto:team@labonnetrace.fr">team@labonnetrace.fr</a></p>
</div></div>`;

  $("faqt").textContent = tx("Questions fréquentes", "Frequently asked questions", "Häufige Fragen");
  const F = [
    ["C'est quoi, La Bonne Trace ?", "What is La Bonne Trace?", "Was ist La Bonne Trace?",
     "Un site qui rassemble au même endroit le bulletin avalanche, la météo, les pentes et les itinéraires, pour vous aider à préparer une sortie en montagne l'hiver : choisir où aller, quel jour, et repérer les passages à surveiller.",
     "A site that brings together the avalanche bulletin, the weather, slopes and routes, to help you plan a winter outing in the mountains: where to go, which day, and which sections to watch.",
     "Eine Seite, die Lawinenbericht, Wetter, Hangneigung und Touren an einem Ort bündelt, um eine Wintertour vorzubereiten: wohin, an welchem Tag und welche Stellen besondere Aufmerksamkeit brauchen."],
    ["C'est gratuit ? Faut-il un compte ?", "Is it free? Do I need an account?", "Ist es kostenlos? Brauche ich ein Konto?",
     "Oui, tout est gratuit aujourd'hui. Et aucun compte n'est nécessaire.",
     "Yes, everything is free today. And no account is needed.",
     "Ja, heute ist alles kostenlos. Und man braucht kein Konto."],
    ["Le site remplace-t-il le bulletin officiel ?", "Does the site replace the official bulletin?", "Ersetzt die Seite den offiziellen Lawinenbericht?",
     "Non. Il le résume et le croise avec le terrain, mais le bulletin officiel prime toujours. Chaque page renvoie vers le bulletin d'origine.",
     "No. It summarises it and combines it with the terrain, but the official bulletin always comes first. Every page links to the original.",
     "Nein. Sie fasst ihn zusammen und verknüpft ihn mit dem Gelände, aber der offizielle Bericht hat immer Vorrang. Jede Seite verlinkt auf das Original."],
    ["Le site me dit-il si une pente est sûre ?", "Does the site tell me whether a slope is safe?", "Sagt mir die Seite, ob ein Hang sicher ist?",
     "Jamais. Il aide à repérer où le bulletin appelle à la prudence. La décision se prend sur place, avec votre observation et votre expérience, ou avec un guide.",
     "Never. It helps you see where the bulletin calls for caution. The decision is made on the spot, with your own observation and experience, or with a guide.",
     "Nie. Sie hilft zu erkennen, wo der Bericht zur Vorsicht mahnt. Entschieden wird vor Ort, mit eigener Beobachtung und Erfahrung oder mit einem Bergführer."],
    ["D'où viennent les bulletins ?", "Where do the bulletins come from?", "Woher kommen die Lawinenberichte?",
     "En France, des bulletins de Météo-France pour les 35 massifs. Ailleurs, des services officiels de chaque pays : SLF en Suisse, avalanche.report pour le Tyrol, le Haut-Adige et le Trentin, les services autrichiens et bavarois, et ceux d'autres pays européens. Un robot les relit plusieurs fois par jour.",
     "In France, Météo-France bulletins for the 35 areas. Elsewhere, each country's official services: SLF in Switzerland, avalanche.report for Tyrol, South Tyrol and Trentino, the Austrian and Bavarian services, and others across Europe. A robot reads them several times a day.",
     "In Frankreich die Berichte von Météo-France für 35 Gebiete. Anderswo die offiziellen Dienste: SLF in der Schweiz, avalanche.report für Tirol, Südtirol und Trentino, die österreichischen und bayerischen Dienste und weitere in Europa. Ein Roboter liest sie mehrmals am Tag."],
    ["Que montre le bouton « Pentes > 30° » ?", "What does the « Slopes > 30° » button show?", "Was zeigt der Knopf „Hänge > 30°“?",
     "La carte des pentes de l'IGN, en couleur à partir de 30°. C'est au-dessus de 30° que partent la plupart des avalanches de plaque : en croisant avec les orientations et altitudes du bulletin, on voit où faire attention.",
     "IGN's slope map, coloured from 30°. Most slab avalanches release on slopes steeper than 30°: combined with the aspects and elevations in the bulletin, you see where to be careful.",
     "Die Hangneigungskarte des IGN, farbig ab 30°. Die meisten Schneebrettlawinen lösen sich in Hängen über 30°: Zusammen mit Exposition und Höhe aus dem Bericht sieht man, wo Vorsicht nötig ist."],
    ["Pourquoi un mode simple et un mode avancé ?", "Why a simple and an advanced mode?", "Warum ein einfacher und ein erweiterter Modus?",
     "Le mode simple répond à une question : où puis-je aller aujourd'hui ? Le mode avancé ajoute les outils techniques : terrain avalancheux, vent mesuré, signalements, profil détaillé des itinéraires. L'interrupteur est en haut de chaque page.",
     "Simple mode answers one question: where can I go today? Advanced mode adds the technical tools: avalanche terrain, measured wind, field reports, detailed route profiles. The switch is at the top of every page.",
     "Der einfache Modus beantwortet eine Frage: Wohin kann ich heute? Der erweiterte Modus ergänzt die technischen Werkzeuge: Lawinengelände, gemessener Wind, Meldungen, detailliertes Tourenprofil. Der Schalter ist oben auf jeder Seite."],
    ["Comment marche « Vérifier un itinéraire » ?", "How does « Check a route » work?", "Wie funktioniert „Tour prüfen“?",
     "Vous importez une trace (fichier GPX ou lien Camptocamp) ou vous la dessinez. Tous les 30 m, le site lit la pente et l'orientation du terrain, puis les croise avec le bulletin du jour pour signaler les tronçons à regarder de près.",
     "Import a track (GPX file or Camptocamp link) or draw it. Every 30 m, the site reads the slope and aspect of the terrain, then checks them against the day's bulletin to flag the sections to look at closely.",
     "Laden Sie einen Track (GPX-Datei oder Camptocamp-Link) oder zeichnen Sie ihn. Alle 30 m liest die Seite Neigung und Exposition des Geländes und vergleicht sie mit dem aktuellen Bericht, um Abschnitte hervorzuheben, die genau angeschaut werden sollten."],
    ["Comment marche « Trouver une sortie » ?", "How does « Find an outing » work?", "Wie funktioniert „Tour finden“?",
     "Vous donnez votre point de départ, votre temps de route et votre niveau. Le site cherche les itinéraires de ski de rando de Camptocamp dans la zone, garde ceux dont la cotation, les orientations et les altitudes s'accordent avec le bulletin, puis ajoute la météo et la neige probable.",
     "Give your starting point, driving time and level. The site looks for Camptocamp ski touring routes in the area, keeps those whose grade, aspects and elevations match the bulletin, then adds the weather and likely snow.",
     "Sie geben Startpunkt, Fahrzeit und Niveau an. Die Seite sucht Skitouren auf Camptocamp in der Gegend, behält die, deren Schwierigkeit, Exposition und Höhe zum Bericht passen, und ergänzt Wetter und voraussichtliche Schneelage."],
    ["Qu'est-ce que le terrain avalancheux (bêta) ?", "What is avalanche terrain (beta)?", "Was ist Lawinengelände (Beta)?",
     "Une carte calculée à partir du relief de l'IGN : zones où une avalanche peut partir, zones où on peut la déclencher à distance, et zones où elle peut descendre. Elle décrit le terrain, pas le danger du jour, et elle est en cours de relecture par des guides.",
     "A map computed from IGN relief data: areas where an avalanche can release, where it can be triggered remotely, and where it can run out. It describes the terrain, not the day's danger, and is being reviewed by mountain guides.",
     "Eine Karte, berechnet aus dem Geländemodell des IGN: wo eine Lawine anbrechen kann, wo sie aus der Ferne ausgelöst werden kann und wohin sie abgehen kann. Sie beschreibt das Gelände, nicht die heutige Gefahr, und wird von Bergführern geprüft."],
    ["Quels pays sont couverts ?", "Which countries are covered?", "Welche Länder sind abgedeckt?",
     "La France (35 massifs) et les bulletins de 16 autres pays européens : Suisse, Autriche, Italie, Bavière, Slovénie, Espagne, Andorre, Norvège et d'autres. Vérifier et Trouver sont surtout complets en France pour l'instant.",
     "France (35 areas) and bulletins from 16 other European countries: Switzerland, Austria, Italy, Bavaria, Slovenia, Spain, Andorra, Norway and more. Check and Find are most complete in France for now.",
     "Frankreich (35 Gebiete) und Berichte aus 16 weiteren europäischen Ländern: Schweiz, Österreich, Italien, Bayern, Slowenien, Spanien, Andorra, Norwegen und weitere. Prüfen und Finden sind derzeit vor allem in Frankreich vollständig."],
    ["En quelles langues ?", "In which languages?", "In welchen Sprachen?",
     "Français, anglais et allemand. En allemand, la carte et les bulletins sont traduits ; quelques pages sont encore en anglais. Quand un service ne publie pas dans votre langue, le texte est traduit automatiquement (DeepL), et c'est indiqué.",
     "French, English and German. In German, the map and bulletins are translated; a few pages are still in English. When a service doesn't publish in your language, the text is machine-translated (DeepL), and this is shown.",
     "Französisch, Englisch und Deutsch. Auf Deutsch sind Karte und Lawinenberichte übersetzt, einige Seiten noch auf Englisch. Wenn ein Dienst nicht in Ihrer Sprache veröffentlicht, wird der Text automatisch übersetzt (DeepL), und das wird angezeigt."],
    ["Puis-je l'installer sur mon téléphone ?", "Can I install it on my phone?", "Kann ich sie auf dem Handy installieren?",
     "Oui : dans votre navigateur, choisissez « Ajouter à l'écran d'accueil ». La dernière carte consultée reste lisible sans réseau.",
     "Yes: in your browser, choose « Add to Home Screen ». The last map you viewed stays readable without a connection.",
     "Ja: Wählen Sie im Browser „Zum Startbildschirm hinzufügen“. Die zuletzt angesehene Karte bleibt ohne Netz lesbar."],
    ["Que faites-vous de mes données ?", "What do you do with my data?", "Was passiert mit meinen Daten?",
     "Rien de personnel : pas de cookie publicitaire, et pas de compte à créer aujourd'hui. Une mesure d'audience anonyme sans cookie compte les pages vues, et vous pouvez la couper dans l'Aide. Votre e-mail n'est demandé que si vous voulez être tenu au courant.",
     "Nothing personal: no advertising cookies, and no account to create today. An anonymous, cookie-free audience count records page views, and you can turn it off in Help. Your e-mail is only asked if you want to be kept posted.",
     "Nichts Persönliches: keine Werbe-Cookies und heute kein Konto nötig. Eine anonyme Reichweitenmessung ohne Cookies zählt Seitenaufrufe, abschaltbar in der Hilfe. Ihre E-Mail wird nur erfragt, wenn Sie auf dem Laufenden bleiben möchten."],
    ["Que sont les signalements de terrain ?", "What are field reports?", "Was sind Meldungen aus dem Gelände?",
     "Des observations partagées par les pratiquants : avalanche vue, signes d'alarme, vent, neige. Elles sont relues avant publication et décrivent un endroit et un moment, jamais une pente garantie.",
     "Observations shared by people in the field: an avalanche seen, warning signs, wind, snow. They are reviewed before publication and describe one place at one moment, never a guaranteed slope.",
     "Beobachtungen von Tourengehern: gesehene Lawinen, Alarmzeichen, Wind, Schnee. Sie werden vor der Veröffentlichung geprüft und beschreiben einen Ort zu einem Zeitpunkt, nie einen garantierten Hang."],
    ["Et l'été ?", "What about summer?", "Und im Sommer?",
     "C'est en préparation : randonnée, alpinisme, escalade, VTT… avec la météo et les conditions récentes. Dites-nous ce qui vous servirait.",
     "It's in the works: hiking, mountaineering, climbing, mountain biking… with the weather and recent conditions. Tell us what would help you.",
     "Ist in Vorbereitung: Wandern, Hochtouren, Klettern, Mountainbiken … mit Wetter und aktuellen Verhältnissen. Sagt uns, was euch helfen würde."],
    ["Les données sont-elles à jour ?", "Is the data up to date?", "Sind die Daten aktuell?",
     "Les bulletins sont relus plusieurs fois par jour, dont juste après la publication de Météo-France vers 16 h. La date et l'heure du bulletin sont toujours affichées.",
     "Bulletins are read several times a day, including right after Météo-France publishes around 4 pm. The bulletin's date and time are always shown.",
     "Die Berichte werden mehrmals täglich gelesen, auch direkt nach der Veröffentlichung durch Météo-France gegen 16 Uhr. Datum und Uhrzeit des Berichts werden immer angezeigt."],
    ["Je suis guide ou pisteur, puis-je aider ?", "I'm a guide or a patroller, can I help?", "Ich bin Bergführer oder Pistenretter, kann ich helfen?",
     "Avec plaisir. Votre regard est précieux pour relire la carte du terrain avalancheux et les passages signalés par Vérifier, et vos signalements peuvent être marqués « de confiance ». Écrivez à team@labonnetrace.fr.",
     "Gladly. Your eye is valuable to review the avalanche terrain map and the sections flagged by Check, and your reports can be marked as trusted. Write to team@labonnetrace.fr.",
     "Sehr gern. Ihr Blick ist wertvoll, um die Karte des Lawinengeländes und die von „Prüfen“ markierten Stellen zu prüfen, und Ihre Meldungen können als vertrauenswürdig markiert werden. Schreiben Sie an team@labonnetrace.fr."],
    ["Comment donner un coup de pouce au projet ?", "How can I help the project?", "Wie kann ich das Projekt unterstützen?",
     "Utilisez-le, dites-nous ce qui manque avec le bouton « Votre avis », partagez une observation de terrain, et parlez-en à vos compagnons de sortie.",
     "Use it, tell us what's missing with the « Feedback » button, share a field observation, and tell your touring partners about it.",
     "Nutzt die Seite, sagt uns über den Knopf „Feedback“, was fehlt, teilt eine Beobachtung aus dem Gelände und erzählt euren Tourenpartnern davon."],
    ["J'ai trouvé une erreur, je fais quoi ?", "I found a mistake, what should I do?", "Ich habe einen Fehler gefunden, was tun?",
     "Merci ! Écrivez à team@labonnetrace.fr ou passez par « Votre avis », avec la page et ce que vous avez vu. Chaque erreur corrigée ajoute une vérification automatique pour qu'elle ne revienne pas.",
     "Thanks! Write to team@labonnetrace.fr or use « Feedback », with the page and what you saw. Every fixed mistake adds an automatic check so it doesn't come back.",
     "Danke! Schreibt an team@labonnetrace.fr oder nutzt „Feedback“, mit der Seite und dem, was ihr gesehen habt. Jeder behobene Fehler bekommt eine automatische Prüfung, damit er nicht wiederkommt."]
  ];
  $("faql").innerHTML = F.map((f, i) => `<details id="q${i + 1}"><summary>${esc(tx(f[0], f[1], f[2]))}</summary><p>${esc(tx(f[3], f[4], f[5]))}</p></details>`).join("");
  if (location.hash && /^#q\d+$/.test(location.hash)) { const d = document.querySelector(location.hash); if (d) d.open = true; }
})();
