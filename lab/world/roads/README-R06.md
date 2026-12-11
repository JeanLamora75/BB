# WL08 — Extension R06 Grands Lacs
Statut : candidat de spike ; qualification algorithmique, validation navigateur non réalisée.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R05 : a8c8d795f46fc2169e02c5bb2c5590e056250d8a.
## Réseau interne
45 destinations (6 M, 29 V, 10 P), MN 10, WI 6, MI 9, IL 8, IN 5, OH 7, IND-01 0. 62 nœuds, 80 segments (RP 9, RS 59, CH 10, LM-L 2, LM-M 0), 4 ports, 4 carrefours. 58 liaisons terrestres sélectionnées et 4 accès portuaires. Traversées locales candidates Milwaukee–South Bend (41,1461 BB), Chicago–Evansville (69,5845 BB). Sinuosités maximales RP 1,1304, RS 1,0405, CH 1. 13 coins candidats, aucune coupe admissible. Toledo : degré 5, cible 2–4 ; écart conservé.
## Raccordements
R01–R06, R02–R06, R03–R06 et R05–R06 : aucun candidat terrestre direct admissible. R04–R06 : 2 routes sur 23 candidates directes, Fargo–Mankato (RS, 55,7584 BB), Grand Forks–Alexandria (CH, 38,0789 BB). Deux portions par route, frontière matérialisée. Pas de nouvelle LM-M, aucune RP interrégionale retenue. Les passages vers les régions ultérieures restent inactifs.
## Bilan
206 destinations, 315 nœuds, 398 segments (RP 39, RS 278, CH 68, LM-L 12, LM-M 1), graphe candidat connexe ; 200/206 degrés conformes. Les cinq écarts R01 restent inchangés, auxquels s'ajoute Toledo. 44/45 destinations R06 dans les cibles. Les seize référentiels R01–R05 sont préservés.
## Qualification
45/45 cas ciblés (9+8+7+7+7+7) exécutés en V8 avec assertions équivalentes et DOM simulé ; pas de lancement node:test ni E2E réel. Audit indépendant des segments et intersections, connexité, reproductibilité, visibilité, degrés et non-régression. Des référentiels interrégionaux déjà vérifiés sans segments ont été représentés par des tableaux vides lors des contrôles de visibilité et de génération R06, pour respecter la limite du connecteur ; les six nouveaux référentiels ont été contrôlés à partir de leur contenu réel.
CLI R06 explicite, précontrôle corrections protégées, aucune transaction multi-fichiers ; exécution sur système de fichiers à vérifier.
Réserves : les traversées locales et la LM-M R04 doivent être confirmées sur la texture ; le vide entre surfaces vectorielles n'est pas une preuve de présence d'eau. Aucun tracé terrestre indirect exhaustif recherché. Validation navigateur, texture, relief, fluidité et suite globale en attente. Aucun changement géométrie/destinations/textures, main ou Jira. Aucune génération R07.
```powershell
node --test tests/world-roads-r01.test.mjs tests/world-roads-r02.test.mjs tests/world-roads-r03.test.mjs tests/world-roads-r04.test.mjs tests/world-roads-r05.test.mjs tests/world-roads-r06.test.mjs
node lab/world/roads/cli-r06.mjs --check
```
