# WL08 — Extension R05 Golfe du Mexique
Statut : candidat de spike ; qualification algorithmique, validation navigateur non réalisée.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R04 : 0788fa442021105e283f1f3b34f0c76ba6d559d8.
## Réseau interne
40 destinations (4 M, 31 V, 5 P), TX 21, LA 7, MS 7, AL 5. 65 nœuds, 83 segments (RP 7, RS 66, CH 8, LM-L 2, LM-M 0), 4 ports, 5 carrefours. 51 liaisons terrestres sélectionnées et 4 accès portuaires. Traversées locales candidates New Orleans–Natchez (13,4164 BB), Dallas–Waco (43,9318 BB). Sinuosités maximales RP 1,0314, RS 1,1331, CH 1,2471. 20 coins candidats, aucune coupe admissible. Tous les degrés R05 conformes.
## Raccordements
R01–R05, R02–R05, R03–R05 : aucun candidat terrestre direct admissible. R04–R05 : 3 routes sur 21 candidates directes, Ardmore–Texarkana (RS, 15,6205 BB), Ardmore–Dallas (RS, 25,0728 BB), Ardmore–Paris (CH, 34,7131 BB). Deux portions par route, frontière matérialisée. Ardmore passe de 1 à 4 connexions, sans changer le référentiel R04 interne. Pas de nouvelle LM-M, aucune RP interrégionale retenue. Les passages vers les régions ultérieures restent inactifs.
## Bilan
161 destinations, 251 nœuds, 314 segments (RP 30, RS 217, CH 56, LM-L 10, LM-M 1), graphe candidat connexe ; 156/161 degrés conformes. Les cinq écarts R01 restent inchangés. Les onze référentiels R01–R04 sont préservés.
## Qualification
38/38 cas ciblés (9+8+7+7+7) exécutés en V8 avec assertions équivalentes et DOM simulé ; pas de lancement node:test ni E2E réel. Audit indépendant des segments et intersections, connexité, reproductibilité, visibilité, degrés et non-régression. Les trois référentiels R05 sans segments ont été représentés par des tableaux vides lors des tests de visibilité, après contrôle de leurs données réelles lors de la reproductibilité.
CLI R05 explicite, précontrôle corrections protégées, aucune transaction multi-fichiers ; exécution sur système de fichiers à vérifier.
Réserves : les traversées locales et la LM-M R04 doivent être confirmées sur la texture ; le vide entre surfaces vectorielles n'est pas une preuve de présence d'eau. Aucun tracé terrestre indirect exhaustif recherché. Validation navigateur, texture, relief, fluidité et suite globale en attente. Aucun changement géométrie/destinations/textures, main ou Jira. Aucune génération R06.
```powershell
node --test tests/world-roads-r01.test.mjs tests/world-roads-r02.test.mjs tests/world-roads-r03.test.mjs tests/world-roads-r04.test.mjs tests/world-roads-r05.test.mjs
node lab/world/roads/cli-r05.mjs --check
```
