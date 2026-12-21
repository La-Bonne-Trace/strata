# La Bonne Trace — consignes pour Claude

Site public d'avalanche, de neige et de préparation de sorties. Bulletins BERA (Météo-France) pour la France, bulletins EAWS pour l'Europe. Site statique sur GitHub Pages ; un robot GitHub Actions met à jour les données.

## Manière de travailler (demandée par le porteur du projet, 19 décembre 2026)

- Exécuter tout de suite. Proposer et lancer les chantiers dès que c'est possible, sans planning à plusieurs mois.
- Paralléliser : les chantiers indépendants partent en même temps (agents en parallèle, chacun avec ses fichiers).
- Ce qui dépend du terrain sort en bêta : badge `.beta`, encadré `.beta-note` (« en évaluation par des guides, à prendre avec des pincettes »), interrupteur pour le retirer vite. Le badge tombe après validation par 3 guides ou pisteurs.
- Seuls vrais délais : la validation terrain et les décisions du porteur du projet (comptes, domaine, partenaires).
- Horaires (heure de Paris) : du lundi au vendredi, de 8 h à 18 h, le porteur du projet a besoin de son quota Claude pour son travail. Les gros chantiers (agents en parallèle, longs développements, tâches programmées) se lancent entre 18 h et 3 h, ou le week-end. Aucun gros chantier ne démarre après 3 h en semaine : la fenêtre de quota de 5 heures doit être libre à 8 h. En journée de semaine, seulement des réponses courtes, à sa demande.

## Garde-fous

- Le bulletin officiel passe toujours avant la météo et avant tout indicateur maison.
- Ne jamais dire qu'une pente est « sûre », sauf dans un avertissement qui le nie.
- Ne jamais écrire le mot « kiffe ».
- Textes courts et percutants. Le site vouvoie.
- Clés d'API uniquement dans les secrets GitHub (`MF_API_KEY`, `DEEPL_API_KEY`). Jamais dans une conversation, jamais dans le code.
- Le robot possède `data.json`, `robot.json`, `europe.json`, `europe-zones.json`, `signalements.json`, `conditions-ete.json` et les dossiers `assets/terrain-avalanche/` `robot/verif/dernier/`, `robot/beta/journal.md`, `assets/beta-config.json` (rapport de la vérification, à lire après chaque passage) : ne jamais les modifier à la main ni les inclure dans un envoi.
- Les secrets GitHub du projet : `MF_API_KEY`, `DEEPL_API_KEY`, `FORMBRICKS_API_KEY`, `SIGNAL_CODES` (et `OPENMETEO_API_KEY` si on passe à une offre payante).
- Données SLF : licence CC BY 4.0, lien visible vers slf.ch. Données swisstopo : usage commercial soumis à autorisation.

## Langues

- Français par défaut. Anglais et allemand pour la carte et le bulletin (Suisse, Autriche, Bavière, Haut-Adige, Trentin) ; les autres pages restent en anglais en mode allemand.
- Tout nouveau texte affiché passe par `tx("français", "English", "Deutsch")` (défini dans `assets/i18n.js`). Pas de `L()` : `L` est Leaflet.
- Orientations : SO/O en français, SW/W en anglais, O = Ost en allemand.

## Agents récurrents

- Vérification hebdomadaire (`robot/verif/`, chaque lundi) : chaque bug corrigé ajoute un point à `robot/verif/checklist.yaml` ; chaque nouvelle fonction arrive avec ses points.
- Newsletter hebdomadaire (à venir) : brouillon chaque jeudi, envoi par l'outil d'Infomaniak.

## Vérifications avant de livrer

- Tester chaque page en fr, en et de, sur ordinateur et mobile, sans erreur JavaScript.
- Monter les numéros de version (`?v=`) des fichiers modifiés et la version du service worker (`sw.js`).

## Mode simple / avancé (v31)
- `assets/mode.js` (chargé dans le head après i18n.js) : mode retenu dans localStorage `lbt-mode`, simple par défaut, posé sur `<html data-mode>`.
- Tout élément avec `class="adv"` n'apparaît qu'en mode avancé. Nouvelle fonction technique, bêta ou expérimentale : la marquer `adv` par défaut.
- Les pages écoutent l'événement `lbt-mode` pour couper ce qui doit l'être (ex. calques de la carte).
- Le mode simple répond à « je peux y aller où aujourd'hui ? » : risque, pentes > 30°, bulletin en clair, Vérifier et Trouver.

## Bêta et pages humaines (v33)
- Liens d'invitation `/guide`, `/pote`, `/club`, `/annelise`, `/anne-lise`, `/chloe`, `/daniel` (dossiers en minuscules uniquement ; 404.html renvoie /Daniel, /Chloé… vers la version minuscule sans accent), `/caf` (diffusion au CAF), `/daniel` (et `/Daniel`) → `beta.html?g=…` (questionnaire « avant », mot de Léo), bouton « Votre avis » → `avis.html` (« après », e-mail en fin, ton contributeur). Voir docs/beta.md.
- `apropos.html` : « Qui sommes-nous » (Léo, projet perso, pas une entreprise) et 20 questions fréquentes en FR/EN/DE (assets/apropos.js).
- Photo de Léo : `assets/leo.jpg` (facultative, la page s'en passe si absente).

## Audit du 20/12/2026 (v33)
- Jamais deux chemins qui ne diffèrent que par la casse : le point « depot-statique » de la vérification échoue sinon (il contrôle aussi `node --check`, les liens internes et la liste de `sw.js`).
- Bandeau de fraîcheur (`Common.fraicheur`) sur la carte et le bulletin : hors connexion, ou pas de bulletin français du jour → « vérifiez le bulletin officiel ».
- Robots : écritures JSON atomiques (`ecrire_json`) dans bra.py et europe.py.
- GitHub Pages n'accepte pas d'en-têtes HTTP personnalisés (_headers inutile). Le dépôt est public : rien de secret dans les fichiers, les clés sont dans les secrets GitHub.
