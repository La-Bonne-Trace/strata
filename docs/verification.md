# Vérification hebdomadaire

Chaque lundi matin, un robot ouvre le site comme un visiteur et passe la check-list `robot/verif/checklist.yaml`. S'il trouve un problème, il ouvre (ou met à jour) un ticket GitHub « Vérification hebdo : X problèmes » avec le rapport. Quand tout redevient vert, il ferme le ticket.

## Ce qui est vérifié

- Les données : bulletins français et européens mis à jour depuis moins de 26 h en saison, dernier passage du robot réussi.
- Les pages : carte, bulletins (France, Suisse, Autriche), météo, Vérifier avec la trace d'exemple, Trouver, Sortie, Apprendre, Aide.
- L'anglais, l'allemand, le mobile, l'ouverture hors ligne.
- Les calques bêta, dès qu'ils sont publiés (avant, le point est « sauté »).
- Les liens vers Météo-France, le SLF et avalanche.report.
- Les textes : jamais « sûre » ni « safe » sauf dans une phrase qui le nie, jamais « kiffe ».

## Lire le rapport

| État | Sens |
| --- | --- |
| ✅ OK | Le point passe. |
| ❌ Échec | Bug à corriger. « grave » = à traiter avant tout le reste. |
| ⚠️ Avertissement | Souvent un service externe injoignable pendant le test (« réseau en cause »), ou des données anciennes hors saison. À surveiller, pas forcément un bug. |
| ⏭ Sauté | Fonction pas encore publiée, ou vérification impossible à cet endroit. |

## Enrichir la check-list

La check-list grandit avec le site. Trois règles :

1. **Un bug corrigé = un point qui l'aurait vu.** Quand un testeur, un retour ou un ticket signale un bug, on ajoute un point qui échoue tant que le bug est là, puis on corrige.
2. **Chaque nouvelle fonction arrive avec ses points.** Pas de mise en ligne sans au moins un point qui vérifie qu'elle s'ouvre et qu'elle affiche quelque chose de juste.
3. **On ne supprime pas un point qui gêne.** Un point qui échoue à tort se corrige (texte attendu, délai) ; s'il devient inutile, on le retire en notant pourquoi dans le commit.

Pour ajouter un point, copier un point existant du même type dans `robot/verif/checklist.yaml`, changer `id` (jamais réutilisé), `titre`, `page` et les paramètres, et renseigner `origine` (par exemple « bug signalé par un testeur, janvier 2027 »).

Types disponibles :

| Type | Vérifie | Paramètres |
| --- | --- | --- |
| `chargement` | La page s'ouvre sans erreur JavaScript | `attendre` (sélecteur facultatif) |
| `element` | Un élément existe et contient le bon texte | `selecteur`, `texte` (expression régulière), `texte_interdit`, `langue`, `optionnel` |
| `etapes` | Un parcours : cliquer, attendre, lire, compter | `etapes` : `clic`, `clic_si_present`, `attendre`, `texte: [sélecteur, motif]`, `compte: [sélecteur, minimum]` ; `delai_ms` |
| `fraicheur` | Une date dans un fichier de données est récente | `fichier`, `champ`, `max_heures` |
| `lien` | Une adresse externe répond | `url` |
| `mots_interdits` | Les textes affichés respectent les règles éditoriales | `pages`, `toujours_interdit`, `interdit_sauf_negation`, `negations` |
| `hors_ligne` | La page s'ouvre sans réseau après une première visite | — |
| `github_actions` | Le dernier passage d'un workflow a réussi | `workflow` (nom affiché), `max_heures` |

Communs à tous : `gravite` (grave, moyen, mineur), `ecran` (ordinateur ou mobile), `attente_ms` (délai après chargement, 2500 par défaut).

## Lancer à la main

- Sur GitHub : onglet Actions, « Vérification hebdo », Run workflow (on peut changer l'adresse du site).
- Sur un ordinateur :

```
pip install playwright pyyaml
python -m playwright install chromium
python robot/verif/verifier.py --url https://labonnetrace.fr
python robot/verif/verifier.py --points bulletin-suisse,anglais   # quelques points seulement
```

Le rapport est écrit dans `robot/verif/sortie/rapport.md` (dossier à ne pas commiter), avec une capture d'écran de chaque échec.

## Mise en route

Copier `robot/workflow-verif.yml` dans `.github/workflows/verif.yml`. Aucun secret à ajouter : le robot utilise le jeton fourni par GitHub. Tant que labonnetrace.fr ne répond pas, le script vérifie automatiquement l'adresse GitHub Pages de repli.
