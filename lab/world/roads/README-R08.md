# WL08 — Extension R08 Sud-Est
Statut : candidat de spike ; qualification algorithmique ciblée, validation navigateur non réalisée.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R07 : b4b1f27b503e38cd0b598ce41a49b263e30abb10.
## Réseau interne
36 destinations (4 M, 29 V, 3 P), GA 9, FL 13, SC 5, NC 9, IND-04 0. 52 nœuds, 61 segments (RP 4, RS 48, CH 3, LM-L 6, LM-M 0), 12 ports, 2 carrefours. 37 liaisons terrestres sélectionnées et 12 accès portuaires. Traversées locales candidates Greenville NC–Elizabeth City (16,4924 BB), Tallahassee–Savannah (23,0217 BB), Tampa–Panama City (39,8121 BB), Fort Myers–Key West (51,4782 BB), Miami–West Palm Beach (52,8110 BB), Miami–Fort Myers (23,7697 BB). Sinuosités maximales RP 1, RS 1,0024, CH 1. Deux coins candidats conservés. Six écarts de densité : Tallahassee 2 (cible 3–6), Jacksonville, Tampa, Key West et Vero Beach 1 (cible 2–4), Fort Myers 5 (cible 2–4). Écarts conservés, sans liaison artificielle.
## Raccordements
R01–R08, R02–R08, R03–R08, R04–R08, R06–R08 : aucun candidat terrestre direct admissible. R05–R08 : 2 routes sur 5 candidates, Mobile–Pensacola et Dothan–Columbus (RS). R07–R08 : 2 routes sur 8 candidates, Johnson City–Asheville et Chattanooga–Greenville SC (RS). Deux portions par route, frontière matérialisée. Pas de nouvelle LM-M ni RP interrégionale retenue. R09 non générée.
## Bilan
277 destinations, 425 nœuds, 541 segments (RP 46, RS 386, CH 87, LM-L 21, LM-M 1), graphe candidat connexe ; 265/277 degrés conformes, dont 30/36 R08. Les six écarts antérieurs demeurent. Préservation des 29 référentiels R01–R07.
## Qualification
Six des sept tests R08 exécutés en V8 avec assertions équivalentes (corpus, géométrie, connexité, intersections, degrés, visibilité). Le septième contrôle, reproductibilité, a été fractionné : comparaison exacte des trois nouveaux référentiels non vides et vérification de l'absence de candidats et de segments pour les cinq paires vides, sans comparaison octet pour octet de leurs métadonnées. Des paires antérieures sans segment ont été représentées par tableaux vides pour respecter les limites de l'environnement. Les tests antérieurs n'ont pas été rejoués dans cette étape. Pas de certification des 59 tests cumulés. CLI explicite avec protection des corrections et contrôle des réseaux précédents, non exécuté sur système de fichiers. L'écriture multi-fichiers n'est pas transactionnelle.
Réserves : le vide entre surfaces vectorielles n'est pas une preuve de présence d'eau. Les six traversées R08, les traversées antérieures et la LM-M R04 doivent être confirmées sur la texture. Aucun tracé terrestre indirect exhaustif recherché. Validation navigateur, texture, relief, fluidité, démarrage du World Lab et suite globale en attente. Aucun changement géométrie/destinations/textures, main ou Jira.
```powershell
node --test tests/world-roads-r01.test.mjs tests/world-roads-r02.test.mjs tests/world-roads-r03.test.mjs tests/world-roads-r04.test.mjs tests/world-roads-r05.test.mjs tests/world-roads-r06.test.mjs tests/world-roads-r07.test.mjs tests/world-roads-r08.test.mjs
node lab/world/roads/cli-r08.mjs --check
```
