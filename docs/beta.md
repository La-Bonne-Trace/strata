# Bêta : questionnaires avant / après

- Liens d'invitation : `labonnetrace.fr/guide`, `/pote`, `/club`, `/annelise`, `/anne-lise`, `/chloe`, `/caf`, `/daniel`. Dossiers en minuscules SEULEMENT (Windows et macOS confondent Daniel/daniel) : 404.html renvoie les majuscules et accents vers la bonne adresse (dossiers du même nom, qui renvoient vers `beta.html?g=<nom>`).
  Pour un nouveau groupe : copier un de ces dossiers, le renommer, et remplacer le nom dans les deux `beta.html?g=…`.
- `beta.html` : mot de Léo (photo `assets/leo.jpg`, facultative) + questionnaire « avant ». Ensuite, le site.
- Bouton « Votre avis » (toutes les pages) → `avis.html` : questionnaire « après », e-mail facultatif en fin, en mode contributeur.
- Un identifiant de testeur anonyme (`lbt-tid`, gardé sur le téléphone) relie « avant » et « après ».
- Formulaires affichés par le site (`assets/beta.js`), dans la langue du visiteur. Réponses envoyées à Formbricks (formule gratuite Hobby, 250 réponses par mois), valeurs en libellés français.
- Mise en place : secret GitHub `FORMBRICKS_API_KEY`, puis Actions > « Questionnaires bêta » > Run workflow avec l'Environment ID.
  Le robot crée « Bêta — avant » et « Bêta — après » et écrit `assets/beta-config.json`. Journal : `robot/beta/journal.md`.
- Sans `assets/beta-config.json` : les réponses partent par e-mail prérempli à team@labonnetrace.fr.
