# TAC01 — Contrat fonctionnel du référentiel tactique de Roughby

Date : 2026-12-18 — John, Product Manager BMAD 6.12.4. Arbitrages validés par BB.
Statut : validé pour transmission à Winston. Les valeurs comportementales constituent une base à équilibrer, pas un moteur déjà implémenté.

## 1. Objet et périmètre

Compléter l'écran Composition (COMP01–COMP04) par un référentiel commun de dix tactiques prédéfinies, utilisables par toutes les races, avec des placements personnalisables et des explications traduites. Conserver une seule composition active offensive (réception à l'engagement) et une seule défensive (engagement vers l'adversaire) par club. Distinguer modèle de placement, affectation des joueurs et consignes de jeu. Aucun changement de tactique automatique en cours de jeu. Le moteur, les règles de remplacement et l'équilibrage par simulation ne sont pas développés dans TAC01.

## 2. Catalogue fonctionnel

| ID permanent | Type | Nom FR | Objectif / description | Points forts | Points faibles |
|---|---|---|---|---|---|
| off_balanced | Offensive | Attaque équilibrée | S'adapter aux opportunités de progression | Polyvalence, soutien | Pas de spécialisation |
| off_axial | Offensive | Attaque axiale | Concentrer la puissance au centre | Cohésion, protection du porteur | Risque d'enlisement |
| off_left | Offensive | Attaque latérale gauche | Favoriser la progression à gauche | Concentration locale, débordement | Prévisibilité |
| off_right | Offensive | Attaque latérale droite | Favoriser la progression à droite | Concentration locale, débordement | Prévisibilité |
| off_spread | Offensive | Attaque déployée | Exploiter les espaces, la mobilité et la passe | Largeur, mobilité | Isolement des joueurs |
| def_wall | Défensive | Rempart | Couvrir toute la largeur pour limiter les percées | Contrôle des couloirs | Réactivité collective réduite |
| def_boat | Défensive | Bateau | Tenir le centre et inviter l'adversaire vers les ailes | Concentration et réaction | Vulnérabilité aux débordements |
| def_anchor | Défensive | Ancre | Contrôler le centre et protéger les joueurs clés | Cohésion, protection | Couloirs exposés |
| def_chevron | Défensive | Chevron | Ralentir l'adversaire par plusieurs lignes de couverture | Profondeur, couverture | Pression limitée |
| def_deep | Défensive | Défense profonde | Prévenir les échappées et protéger l'en-but | Couverture arrière | Terrain concédé |

Ces modèles sont des propositions originales adaptées à Roughby, et non une transcription de formations officielles d'un autre jeu.

## 3. Positions initiales

Coordonnées écran (c,r), indexées à zéro : c = 0..14 de gauche à droite, r = 0..12 de la ligne médiane vers l'en-but. Le moteur conserve la convention COMP01 : x = 12-r, y = c, cell = 26*c+12-r. Pas de nouvelle convention d'orientation. Le tableau énumère les colonnes occupées pour chaque ligne r ; les autres lignes restent vides.

| ID | Positions (r : c) | Centre ligne médiane | Aile gauche | Aile droite |
|---|---|---:|---:|---:|
| off_balanced | 0:5,7,9 ; 2:2,5,9,12 ; 4:4,10 ; 7:7 ; 8:8 | 3 | 1 | 1 |
| off_axial | 0:4,5,7,9,10 ; 2:5,7,9 ; 4:6,8 ; 7:7 | 5 | 0 | 0 |
| off_left | 0:4,5,7,9 ; 1:4,6 ; 2:1,3 ; 4:5 ; 5:8 ; 8:7 | 4 | 2 | 0 |
| off_right | 0:5,7,9,10 ; 1:8,10 ; 2:11,13 ; 4:9 ; 5:6 ; 8:7 | 4 | 0 | 2 |
| off_spread | 0:4,7,10 ; 2:1,4,10,13 ; 4:2,12 ; 6:7 ; 8:7 | 3 | 2 | 2 |
| def_wall | 0:5,7,9 ; 2:1,5,9,13 ; 4:3,6,8,11 | 3 | 2 | 2 |
| def_boat | 0:5,7,9 ; 2:4,6,8,10 ; 4:5,9 ; 6:6,8 | 3 | 0 | 0 |
| def_anchor | 0:5,7,9 ; 1:4,10 ; 3:4,6,8,10 ; 5:6,8 | 3 | 0 | 0 |
| def_chevron | 0:5,7,9 ; 2:2,12 ; 3:4,10 ; 4:6,8 ; 6:3,11 | 3 | 2 | 2 |
| def_deep | 0:5,7,9 ; 2:2,5,9,12 ; 4:4,10 ; 8:6,8 | 3 | 1 | 1 |

Vérification géométrique effectuée sur les dix listes : chacune a onze cases distinctes dans le demi-terrain, au moins trois positions r=0 et c=4..10, au plus deux en c<4 et au plus deux en c>10. Miroir gauche/droite : c'=14-c. Ce contrôle est indépendant du moteur ; TAC04 devra tester le véritable validateur.

### Profils fonctionnels recommandés

Première ligne : force et armure ; soutien physique : force et blocage ; soutien mobile : mouvement et agilité ; récupérateur : agilité et maîtrise du ballon ; receveur : vitesse et réception ; couverture arrière : mobilité et capacité d'intervention. Ils sont des recommandations, non des restrictions de poste. La ligne r=0 privilégie la première ligne ; le soutien central privilégie les profils physiques, le soutien latéral les profils mobiles/receveurs ; les placements les plus reculés favorisent un récupérateur en offensive et la couverture en défensive. Toute absence de profil idéal doit accepter un autre joueur admissible. Winston établira la correspondance avec les postes réels et une affectation déterministe sans nouveau tirage.

## 4. Paramètres comportementaux

Échelle ordinale 0–100 : intensité relative d'une intention, jamais probabilité, bonus de statistique ou obligation d'action. Le moteur devra tenir compte du contexte, des caractéristiques, des règles et des actions légales. La signification opérationnelle et les arbitrages entre paramètres feront l'objet d'un contrat moteur ultérieur.

| Clé proposée | Sens |
|---|---|
| aggression | Recherche du contact |
| risk | Acceptation des actions risquées |
| width | Utilisation des couloirs |
| depth | Éloignement de la ligne d'engagement |
| protection | Protection du porteur ou des joueurs clés |
| passing | Préférence pour la passe |
| pressure | Recherche du porteur adverse |
| marking | Suivi des adversaires |
| tempo | Vitesse de progression recherchée |
| cohesion | Maintien du collectif |

| Paramètre | off_balanced | off_axial | off_left / off_right | off_spread |
|---|---:|---:|---:|---:|
| aggression | 50 | 85 | 65 | 30 |
| risk | 50 | 30 | 55 | 70 |
| width | 50 | 20 | 70 | 95 |
| depth | 50 | 30 | 40 | 60 |
| protection | 70 | 90 | 75 | 50 |
| passing | 50 | 15 | 40 | 85 |
| pressure | 50 | 75 | 65 | 35 |
| marking | 50 | 80 | 60 | 25 |
| tempo | 50 | 30 | 65 | 85 |
| cohesion | 70 | 95 | 75 | 45 |

| Paramètre | def_wall | def_boat | def_anchor | def_chevron | def_deep |
|---|---:|---:|---:|---:|---:|
| aggression | 40 | 65 | 70 | 30 | 25 |
| risk | 20 | 45 | 30 | 25 | 15 |
| width | 90 | 35 | 30 | 80 | 65 |
| depth | 65 | 50 | 30 | 75 | 95 |
| protection | 65 | 70 | 90 | 70 | 80 |
| passing | N/A | N/A | N/A | N/A | N/A |
| pressure | 50 | 80 | 75 | 55 | 25 |
| marking | 60 | 75 | 85 | 40 | 30 |
| tempo | 40 | 65 | 50 | 55 | 30 |
| cohesion | 85 | 80 | 90 | 85 | 75 |

Préférence latérale explicite : gauche pour off_left, droite pour off_right, pas d'aile imposée pour les autres. Le paramètre passing est non applicable en défense et ne doit pas être interprété comme zéro obligatoire en cas de récupération du ballon ; le moteur définira plus tard les contextes d'application. La tactique sélectionnée reste celle de l'engagement, conformément à COMP01.

## 5. Données et localisation

Un fichier JSON de référence commun, sans nouvelle table, porte les définitions : ID stable, mode, positions, profils recommandés, identifiant de stratégie et paramètres techniques. TAC02 fixe son chemin, son schéma et ses validations ; envisager une administration par Data Studio sans l'imposer à cette livraison. Les joueurs ne sont jamais inscrits dans ce catalogue.

Les fichiers de langue existants constituent l'unique source des libellés affichés : pour chaque ID, les clés stables (exemple : tactics.def_wall.name, description, objective, strengths, weaknesses, recommendedFor) sont présentes dans toutes les langues prises en charge. La description, l'objectif, les forces et les faiblesses des dix entrées sont définis au §2 ; les recommandations de profil s'appuient sur le §3. La traduction des libellés génériques d'interface et de paramètres est également requise. Aucun texte de traduction n'est interprété par le moteur ; utiliser uniquement les identifiants et paramètres structurés. Pas de chaînes localisées codées en dur dans le référentiel.

## 6. Composition et cycle de vie

- Réutiliser uniquement bb_game.clubs.lineup : deux configurations indépendantes, une offensive et une défensive ; chacune mémorise la référence à la tactique, ses titulaires avec leurs cases réelles et ses remplaçants dans l'ordre de priorité par poste déjà défini par COMP01–COMP04. TAC02 vérifie la structure actuellement implémentée et définit une évolution JSONB rétrocompatible. Ni nouvelle colonne, ni nouvelle table.
- Le manager sélectionne un modèle compatible avec l'onglet. Il peut l'appliquer à son effectif, voir ses objectifs et limites, puis modifier les affectations et les placements par glisser-déposer. Les positions réellement sauvegardées ne dépendent plus d'une modification du modèle de placement. La sélection des modèles ne doit pas modifier l'ordre des remplaçants sans nécessité explicite liée à la titularisation.
- La modification manuelle des positions conserve l'identifiant et les intentions de la tactique ; indiquer la personnalisation à l'écran. Ne pas traiter une permutation de joueurs comme une nouvelle stratégie.
- Autoriser les états d'édition transitoires incomplets. Visualiser les cases autorisées, les contraintes d'engagement et d'ailes, et expliquer les refus. Permutation, retour au banc et alternative accessible restent possibles. Sauvegarde refusée si non conforme ; autorité serveur et contrôle de préparation de match selon COMP01. Un client modifié ne peut contourner la validation d'appartenance, de doublons, d'effectif ou de placement.
- Les clubs déjà existants gardent leurs sélections, coordonnées et priorités de remplacement. Identifier une référence par défaut compatible (équilibrée en offensive, Rempart en défensive) sans déplacer aucun titulaire et sans remplacer un choix déjà renseigné. La création et le traitement des effectifs incomplets restent compatibles avec COMP01 ; les détails des algorithmes et adaptations d'indisponibilités relèvent de TAC02. La préparation du match ne réécrit pas les préférences sauvegardées.
- Ne pas développer ici les décisions de jeu, règles de remplacement du moteur ni nouveaux écrans non concernés. L'édition Data Studio est une évolution envisageable, à arbitrer séparément.

## 7. Critères d'acceptation

1. Dix modèles distincts, cinq par mode, conformes à validateSetup à effectif complet ; le miroir latéral est exact.
2. Chaque modèle expose un ID durable, un mode, des coordonnées et des profils fonctionnels ainsi que ses paramètres dans les bornes prévues (N/A pour la passe en défense).
3. Toutes les clés de localisation existent pour chaque langue prise en charge ; changer de langue ne modifie aucun ID, placement ou paramètre technique.
4. Le choix du modèle et la personnalisation sont visibles et persistent après reconnexion, indépendamment dans chaque onglet.
5. Les positions invalides, joueurs dupliqués ou étrangers et sauvegardes incomplètes incompatibles avec les règles sont refusés côté serveur. Les états transitoires restent éditables.
6. La personnalisation conserve les consignes ; une mise à jour des coordonnées de référence ne déplace pas les joueurs déjà sauvegardés.
7. Les compositions existantes, priorités de banc, contraintes d'effectif réduit, indisponibilités et sécurité COMP01–COMP04 ne régressent pas.
8. Aucun ajout de table ou colonne ; aucune règle de décision du moteur implémentée par TAC04.
9. Les valeurs initiales sont identifiées comme non équilibrées par simulation ; le futur moteur respectera les règles du jeu et n'utilisera jamais les libellés traduits pour ses décisions.

## 8. Transmission BMAD

COMP05 reste réservé à TEA (qualification de Composition), conformément à COMP01. Série distincte validée :
- TAC01 — John : présent contrat fonctionnel.
- TAC02 — Winston : schéma du catalogue, persistance, compatibilité, localisation, profils par poste, préparation de l'interface moteur et validations.
- TAC03 — Sally : UX du sélecteur, explications, personnalisation et contraintes visuelles ; cohérence avec Effectif et Composition.
- TAC04 — Amelia : développement, traductions, persistance, contrôles et tests après validation des contrats ; pas de décisions ni de remplacement du moteur.
- TAC05 — TEA : qualification des tactiques et non-régression.

Références : docs/architecture/club/comp01-lineup-architecture-contract.md ; docs/ux/club/comp02-lineup-ux-contract.md ; server/persistence/migrations/004-club-lineup.sql. Contrôle géométrique des modèles uniquement au stade TAC01. Aucune modification du code ou de Jira par John.
