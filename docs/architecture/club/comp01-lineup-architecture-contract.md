# COMP01 — Contrat architectural Composition et Tactique
Date : 2026-12-18 — Winston, BMAD 6.12.4 — Arbitrages validés.

## Périmètre
Une configuration active par club, avec deux compositions indépendantes : offensive (équipe recevant le ballon à l'engagement) et défensive (équipe engageant vers l'adversaire). Chaque configuration associe titulaires, placements et remplaçants. Aucun changement de tactique automatique lors d'un changement de possession en cours de jeu.

## Persistance
Migration additive proposée : server/persistence/migrations/004-club-lineup.sql. Ajouter uniquement lineup jsonb à bb_game.clubs. Aucune nouvelle table, aucune colonne joueur, aucune réécriture des migrations historiques. Initialiser les valeurs manquantes sans écraser les configurations existantes.
Structure illustrative (effectif incomplet, UUID fictifs) :
```json
{"offensive":{"starters":[{"player_id":"uuid-01","cell":116}],"substitutes":["uuid-02"]},"defensive":{"starters":[{"player_id":"uuid-02","cell":116}],"substitutes":["uuid-01"]}}
```
Les UUID sont ceux de public.players, rattachés par club_id. Les deux configurations peuvent sélectionner des titulaires différents. Aucun doublon dans une configuration, aucun joueur étranger au club. Les remplaçants couvrent les joueurs non titulaires. Les données joueur ne sont pas dupliquées.

## Terrain et UX
Le moteur définit WIDTH=26, HEIGHT=15, cell(x,y)=26*y+x. Stockage canonique dans le demi-terrain gauche (x=0..12, y=0..14). L'écran Composition affiche exclusivement le demi-terrain du club, vertical, 15 colonnes et 13 lignes, en-but en bas, ligne médiane en haut, attaque vers le haut. Conversion proposée : colonne écran=y, ligne écran=12-x, indices à partir de zéro ; inverse x=12-ligne, y=colonne. Au match, adapter au côté physique ; rotation 180 degrés proposée pour le côté droit (x'=25-x, y'=14-y), à vérifier avec la convention du moteur avant intégration. Aucun champ d'orientation supplémentaire.
Deux onglets indépendants, offensive et défensive. Glisser-déposer obligatoire : banc vers terrain, terrain vers terrain, permutation de deux joueurs, terrain vers banc. Une interaction invalide ne doit pas produire de sauvegarde invalide ; permettre les états transitoires d'édition et expliquer les contraintes. Prévoir une alternative accessible au glisser-déposer. Sally définit la présentation graphique.
Réutiliser validateSetup de src/match/rules.ts : min(11, disponibles), cases uniques, demi-terrain propre, min(3, titulaires) sur ligne centrale (x=12 côté canonique, y=4..10), maximum deux joueurs par aile (y<4 et y>10). Validation serveur autoritaire.

## Initialisation et cycle de vie
Créer automatiquement deux configurations valides dans la transaction de finalisation du club, après génération des joueurs. Pour les clubs existants, initialiser les configurations manquantes sans nouveau tirage, sans modification des ressources ni écrasement des choix. Sélection initiale et formations déterministes, critères de classement à préciser avant implémentation ; aucune obligation de différencier les deux sélections si l'effectif ne le justifie.
Recrutement : ajout aux remplaçants des deux configurations (sous réserve des règles d'effectif). Départ : retrait des deux configurations et remise en conformité si nécessaire. Blessure temporaire : conserver la préférence du manager. Préparation du match : remplacer les indisponibles par des remplaçants disponibles, adapter le nombre de titulaires et rétablir un placement valide si nécessaire, sans écrire dans lineup. Changement de poste : aucun déplacement automatique. Aucun événement de match ne doit écraser la tactique sauvegardée.

## API et sécurité
Routes proposées GET et PUT /api/club/lineup. Identité issue de la session ; vérifier propriété du club, UUID, rattachement, structure, doublons, exhaustivité et placements. Écriture atomique et protection contre modifications concurrentes (précondition de version de représentation, sans nouvelle colonne). Respecter les restrictions d'écriture existantes et la finalisation sécurisée du club. Une modification offensive ne doit pas écraser la défensive, et inversement.

## Intégration moteur
Sélectionner la configuration selon le receveur de chaque engagement (début, touchdown, seconde mi-temps). Adapter orientation physique et indisponibilités, puis convertir UUID en identifiants numériques du roster de match pour Placement {id:number,cell:number}. Ne pas persister ces identifiants temporaires. Vérifier la correspondance avec l'ordre réel du roster. L'intégration au match ne suppose pas que l'ensemble du moteur soit déjà relié à l'application.

## Critères d'acceptation
AC01 zéro nouvelle table ; AC02 un seul champ ; AC03 nouveaux clubs initialisés ; AC04 clubs existants initialisés sans écrasement ; AC05 indépendance des configurations ; AC06 persistance après reconnexion ; AC07 refus des placements illégaux ; AC08 refus des joueurs étrangers ; AC09 conversion graphique et adaptation au côté physique testées ; AC10 indisponibilités sans écrasement ; AC11 non-régression création du club ; AC12 compatibilité Placement ; AC13 demi-terrain vertical en-but bas ; AC14 glisser-déposer dans les deux onglets, permutations et retours au banc ; AC15 protection contre écrasement concurrent.

## Suites
COMP02 Sally : UX et maquettes. COMP03 Amelia : migration, persistance, API. COMP04 Amelia : écran Composition. COMP05 TEA : qualification.
Points techniques à confirmer avant implémentation : convention exacte de rotation du moteur, critères de sélection initiale, mécanisme de réparation des formations et intégration au lanceur de migrations. Audit statique GitHub uniquement, pas de test ni interrogation PostgreSQL réelle.
Références : server/persistence/migrations/001-auth.sql, 003-club-initialization.sql ; src/index.ts ; src/match/rules.ts ; src/match/drive.ts ; docs/architecture/club/club02-club-creation-architecture-contract.md.
