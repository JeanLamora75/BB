# WL08 — Extension R10 Nord-Est
Statut : candidat de spike ; qualification algorithmique ciblée, validation navigateur non réalisée.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R09 : 9253bc8d4a3ef4daa6718da154908816537e70bb.
## Réseau interne
27 destinations (7 M, 12 V, 8 P), NY 11, VT 3, NH 2, ME 7, MA 2, CT 1, RI 1. 42 nœuds, 53 segments (RP 11, RS 29, CH 10, LM-L 3), 6 ports, 4 carrefours. 33 liaisons terrestres sélectionnées et 6 accès portuaires. Traversées locales candidates Nantucket–Tiverton (8,6023 BB), Buffalo–Rochester (9,4868 BB), Watertown–Oneonta (22,4722 BB). Sinuosités maximales RP 1,1109, RS 1,0685, CH 1. Neuf coins conservés. Boston degré 2 (cible 3–6), Buffalo degré 1 (cible 2–4).
## Raccordements
R01–R10 à R08–R10 : aucun candidat terrestre direct admissible. R09–R10 : deux routes sur 15 candidates, Scranton–New York (RS, 36,1364 BB), Williamsport–Poughkeepsie (RS, 73,7631 BB). Deux portions par route. New York degré 5, Poughkeepsie degré 4. Aucune nouvelle LM-M. R11 et R12 non générées.
## Bilan continental
325 destinations, 516 nœuds, 666 segments (RP 69, RS 467, CH 104, LM-L 25, LM-M 1), graphe candidat connexe ; 310/325 degrés conformes dont 25/27 R10. Quinze écarts : 13 antérieurs plus Boston et Buffalo. Préservation des 46 référentiels R01–R09.
## Qualification
Six tests R10 exécutés avec assertions équivalentes dans V8 (corpus, géométrie, connexité, intersections, degrés, visibilité). Reproductibilité vérifiée séparément : égalité JSON intégrale du réseau interne R10 et de R09–R10 ; huit paires restantes confirmées vides au recalcul et dans les fichiers distants, sans comparaison intégrale de leurs métadonnées. Pour respecter la limite du connecteur, les réseaux internes antérieurs sont lus dans leurs fichiers réels et les raccordements antérieurs représentés par leur projection utile (identifiants, coordonnées, extrémités, catégories et routes, extraites des fichiers réels) ; paires vides représentées par tableaux vides. Les tests antérieurs n'ont pas été rejoués dans cette étape. Pas de certification des 73 tests cumulés ni de lancement node:test. CLI explicite avec protection des corrections, non exécuté sur système de fichiers ; écriture multi-fichiers non transactionnelle.
Réserves : les traversées R10 et antérieures doivent être confirmées sur texture ; le vide entre surfaces vectorielles n'est pas une preuve de présence d'eau. Aucun tracé terrestre indirect exhaustif recherché. Validation navigateur, texture, relief, fluidité, démarrage du World Lab et suite globale en attente. Aucun changement géométrie/destinations/textures, main ou Jira.
```powershell
$tests = Get-ChildItem tests/world-roads-r*.test.mjs | ForEach-Object FullName
node --test $tests
node lab/world/roads/cli-r10.mjs --check
```
