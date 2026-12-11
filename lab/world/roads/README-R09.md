# WL08 — Extension R09 Atlantique central
Statut : candidat de spike ; qualification algorithmique ciblée, validation navigateur non réalisée.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R08 : e108e43cd5eb2f90e2784e4edfb87c2d22e9eb7f.
## Réseau interne
21 destinations (6 M, 12 V, 3 P), VA 5, WV 3, MD 3, DE 1, NJ 1, PA 8, IND-03 0. 38 nœuds, 50 segments (RP 10, RS 36, CH 3, LM-L 1), 2 ports, 6 carrefours. 28 liaisons terrestres sélectionnées et 2 accès portuaires. Traversée candidate Dover–Atlantic City (48,5489 BB). Sinuosités maximales RP 1,0185, RS 1,2402, CH 1. 15 coins conservés. Dover degré 1, cible 3–6. Newport News passe de 1 à 3 après raccordement.
## Raccordements
R01–R09 à R05–R09 : aucun candidat terrestre direct admissible. R06–R09 : 4 routes sur 35 candidates, Columbus–Charleston (RP), Cleveland–Erie (RS), Cleveland–Pittsburgh (RS), Marietta–Charleston (CH). R07–R09 : 2 routes sur 9 candidates, Johnson City–Roanoke et Knoxville–Bluefield (RS). R08–R09 : 3 routes sur 17 candidates, Greenville NC–Newport News et Raleigh–Newport News (RS), Greensboro–South Hill (CH). Deux portions par route. Aucune nouvelle LM-M. R10 non générée.
## Bilan
298 destinations, 472 nœuds, 609 segments (RP 58, RS 434, CH 94, LM-L 22, LM-M 1), graphe candidat connexe ; 285/298 degrés conformes dont 20/21 R09. Treize écarts : 12 antérieurs et Dover. Préservation des 37 référentiels R01–R08.
## Qualification
Six tests R09 exécutés avec assertions équivalentes dans V8, en deux lots (corpus, géométrie, connexité, intersections, degrés, visibilité). Reproductibilité vérifiée séparément : égalité JSON intégrale des neuf nouveaux référentiels, dont les huit paires. Pour respecter la limite du connecteur, les réseaux internes antérieurs sont lus dans leurs fichiers réels et les raccordements antérieurs sont représentés par leur projection utile (identifiants, coordonnées, extrémités, catégories et routes, extraites des fichiers réels) ; paires vides représentées par tableaux vides. Les tests antérieurs n'ont pas été rejoués dans cette étape. Pas de certification des 66 tests cumulés ni de lancement node:test. CLI explicite avec protection des corrections, non exécuté sur système de fichiers ; écriture multi-fichiers non transactionnelle.
Réserves : la traversée R09 et les traversées antérieures doivent être confirmées sur texture ; le vide entre surfaces vectorielles n'est pas une preuve de présence d'eau. Aucun tracé terrestre indirect exhaustif recherché. Validation navigateur, texture, relief, fluidité, démarrage du World Lab et suite globale en attente. Aucun changement géométrie/destinations/textures, main ou Jira.
```powershell
node --test tests/world-roads-r01.test.mjs tests/world-roads-r02.test.mjs tests/world-roads-r03.test.mjs tests/world-roads-r04.test.mjs tests/world-roads-r05.test.mjs tests/world-roads-r06.test.mjs tests/world-roads-r07.test.mjs tests/world-roads-r08.test.mjs tests/world-roads-r09.test.mjs
node lab/world/roads/cli-r09.mjs --check
```
