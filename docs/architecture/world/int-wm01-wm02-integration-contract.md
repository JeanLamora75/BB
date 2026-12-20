# BB — Contrat d’intégration World Map (INT-WM01 / INT-WM02)

Date : 2026-12-17. Responsable architecture : Winston. Statut : contrat de migration autorisé pour publication ; implémentation et qualification à réaliser. BMAD 6.12.4.

## Objectif et périmètre
Promouvoir la carte V3 en premier écran officiel de BB, sans réécriture, sans nouveau gameplay et sans duplication du moteur ou de l’interface. Le World Lab reste un banc de test. La carte standard V3 et les routes restent activées par défaut ; le rendu Legacy reste un secours. Les défis, équipes et scénarios pilotes ne constituent pas une progression réelle.

## Arborescence cible
- app/world/index.html, app.mjs, wm-da05-header.mjs, styles/ : interface officielle unique.
- src/world/index.ts : API publique explicite ; conserver camera.ts, density.ts, navigation.ts, repository.ts, simulation.ts et les huit modules presentation/ existants.
- assets/world/ et data/world/ : conserver les structures et ressources existantes.
- scripts/world/runtime/ : compilation, serveur et outils routiers ; conserver scripts/world/v3/package/ et catalogues/.
- lab/world/ : entrée de test légère réutilisant l’interface officielle ; expériences isolées.
- tests/ : conserver les tests routiers existants ; dist/ généré, non versionné.

## Dépendances et décisions
Migrer depuis lab/world/ les onze fichiers directement référencés : index.html, app.mjs, wm-da05-header.mjs et les huit CSS style.css, wm-da04-runtime.css, wm-da04-panels.css, wm-da04-theme.css, wm-da05-world.css, wm-da05-assembly.css, wm-da05-finish.css, wm-da05-polish.css. Conserver ordre CSS et noms historiques. Adapter href vers styles/ et les URL CSS ../../assets/world/ vers ../../../assets/world/. Vérifier les dépendances transitives et les références externes avant déplacement ou suppression. Les imports ../../dist/world/ et ../../data/world/ restent possibles depuis app/world/.
Adapter serve-pc.mjs : entrée officielle, compatibilité Lab, routes de ressources et liste d’autorisation strictes. Ne pas élargir arbitrairement l’accès aux fichiers. Préserver les contrôles de chemin, manifeste et tuiles V3. Conserver assets/world/cartography/runtime/v3/qualified-c05/, v3-experimental.json, installateur et exclusions gitignore ; aucun renommage du paquet local. Conserver manifeste et fonds Legacy, marqueurs partagés et réseaux data/world/networks/legacy/. Ne pas promouvoir P2/T2.
Conserver build:world, build général et actualisation de présentation dans Test-BB-World-Lab-Portable.bat, y compris fonctionnement portable précompilé. Ne pas versionner dist ou ressources locales.
Isoler createPilotScenario et les sélecteurs de scénarios S01/S03/S05/S07/S09 dans le mode Lab ou un adaptateur de démonstration explicite. Navigation dépend actuellement de WorldSimulation : introduire uniquement la séparation nécessaire, sans inventer état réel du club, voyage, progression ou intégration match. Si l’état réel manque, l’indiquer et neutraliser les actions non disponibles ; ne pas présenter une simulation comme réelle.
API src/world/index.ts : exports explicites et non conflictuels ; ne pas modifier inutilement src/index.ts ou les autres modules.

## Exécution et garde-fous
Branche temporaire proposée integration/world-production depuis main actualisé ; aucun merge main avant qualification et accord utilisateur. Amelia : INT-WM03 migration interface, 04 API, 05 serveur/build/lanceur, 06 séparation jeu/Lab, 07 nettoyage sélectif. Vérifier les dépendances indirectes des expérimentations et scripts historiques avant toute suppression ; conserver les preuves BMAD et ressources dont l’usage reste incertain. Aucun Jira, aucune modification hors périmètre. Checkpoint technique synthétique avec commits, décisions, résultats réels et réserves. INT-WM08 : qualification indépendante ultérieure ; ne pas activer un autre agent sans autorisation.

## Critères d’acceptation
| ID | Critère |
|---|---|
| AC01 | Interface officielle dans app/world/ |
| AC02 | Un seul moteur World |
| AC03 | Une seule interface cartographique maintenue |
| AC04 | V3 et routes activées par défaut |
| AC05 | Aucune régression graphique |
| AC06 | Lanceur Windows sans manipulation supplémentaire |
| AC07 | Scénarios simulés identifiables et isolables |
| AC08 | Données locales et gitignore préservés |
| AC09 | Garanties d’intégrité V3 maintenues |
| AC10 | Restrictions P2/T2 inchangées |
| AC11 | Aucune régression des autres modules BB |
| AC12 | Tests indispensables concluants |

Contrôles minimaux : build World et compatibilité build général, tests routiers existants, accès aux ressources autorisées et refus des chemins interdits, démarrage officiel et Lab, défaut V3/routes et secours Legacy. Vérification visuelle et lanceur Windows sur environnement réel si indisponible : réserver explicitement AC05/AC06, ne pas les déclarer validés. Pas de rejeu redondant.
 
## État des preuves
INT-WM01 : dépendances principales et huit CSS examinées en lecture seule ; inventaire transitif des scripts historiques et expérimentations non exhaustif. INT-WM02 : architecture définie. Aucun test ni migration exécuté à ce stade. Références : lab/world/app.mjs, lab/world/index.html, src/world/navigation.ts, src/world/simulation.ts, scripts/world/runtime/serve-pc.mjs, package.json, .gitignore et lanceur Windows.


## Complément fonctionnel — ouverture et accessibilité de la World Map

Date : 2026-12-20. Responsable produit : John. Exigences validées par le porteur du projet ; implémentation et recette non vérifiées. Ce complément étend le contrat de migration sans remettre en cause ses décisions architecturales.

| ID | Exigence fonctionnelle |
|---|---|
| WM-F01 | À chaque ouverture de l’écran World Map depuis la navigation du jeu, centrer automatiquement la carte sur la position réelle actuelle de l’équipe, et non systématiquement sur son club d’origine. |
| WM-F02 | Afficher les lieux de la localité dans laquelle se trouve actuellement l’équipe. |
| WM-F03 | Autoriser un voyage uniquement vers un lieu directement connecté au lieu occupé par l’équipe, selon le réseau existant. |
| WM-F04 | Interdire tout voyage direct vers un lieu non directement connecté, même si une succession de connexions permet de l’atteindre. |
| WM-F05 | Après chaque arrivée effective, actualiser la position de référence et recalculer les destinations directement accessibles. |
| WM-F06 | Conserver la carte V3, le réseau et les mécanismes de déplacement existants ; ne pas introduire de nouvelles règles de coût, durée ou fatigue dans ce périmètre. |

L’accessibilité est déterminée par la position réelle de l’équipe et non par le lieu simplement consulté sur la carte. Si cette position n’est pas disponible, appliquer le garde-fou existant : ne pas substituer une position simulée présentée comme réelle.

### Recette fonctionnelle attendue
- Ouvrir la carte avec une équipe située hors de son club d’origine : vérifier le centrage et les lieux de sa localité actuelle.
- Depuis A, avec des connexions A–B et B–C mais sans connexion A–C, vérifier que B est une destination autorisée et C une destination directe interdite.
- Après une arrivée effective en B, vérifier que les destinations accessibles sont recalculées depuis B.

### Points UX restant à arbitrer
Visibilité ou masquage des lieux non accessibles, représentation des marqueurs et connexions, contenu et disposition du panneau contextuel, niveau de zoom et recentrage après arrivée. Ces propositions ne constituent pas encore des exigences validées.


### État d'implémentation au 20 décembre 2026

- WM-F01 : raccordement à la position réelle via les API authentifiées ; cadrage initial ×3 provisoire, recette visuelle non réalisée.
- WM-F02 : partiel ; position et destinations régionales affichées, contenu des lieux de la localité non validé.
- WM-F03 : calcul des voisins sur les segments existants, respect du sens de circulation, arrêt à la première destination ; affichage informatif. Jonctions, ports et nœuds de géométrie traversables.
- WM-F04 et WM-F05 : non implémentés côté métier. Service de voyage réel non identifié dans les fichiers examinés ; voyages désactivés, aucune téléportation ni simulation substituée.
- WM-F06 : ressources V3, données routières et règles de coût, durée et fatigue inchangées.
- Validation : cinq cas synthétiques réussis sur la fonction extraite ; aucun build ni test d'intégration exécuté.
- Commits : d21ce9193af3e0c7df10177eec76cfc6cb6a48e4, d4c1130c330b4200b518145a029d97975af6c7e6, 37133726a3f6978bd2e3a9ba32d93330ee2a609b.
- Qualification globale incomplète : WM-F01 à WM-F06 ne sont pas intégralement livrées.


## Complément fonctionnel — Voyages V1

Date : 2026-12-20. Responsable produit : John. Règles validées par le porteur du projet ; conception technique, implémentation et recette à réaliser. Ce nouveau périmètre étend WM-F06, dont la restriction sur les coûts et la fatigue concernait uniquement le lot précédent. Les réserves de qualification WM-F01 à WM-F06 restent inchangées.

| ID | Règle fonctionnelle |
|---|---|
| VOY-01 | Autoriser un voyage uniquement vers un lieu directement connecté à la position réelle de l’équipe, selon le réseau existant. |
| VOY-02 | Administrer un seul événement générique Voyage dans le Data Studio. Les rencontres et incidents sont des issues de ses résolutions, pas des événements de voyage distincts. |
| VOY-03 | Déclencher cet événement à 100 % pour chaque voyage accepté, sans carence entre voyages. |
| VOY-04 | Appliquer une perte fixe de trésorerie du club, configurable dans le Data Studio, indépendante de la distance. |
| VOY-05 | Appliquer une augmentation fixe de fatigue, configurable dans le Data Studio, indépendante de la distance. |
| VOY-06 | Appliquer la fatigue de voyage à chaque joueur de l’effectif. |
| VOY-07 | Plafonner la fatigue individuelle à 100. |
| VOY-08 | Ne pas refuser un voyage au motif de la fatigue d’un joueur. Cette règle spécifique au voyage ne modifie pas les règles d’entraînement. |
| VOY-09 | Permettre une issue normale sans incident, ou une rencontre, un incident ou une bonne surprise, selon les résolutions et probabilités configurées. |
| VOY-10 | Permettre des résolutions automatiques et interactives ; un choix du manager peut conduire à une résolution existante. |
| VOY-11 | Suspendre le voyage en attente de la décision du manager lors d’une issue interactive. |
| VOY-12 | Finaliser l’arrivée immédiatement après résolution, actualiser la position réelle et recalculer les destinations accessibles. |
| VOY-13 | Aucun temps de déplacement, compte à rebours ou délai après résolution. |
| VOY-14 | Administrer les coûts, la fatigue, les probabilités, les effets et les résolutions dans le Data Studio, sans valeur d’équilibrage codée en dur. |
| VOY-15 | Réutiliser et étendre si nécessaire le moteur générique d’événements, de déclencheurs, de conditions, de résolutions et d’effets existant. Ne pas créer de moteur parallèle. |

### Cycle fonctionnel cible

Validation du trajet et des ressources, débit du coût systématique au départ, résolution de l’événement Voyage, attente éventuelle d’un choix interactif, application de la fatigue systématique à la fin, arrivée immédiate. Un trajet sans incident ou à résolution automatique ne comporte aucun délai.

### Garde-fous et conception technique à confirmer

- Contrôler côté serveur la connexion directe, la trésorerie et l’état du voyage ; refuser une trésorerie insuffisante sans modifier les ressources ni la position.
- Persister une résolution interactive en attente, y compris après déconnexion ; empêcher les doubles débits, doubles résolutions et nouveaux voyages concurrents.
- Garantir une issue interactive réalisable et contrôler l’éligibilité des choix. Les restrictions sur les autres activités pendant une suspension restent à arbitrer.
- Pistes techniques à instruire : déclencheur travel, cible collective de l’effectif, choix associés aux résolutions existantes. Les noms techniques, le modèle de persistance et les transactions restent du ressort de la conception technique.
- Les valeurs initiales de coût, fatigue et probabilités restent à définir dans le Data Studio. Les exemples chiffrés discutés ne sont pas contractuels. Aucune proportionnalité à la distance.

### Recette fonctionnelle cible

- Voyage normal vers un voisin : coût fixe débité une seule fois, fatigue fixe appliquée à tous les joueurs, arrivée immédiate et voisins recalculés.
- Destination non adjacente ou trésorerie insuffisante : refus sans modification de l’état.
- Joueur à 95 avec une fatigue de voyage configurée à +10 : fatigue finale 100, voyage autorisé ; joueur déjà à 100 : fatigue finale 100.
- Issue automatique : effets configurés puis arrivée immédiate.
- Issue interactive : position d’origine conservée jusqu’à résolution, reprise après reconnexion, choix appliqué une seule fois, arrivée immédiate après résolution.
- Modifier les paramètres dans le Data Studio : vérifier leur prise en compte sur les nouveaux voyages sans changement de code.

Références : admin/data-studio/config/references.json, src/data-studio/services/events.mjs, src/data-studio/services/resolutions.mjs, src/data-studio/services/simulation.mjs, docs/product/ent01-training-functional-contract.md.
