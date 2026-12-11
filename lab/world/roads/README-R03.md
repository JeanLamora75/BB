# WL08 — Extension R03 Sud-Ouest
Statut : candidat de spike ; qualification algorithmique réussie, navigateur non qualifié.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R02 : 1e4a6c8654124d0be8a09df6fa7339962af4a551.
## Réseau
20 destinations (2 M, 12 V, 6 P), AZ 9, NM 11, IND-02 0. 23 segments internes (RP 1, RS 16, CH 6), tous terrestres. 20 nœuds, aucun port/carrefour technique. Sinuosités maximales RP/RS/CH : 1, aucun coin candidat au lissage. Pas de données relief/biomes exploitables dans pilot.mjs.
## Raccordements
R01–R03 : aucun candidat direct admissible avec la recherche actuelle (rayon 150 BB, contraintes des surfaces et absence de nouvelles intersections non consolidées). Réserve : ne prouve pas l'impossibilité d'un tracé non direct. Aucun franchissement artificiel.
R02–R03 : 3 routes sur 17 candidates directes, St George–Flagstaff (RS), Durango–Santa Fe (RS), St George–Page (CH), chacune coupée en deux portions de même catégorie. Aucune RP retenue selon les contraintes du générateur. Les cibles interrégionales restent souples. Réseau global connexe via R02.
## Bilan
81 destinations, 132 nœuds, 160 segments (RP 18, RS 100, CH 35, LM-L 7, LM-M 0). 76/81 degrés conformes ; 20/20 pour R03. Les 5 écarts R01 sont conservés.
Les six référentiels sont reproductibles ; les fichiers R01, R02 et R01-R02 sont préservés. Affichage dynamique sur trois régions et portions interrégionales ; réseau masqué par défaut. CLI explicite R03, protection des corrections, contrôle des trois référentiels antérieurs. Précontrôle des écritures, pas de transaction multi-fichiers.
## Tests
24/24 cas ciblés (9 R01, 8 R02, 7 R03) exécutés en V8 avec assertions équivalentes et DOM simulé ; pas de lancement node:test ni E2E réel. Géométrie, intersections, connexité, ancrages, reproductibilité, visibilité, degrés et non-régression des référentiels contrôlés.
Réserves : navigateur réel, texture, relief graphique, fluidité, suites globales et CLI sur système de fichiers non qualifiés. Aucun changement géométrie/destinations/textures, main ou Jira. Aucune extension R04.
```powershell
node --test tests/world-roads-r01.test.mjs tests/world-roads-r02.test.mjs tests/world-roads-r03.test.mjs
node lab/world/roads/cli-r03.mjs --check
```
