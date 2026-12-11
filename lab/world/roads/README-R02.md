# WL08 — Extension R02 Rocheuses
Statut : candidat de spike ; qualification algorithmique réussie, validation navigateur non réalisée.

## Périmètre
Extension autorisée à R02, sans certification navigateur de R01. Source de géométrie inchangée : a8efb747d7aa7751bfdcca2298045280b4a53a1a ; point de reprise R01 : 7b026cc09d0c33bc181de92ab7fef36c409801f0. 33 destinations (5 M, 16 V, 12 P). Aucun changement main/Jira, aucune autre région générée.

## Résultat R02
37 liaisons terrestres sélectionnées + 2 accès portuaires ; 48 segments élémentaires (RP 4, RS 29, CH 14, LM-L 1, LM-M 0), 42 nœuds, 2 ports, 1 carrefour. Toutes les destinations sont accessibles. Sinuosités maximales RP 1,0000, RS 1,0687, CH 1,0091. Les 6 coins candidats au lissage sont conservés (aucune coupe admissible). Pas de données de relief/biomes exploitables dans pilot.mjs.
La liaison locale Lewiston–Salmon franchit une discontinuité de la géométrie BB ; elle est nécessaire dans le graphe régional autonome, mais pas nécessairement dans le graphe global après raccordement. À contrôler sur la vraie texture avant validation. Les 33 degrés sont dans leur cible après raccordement ; Boise passe de 1 à 3.

## R01–R02
4 liaisons directes retenues sur 8 candidates compatibles : Seattle–Boise (RP, 101,3579 BB), Kennewick–Lewiston (RS, 24,1868 BB), Elko–Boise (RS, 47,0193 BB), Ely–Salt Lake City (CH, 74,4817 BB). Chacune est scindée à la frontière en deux portions de même catégorie (8 segments) avec identité de route commune et un nœud technique. Pas d'intersection implicite ni de modification des graphes régionaux persistés. Sélection déterministe : rayon expérimental 150 BB, 1 RP, 2 RS, 1 CH, plafonds de degrés et absence de croisements. Les autres passages candidats (notamment R03) ne sont pas activés.
Graphe commun : 61 destinations, 109 nœuds, 131 segments (RP 17, RS 80, CH 27, LM-L 7). Les 5 écarts de densité de R01 restent inchangés ; 56/61 destinations dans les cibles. Les routes de liaison sont enregistrées séparément dans R01-R02.mjs.

## Réalisation
Générateur R01 paramétré pour R02, sans changement du résultat R01 ; référentiels R02 et R01-R02 indépendants. Couche SVG filtrée selon regionIds, affichage monde sans doublon, zoom et visibilité existants ; candidat toujours masqué au chargement. CLI R02 : contrôle et écriture volontaire ; refuse d'écraser ajouts/corrections/exclusions protégés. Les deux fichiers sont précontrôlés, puis écrits séparément (pas de transaction multi-fichiers). Vérifier et versionner ensemble.

## Qualification
17/17 cas ciblés (9 R01 + 8 R02 et interrégional) exécutés en V8 avec assertions équivalentes et DOM simulé ; pas d'exécution node:test ni E2E réel. Contrôle géométrique des segments et des intersections, connexité commune, filtrage, reproductibilité des trois référentiels ; R01 reste identique.
Réserves : les modules du runtime World Lab et le serveur des textures restent à qualifier, ainsi que l'aspect visuel, la fluidité, la non-régression globale et le CLI sur système de fichiers. Pas de certification navigateur, ni de conclusion sur les obstacles uniquement graphiques. Les passages candidats et la traversée Lewiston–Salmon doivent être revus lors de la validation graphique.

Commandes depuis la racine :
```powershell
node --test tests/world-roads-r01.test.mjs tests/world-roads-r02.test.mjs
node lab/world/roads/cli-r01.mjs --check
node lab/world/roads/cli-r02.mjs --check
```
