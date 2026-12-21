# Vérification hebdomadaire — 2026-12-21

Site vérifié : https://labonnetrace.fr/

**34 OK · 1 échec(s) dont 0 grave(s) · 1 avertissement(s) · 1 sauté(s)**

| État | Gravité | Point | Détail |
| --- | --- | --- | --- |
| ❌ Échec | mineur | En mode simple, Vérifier donne le résumé sans le profil (`mode-simple-verifier`) | délai dépassé : Page.wait_for_selector: Timeout 40000ms exceeded. (capture : echec-mode-simple-verifier.png) |
| ⚠️ Avertissement | grave | Trouver va au bout d'une recherche réelle (Pontcharra, 1 h de route) (`trouver-recherche`) | message d'erreur affiché : Camptocamp ne répond pas pour le moment. Réessayez dans une minute. — réseau en cause : https://api.camptocamp.org/routes (capture : echec-trouver-recherche.png) |
| ⏭ Sauté | mineur | Le calque « Signalements » est proposé quand il y a des signalements (`calque-signalements`) | pas encore publié (élément absent) |
| ✅ OK | grave | Les bulletins français ont été mis à jour il y a moins de 26 h (`donnees-france-fraiches`) | 2026-12-20T18:58 (il y a 12 h) |
| ✅ OK | grave | Les bulletins européens ont été mis à jour il y a moins de 26 h (`donnees-europe-fraiches`) | 2026-12-21T07:34 (il y a -1 h) |
| ✅ OK | grave | Le dernier lancement du robot GitHub Actions a réussi (`robot-actions`) | réussi il y a 1 h |
| ✅ OK | grave | La carte s'ouvre sans erreur et affiche le panneau (`carte-chargement`) | Où skier aujourd'hui ? Avalanche, météo, neige : tout au même endroit.  Gratuit. |
| ✅ OK | grave | La carte s'ouvre sur mobile sans erreur (`carte-mobile`) | Où skier aujourd'hui ? Avalanche, météo, neige : tout au même endroit.  Gratuit. |
| ✅ OK | grave | Un massif français affiche son niveau de risque sur la carte (`carte-massif-francais`) | 3  Aujourd'hui  Maurienne  Marqué au-dessus de 1900 m, limité en dessous  ×  Où  |
| ✅ OK | grave | Le bulletin d'un massif français affiche un niveau (`bulletin-france`) | Risque 3 · Marqué au-dessus de 1900 m |
| ✅ OK | grave | Le bulletin d'une région suisse affiche un niveau (`bulletin-suisse`) | Risque 3+ · Marqué |
| ✅ OK | grave | Vérifier analyse la trace d'exemple et affiche un résultat (`verifier-exemple`) | 4 étape(s) passée(s) |
| ✅ OK | grave | Dépôt sain : pas de collision de casse, JavaScript valide, pas de lien mort, cache hors ligne complet (`depot-statique`) | 1045 fichiers contrôlés |
| ✅ OK | grave | Aucun texte affiché ne dit qu'une pente est « sûre » (hors phrase qui le nie), ni « kiffe » (`mots-interdits`) | 11 pages relues |
| ✅ OK | moyen | Le dernier passage du robot est récent (`robot-passage`) | 2026-12-21T07:33 (il y a -1 h) |
| ✅ OK | moyen | Le bulletin d'une région autrichienne (Tyrol) affiche un niveau (`bulletin-autriche`) | Risque 3 · Marqué au-dessus de 2200 m |
| ✅ OK | moyen | La météo d'une région étrangère se charge (pas « indisponible ») (`meteo-europe`) | 🌥️ Nuageux · rafales 29 km/h · 0 °C vers 1600 m (8 h–14 h, modèle) |
| ✅ OK | moyen | La page Trouver s'ouvre avec son formulaire (`trouver`) | Trouver des sorties |
| ✅ OK | moyen | En mode simple, l'interrupteur et le bouton d'avis sont là, les calques bêta sont masqués (`mode-simple`) | 4 étape(s) passée(s) |
| ✅ OK | moyen | La page bêta (lien /guide) affiche le mot de Léo et le questionnaire « avant » (`beta-avant`) | 2 étape(s) passée(s) |
| ✅ OK | moyen | La page « Votre avis » affiche le questionnaire « après » (`avis-apres`) | 1 étape(s) passée(s) |
| ✅ OK | moyen | La page Sortie de groupe s'ouvre avec son formulaire (`sortie`) | Sortie en groupe |
| ✅ OK | moyen | Apprendre liste au moins 6 modules (`apprendre-modules`) | 1 étape(s) passée(s) |
| ✅ OK | moyen | La carte en anglais est bien en anglais (`anglais`) | Where to ski today? Avalanche danger, weather and snow in one place.  Free. Offi |
| ✅ OK | moyen | La carte en allemand est bien en allemand (`allemand`) | Wo heute auf Tour? Lawinengefahr, Wetter und Schnee an einem Ort.  Kostenlos. Of |
| ✅ OK | moyen | Le bulletin bavarois s'affiche en allemand (original ou traduction signalée) (`baviere-allemand`) | Veröffentlicht So., 20. Dez. 17:00 Uhr Dienst Lawinenwarndienst Bayern Sprache D |
| ✅ OK | moyen | Après une première visite, la carte s'ouvre encore sans réseau (service worker) (`hors-ligne`) | page servie sans réseau |
| ✅ OK | mineur | En mode avancé, Vérifier montre le profil de la trace (`mode-avance-verifier`) | 4 étape(s) passée(s) |
| ✅ OK | mineur | Le bouton flottant « Une suggestion ? » est présent hors de la carte (`bouton-flottant`) | 1 étape(s) passée(s) |
| ✅ OK | mineur | La page « Qui sommes-nous » affiche le texte de Léo et au moins 15 questions fréquentes (`apropos-faq`) | 2 étape(s) passée(s) |
| ✅ OK | mineur | Un module d'Apprendre s'ouvre et son quiz est présent (`apprendre-quiz`) | 2 étape(s) passée(s) |
| ✅ OK | mineur | L'aide s'ouvre avec le glossaire et les mentions légales (`aide`) | 2 étape(s) passée(s) |
| ✅ OK | mineur | Le bulletin suisse en allemand s'ouvre sur mobile (`bulletin-allemand-mobile`) | Stufe 3+ · Erheblich |
| ✅ OK | mineur | Le calque « Terrain avalancheux » (bêta) est proposé là où il est calculé (`calque-terrain`) | Terrain avalancheuxBêta |
| ✅ OK | mineur | Le site des bulletins de Météo-France répond (`lien-meteofrance`) | HTTP 200 |
| ✅ OK | mineur | Le site du SLF (bulletin suisse) répond (`lien-slf`) | HTTP 200 |
| ✅ OK | mineur | avalanche.report (Tyrol, Haut-Adige, Trentin) répond (`lien-avalanche-report`) | HTTP 200 |

Un avertissement « réseau en cause » signale un service externe injoignable pendant le test, pas forcément un bug du site.
Check-list : robot/verif/checklist.yaml. Pour l'enrichir : docs/verification.md.
