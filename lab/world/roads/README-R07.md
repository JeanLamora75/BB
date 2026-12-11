# WL08 — Extension R07 Centre-Est
Statut : candidat de spike ; qualification algorithmique ciblée, validation navigateur non réalisée.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R06 : fb544a67efe597be652dd6bdf59fc523562ce947.
## Réseau interne
35 destinations (5 M, 23 V, 7 P), IA 8, MO 8, AR 6, KY 5, TN 8. 44 nœuds, 54 segments (RP 1, RS 40, CH 10, LM-L 3, LM-M 0), 6 ports, aucun carrefour technique. 42 liaisons terrestres sélectionnées et 6 accès portuaires. Traversées locales candidates Jonesboro–Memphis (12,1655 BB), Des Moines–Kirksville (8,0554 BB), Columbia–Rolla (7,8102 BB). Sinuosités maximales RP 1, RS 1,0030, CH 1,0049. 3 coins candidats, aucune coupe admissible. Tous les degrés R07 conformes.
## Raccordements
R01–R07, R02–R07, R03–R07 : aucun candidat terrestre direct admissible. R04–R07 : 4 routes sur 26 candidates directes, Lincoln–Des Moines (RP), Tulsa–Springfield (RS), Omaha–Des Moines (RS), Sioux Falls–Spencer (CH). R05–R07 : 3 routes sur 31 candidates, Tupelo–Memphis (RS), Monroe–Russellville (RS), Huntsville–Lawrenceburg (CH). R06–R07 : 3 routes sur 36 candidates, Cincinnati–Frankfort (RS), Rochester–Dubuque (RS), Portsmouth–Pikeville (CH). Deux portions par route, frontière matérialisée. Pas de nouvelle LM-M. Les passages vers les régions ultérieures restent inactifs.
## Bilan
241 destinations, 369 nœuds, 472 segments (RP 42, RS 330, CH 84, LM-L 15, LM-M 1), graphe candidat connexe ; 235/241 degrés conformes. Les cinq écarts R01 et Toledo R06 restent inchangés. Les 22 référentiels R01–R06 sont préservés.
## Qualification
7/7 nouveaux tests R07 exécutés en V8 avec assertions équivalentes ; les trois nouveaux référentiels sans segment ont été vérifiés à l'identique séparément. 7/7 contrôles d'affichage R01–R06 rejoués avec DOM simulé, après correction de deux omissions de variables dans le harnais de simulation (pas de changement applicatif associé). Les 38 autres contrôles antérieurs avaient été réussis lors de R06 ; la tentative de relance intégrale a atteint la limite de durée de l'environnement. Ne pas assimiler ces résultats à 52 tests rejoués dans cette étape. Des référentiels sans segment antérieurs ont été représentés par des tableaux vides lors des contrôles ciblés. Audit indépendant des nouveaux segments et intersections, connexité, reproductibilité, visibilité, degrés.
CLI R07 explicite, précontrôle corrections protégées, aucune transaction multi-fichiers ; exécution sur système de fichiers à vérifier.
Réserves : les traversées locales et la LM-M R04 doivent être confirmées sur la texture ; le vide entre surfaces vectorielles n'est pas une preuve de présence d'eau. Aucun tracé terrestre indirect exhaustif recherché. Validation navigateur, texture, relief, fluidité et suite globale en attente. Aucun changement géométrie/destinations/textures, main ou Jira. Aucune génération R08.
```powershell
node --test tests/world-roads-r01.test.mjs tests/world-roads-r02.test.mjs tests/world-roads-r03.test.mjs tests/world-roads-r04.test.mjs tests/world-roads-r05.test.mjs tests/world-roads-r06.test.mjs tests/world-roads-r07.test.mjs
node lab/world/roads/cli-r07.mjs --check
```
