# Morphologie des races — PL07.1

Source unique : `data/references/races.json`, schemaVersion 1 conservée (extension du catalogue interne, validation stricte mise à jour). Les identifiants historiques restent stables. Chaque race contient morphology.male et morphology.female, chacun avec height_cm et weight_kg (min, mean, max). Entiers positifs, ordre min ≤ mean ≤ max.

Data Studio : Catalogue → Races. Choisir la race, modifier les valeurs, enregistrer. L'API locale GET /api/races retourne le catalogue et sa révision SHA-256 ; PUT /api/races/:id exige le jeton de session, la révision et la morphologie complète. Écriture temporaire synchronisée puis renommage dans le même répertoire. Les sauvegardes concurrentes dans le processus sont sérialisées ; une révision obsolète est refusée. Les modifications locales du fichier sont à versionner séparément si elles doivent être partagées.

## Contrat et preuves prévues
- D01–D06, D11–D15 : structure et 48 valeurs, test initial.
- D07–D10 : paramètres disponibles, aucun algorithme de génération dans ce lot.
- D16–D19 : aucun changement SQL ou joueur ; validation stricte du catalogue, pas de limites ajoutées à la saisie manuelle.
- D20 : éditeur bilingue et persistance, tests Chromium et service.

Qualification distante : workflow shared-references-qualification, job morphology et jobs de non-régression. Les tests de sauvegarde navigateur utilisent exclusivement le checkout CI et restaurent le fichier ; les tests unitaires utilisent un répertoire temporaire. La qualification ne vaut pas validation visuelle humaine. Aucun import, aucune migration.
