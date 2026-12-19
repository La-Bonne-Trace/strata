# Signalements de terrain : mise en place

La page `signaler.html` envoie chaque observation à un outil de formulaires. Le robot (`robot/signalements.py`, toutes les 30 minutes) lit les réponses, garde celles qui sont validées ou qui viennent d'un guide ou d'un pisteur de confiance, retire les périmées et publie `signalements.json`. La carte (calque « Signalements ») et la page bulletin (« Derniers signalements de terrain ») lisent ce fichier. Sans `signalements.json`, rien ne s'affiche.

Le fournisseur se choisit dans `assets/signaler-config.json`, clé `provider` :

| provider | Envoi | Lecture par le robot | Quand l'utiliser |
| --- | --- | --- | --- |
| `formbricks` (par défaut) | Directement depuis la page, sans clé | API de gestion, clé dans le secret `FORMBRICKS_API_KEY` | Solution retenue : entreprise berlinoise, logiciel libre, hébergé à Francfort, offre gratuite de 250 réponses par mois |
| `google` | Google Form | Feuille publiée en CSV | Solution de rechange |
| `email` | E-mail à `team@labonnetrace.fr` | Rien n'est publié automatiquement | Tant que rien n'est configuré |

Tant que le fournisseur choisi n'est pas complet (valeurs `REMPLACER`), la page propose d'envoyer l'observation par e-mail ou de la copier.

## Formbricks (recommandé), environ 20 minutes

1. Crée un compte sur https://app.formbricks.com avec l'adresse du projet (team@labonnetrace.fr). Vérifie que l'hébergement est bien dans l'Union européenne.
2. Crée un sondage de type « Link survey » nommé « Signalements », avec 11 questions de type « Free text » (texte libre), **toutes facultatives** sauf `type`, `lat`, `lon`.
3. Pour chaque question, ouvre les réglages avancés et mets comme identifiant (Question ID), **avant de publier** (il ne se modifie plus ensuite) :
   `type`, `lat`, `lon`, `date`, `role`, `pseudo`, `texte`, `details`, `photo`, `code`, `langue`.
   Le titre affiché n'a pas d'importance : personne ne voit ce sondage, la page du site le remplit.
4. Publie le sondage.
5. Récupère deux identifiants et colle-les dans `assets/signaler-config.json` (section `formbricks`) :
   - `surveyId` : dans l'adresse du sondage, `.../surveys/<surveyId>/...` ;
   - `environmentId` : dans l'adresse, `.../environments/<environmentId>/...` (environnement « production »).
   Ces deux valeurs sont publiques : elles servent seulement à envoyer une réponse.
6. Crée une clé d'API (réglages de l'organisation, « API Keys ») avec accès en lecture à l'environnement de production. Dans GitHub : Settings > Secrets and variables > Actions > New repository secret, nom `FORMBRICKS_API_KEY`. **Ne colle jamais cette clé dans une conversation ni dans le code.**
7. Ajoute le secret `SIGNAL_CODES` : la liste des codes donnés aux guides et pisteurs de confiance, séparés par des virgules (par exemple `PISTE-VT-4821, GUIDE-BEL-7310`). Un code par personne, 4 caractères au moins, à changer si quelqu'un quitte le réseau. Le code n'est jamais publié.
8. Copie `robot/workflow-signalements.yml` dans `.github/workflows/signalements.yml`, puis lance-le une fois à la main (onglet Actions, « Signalements de terrain », Run workflow). Le journal doit dire `publies: 0` ou plus, sans erreur.
9. Fais un essai depuis `signaler.html` : la réponse doit apparaître dans Formbricks.

À vérifier au premier essai (non testé depuis ici) : si l'envoi échoue (message « L'envoi a échoué »), ouvre la console du navigateur. Une erreur 404 ou 400 indique un mauvais `surveyId` ou `environmentId`, ou un sondage qui n'accepte pas les réponses par l'API : dans ce cas, passe le sondage en type « Website & App » et réessaie.

## Modération

Dans Formbricks, sur chaque réponse, ajoute une étiquette (tag) :

| Étiquette | Effet |
| --- | --- |
| `valide` | Publiée au passage suivant du robot (30 minutes au plus) |
| `refuse` | Jamais publiée |
| `confiance` | Publiée sans relecture et marquée « de confiance », seulement si le rôle est guide ou pisteur |
| aucune | En attente, non publiée |

Les guides et pisteurs qui saisissent un code présent dans `SIGNAL_CODES` sont publiés sans attendre. Un pratiquant n'est jamais publié sans relecture, même avec un code.

Durée de vie avant disparition automatique : avalanche 7 jours, signes d'alarme 3, vent 2, test de stabilité 5, qualité de la neige 3, fermeture ou déclenchement préventif 2 ; en été, glacier 30, sérac 14, chutes de pierres 14, itinéraire impraticable 30.

Le robot retire aussi les adresses e-mail et numéros de téléphone écrits dans les textes, et n'accepte que des liens photo en `https://`.

## Types d'été

Désactivés par défaut. Pour les ouvrir au public : `"ete": true` dans `assets/signaler-config.json`. Pour les essayer avant : `signaler.html?ete=1`.

## Solution de rechange : Google Form

1. `"provider": "google"` dans `assets/signaler-config.json`.
2. Crée un Google Form avec 11 questions « Réponse courte » (les mêmes noms que ci-dessus). Avec « Obtenir le lien prérempli », relève les identifiants `entry.XXXX` de chaque question et colle-les dans `google.entries`. L'adresse d'envoi est celle du formulaire en remplaçant `/viewform` par `/formResponse`.
3. Dans la feuille liée, ajoute deux colonnes : `statut` (valide / refuse) et `confiance` (oui).
4. Fichier > Partager > Publier sur le Web > la feuille des réponses, au format CSV. Colle l'adresse dans `google.csv` (ou dans le secret `SIGNAL_CSV_URL`).

## Retirer un signalement

Étiquette `refuse` dans Formbricks (ou `refuse` dans la colonne `statut`) : il disparaît au passage suivant du robot. Les demandes arrivent à team@labonnetrace.fr.
