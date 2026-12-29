# R1 — Audit statique de Drefsante AI 0.8

29 décembre 2026 · [Feuille de route IA V2](ai-v2-advanced-roadmap.md) · Périmètre décision en match et coût du calcul.

## Conclusion pour BB

Drefsante choisit une action à la fois suivant des priorités tactiques. Il réserve temporairement des joueurs, examine certaines familles de coups en plusieurs passages et réutilise les chemins déjà calculés pour un joueur. Il peut aussi balayer les 390 cases et calculer les déplacements de plusieurs joueurs pour départager deux blocages. Aucune preuve que son coût soit toujours faible.

**Le point à reprendre en R1.2 est la séparation entre détecter une action, l'évaluer et chercher à l'améliorer.** Deux joueurs debout de camps opposés au contact suffisent à justifier un examen local des règles. Chercher quel troisième joueur pourrait améliorer les dés est une autre opération, potentiellement coûteuse. Une interruption de cette recherche ne devrait pas effacer un blocage déjà validé. La décision de le jouer dépend encore du risque et de la situation.

Aucun quota global d'expansions ni partage par famille identifié dans le circuit étudié. Aucun élément ne permet d'affirmer que Drefsante éliminerait le problème de la graine 85. Il peut terminer volontairement un tour avec des joueurs disponibles. Ce comportement exige une justification distincte dans BB.

## Sources et vérification

Archive fournie `Drefsante_AI-0.8(3).zip`, SHA-256 `74e5a8e63e98152f58fdd54a4d5efb638dc6e4fcfcd23e99d1741f7aff413a11`. Les exemplaires (1) et (2) cités précédemment n'ont pas été comparés bit à bit.

JAR `bloodbowl-0.8.jar`, SHA-256 `657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157`. Six entrées dans le ZIP. Le README distingue l'application Java et le pont Python Bot Bowl. La configuration désigne le JAR. Le lanceur Python démarre le serveur Bot Bowl. Les dépendances déclarées sont botbowl 1.1.0 et pyjnius 1.5.0. Vérifier le JAR effectivement chargé avant toute mesure.

Désassemblage statique des 178 classes et classes internes sous `be.drefsante.bloodbowl` dans les paquets ai (46), model et ses utilitaires (74), presenter (58). Lecture détaillée des branches de décision ci-dessous, contrôle des appels et des références aux caches et aux horloges. Pas de lancement du bot, de mesure CPU, de comparaison sportive, de validation exhaustive des compétences, d'audit GUI ou de dépendances tierces. Aucun code tiers importé. Les références Java désignent les lignes du LineNumberTable, les nombres précédés de @ les offsets bytecode dans la méthode. La numérotation Python est celle du fichier externe au JAR.

Pour reproduire dans le dossier décompressé avec un JDK récent, sans lancer le moteur, utiliser par exemple

```sh
javap -classpath bloodbowl-0.8.jar -p -c -l be.drefsante.bloodbowl.ai.DrefsanteAI
javap -classpath bloodbowl-0.8.jar -p -c -l 'be.drefsante.bloodbowl.ai.ProbabilityToBlock$2'
javap -classpath bloodbowl-0.8.jar -p -c -l be.drefsante.bloodbowl.model.utilities.Utilities
```

## 1. Du plateau à l'action

1. **Mise en place.** `DrefsanteAI.init` (93–100) installe FixedSetupTeam et SelectSafeRandomPlayer. La formation distingue engagement et réception. Le placement de balle tient compte de la dispersion, du côté et de tirages (105–145). Le pont choisit systématiquement TAILS au tirage et demande la réception, avec formations de secours en cas de joueur affecté par la chaleur (Python 168–172, 408–462). Ne pas généraliser la reproductibilité à partir de la seule décision tactique.
2. **Synchronisation.** Python `turn` (555–592) vide la file à un nouveau tour ou une nouvelle mi-temps. Si END_TURN est l'unique option, il la met dans la file. Sinon il tente le prochain élément prévu. En cas d'échec dans cette branche, il vide la file et redemande un plan. `_make_plan` (635–710) synchronise le modèle et appelle FFAIProxy.playTurn avec l'identité du joueur actif. Cas particulier avec UNDO et joueur actif, il termine l'activation. `FFAIProxy.updateModel` (1213–1275) reconstruit le plateau et actualise les équipes et le ballon.
3. **Décision Java.** Les deux surcharges de `playTurn` (163–171) passent par `move` (176–189). Un nouvel ActionAndException porte le résultat et les exclusions. Si la liste des joueurs disponibles est vide, fin immédiate. Sinon, nettoyage du cache de distance, appels dans l'ordre possession propre, possession adverse, ballon libre, puis adaptation Blood Lust. Les trois méthodes commencent par restituer une action déjà retenue. L'absence de réponse d'une branche permet d'atteindre les suivantes.
4. **Exécution.** FFAIProxy.playTurn (846–1199) convertit une action en une séquence de commandes. Lors d'un ramassage prévu, le proxy peut avancer son modèle jusqu'au ballon, attribuer la possession et réinterroger l'IA (@180–482) pour choisir la suite et le type d'activation. C'est une projection spécialisée. Python consomme la file commande par commande. `movePlayerThatHasJustMoved` (2749–2843) envisage notamment, après un blocage et sous conditions, de défendre, protéger ou se rapprocher de la balle avec le mouvement restant.
5. **Arrêt.** `moveActionWhenNobodyHasBall` (258–389) est aussi le dernier recours après les autres branches. Le test de possession @61–89 ne couvre qu'une partie de la méthode. À la fin, elle essaie notamment dégagement, agression, nouveaux dégagements, puis, si nécessaire, libère les exclusions et appelle `riseUpPlayerBeforeToTakeRiskyAction`. Cette routine (4231–4269) examine aussi des actions avant le relevage. `endTurn` (394–400) ne crée ENDTURN que si le résultat reste vide. Ce vide ne prouve pas l'absence de coup légal.

## 2. Ordre tactique et coordination

| Situation | Comportement observé | Point de contrôle |
|---|---|---|
| Possession propre | Prépare séparément l'action du porteur. Réserve des acteurs et protège les coins. Examine notamment joueur actif, receveur, actions périphériques et combat proche du ballon. Peut reprendre le plan du porteur avant un combat général ou juste après si rien n'a été choisi. Traite ensuite les menaces et la protection. | DrefsanteAI.moveActionWhenHasBall 2604–2708, @32–164 |
| Arbitrage du porteur | Transmission, passe préparée, porteur déjà engagé, mise en position sûre de marquer, réduction du nombre de tours ou gain d'au moins mouvement moins un peuvent faire passer le plan devant un combat facile. | isCanBeDoneBeforeEasyBlitzBlock 2713–2744 |
| Possession adverse | Continuité de l'activation, tentative ciblée sur le porteur, pression, combat autour du ballon, marquage de receveurs, urgence de TD puis alternatives et couverture. En cas de TD adverse accessible en un tour, certaines tentatives descendent à 0,40 puis 0,30 selon le contexte. | moveActionWhenOtherHasBall 751–856, moveWhenOtherIsAboutToScore 861–907 |
| Couverture | Si l'adversaire peut encore marquer, construit des cases à défendre, identifie les cases non couvertes et préserve certains joueurs déjà en place, tout en permettant le blocage. | movePlayerToImproveDefensivePosition 1541–1579 |
| Ballon libre | Examine récupération avec TD, identifie un ramasseur, le réserve, peut placer un deuxième joueur et nettoyer les abords. Une première décision de ramassage compare la probabilité du parcours à 0,50. Une seconde possibilité existe après d'autres tentatives. | moveActionWhenNobodyHasBall @9–501, getPlayerWithHighestProbabilityToPickUpBall 4876–4916 |
| Receveurs | Peut préparer une cible sûre sans passe immédiate. Tient compte de la capacité du porteur à marquer en sécurité et utilise ReceiversPositionAnalyzer pour choisir une position. | moveReceiverInSafeTouchDownArea 2227–2399 |
| Agression | Vérifie la disponibilité de l'agression, la phase, les victimes au sol et les exclusions. Compare des possibilités de déplacement et d'agression sans organiser de soutien supplémentaire dans cette routine. | foulPlayerWithoutAskingSupport 542–637 |

`ActionAndException` distingue exclusions générales et exceptions autorisant encore réception ou blocage (56–143). Les méthodes peuvent les ajouter, les retirer ou les vider. Leur portée est la décision courante. Rien ici ne démontre une réservation persistante de trajectoires ou un partage de calcul entre onze joueurs. Plusieurs routines reviennent aussitôt si une action existe, mais certains calculs ont tout de même lieu, par exemple la recherche du ramasseur après la tentative de récupération avec TD.

## 3. Scorer, temporiser et estimer le danger

- `UtilitiesAI.assessSquaresSafety` (45–127) distingue contact, portée ordinaire et portée avec une ou deux prolongations de mouvement (GFI). Les listes sont cumulatives. `SquareSafety.getSecurity` (70–92) donne priorité au contact puis à la menace la plus proche. La portée utilise mouvement disponible, statut et distance minimale. Elle n'établit ni trajet légal complet ni probabilité de blitz adverse.
- `assessSquaresSafetyAndProbabilityToReachIt` (650–671) rapproche cette carte des mouvements des joueurs sélectionnés et de leurs possibilités de recevoir. `CatchUtilities.getProbabilityToCatchBall` (19–74) compare notamment transmission, passe et les deux ordres de combinaison. `SquareSafetyWithProbabilityToReachIt.getProbability` (52) multiplie probabilité de parcours et probabilité d'obtention du ballon. Il s'agit d'une estimation interne.
- La sûreté d'exécution est distincte de l'exposition adverse. `isSafe` (68) combine parcours à moins de 0,001 de 1 et obtention du ballon au moins égale à 0,99 (Parcours 146, ProbabilityToGetBall 80). Ne pas interpréter ce booléen seul comme une garantie de sécurité sur le terrain.
- `movePlayerWithBall` (3670–3903) évalue plusieurs joueurs. Pour la branche TD examinée, la probabilité doit dépasser strictement 0,60 par défaut, 0,50 si une relance est utilisable ou 0,01 au tour 8 ou au-delà. Une tentative de lancer le porteur tient compte de la meilleure probabilité déjà trouvée. Pour améliorer la position, un autre seuil de 0,69 peut monter à 0,99 si le TD est déjà accessible en sécurité, avec ajustement sous menace. Ces nombres ne sont pas interchangeables.
- `moveBallCarrierAtSafeScorablePosition` (3910–3961) intervient avant l'arbitrage du TD immédiat. Cette temporisation est écartée au dernier tour, si l'activation peut échouer ou si l'équipe est menée. Elle examine notamment la distance de marque, la sûreté et le voisinage hors en-but. Aucune garantie de progression d'une cage bloquée n'en découle.

## 4. Blocage, blitz et soutiens

### Où le calcul des chemins intervient

| Étape | Dépendance observée | Preuve |
|---|---|---|
| Détecter un blocage sur place | Phase PLAY ou BLITZ_STARTING_PHASE, joueur disponible n'ayant pas commencé à se déplacer, état compatible dont le cas Jump Up, adversaires voisins non à terre. Filtrage possible par cible, compétence et exclusions. Aucun appel de recherche de chemin dans cette détection. | UtilitiesAI.getPlayersAvailableForBlock 366–396, BlockUtilities.getCanBlockPlayers 270–287 |
| Évaluer le duel initial | Utilise la case courante de l'attaquant. Dés, activation, compétences, repoussement et turnover sont traités dans les routines de probabilité. | UtilitiesAI.getProbabilitiesToBlock 327–351, BlockUtilities.getBlockSquareProbability 108–112, ProbabilitiesTool.getProbabilityToBlock 818–878 et 975–1209 |
| Construire un blitz | Vérifie la disponibilité du blitz, les cibles et les chemins jusqu'aux cases d'attaque. La recherche d'admissibilité puis le choix de la meilleure case sollicitent tous deux les parcours. | UtilitiesAI.getProbabilitiesToBlitz 251–282, BlockUtilities.isCanBlitz 100–102, getBlitzSquaresWithBlockDices 142–171, Utilities.getPossibleParcoursToPlayer 330–453 |
| Départager | Après les premiers critères, la comparaison peut apparier des soutiens et des cases pour chacun des deux coups. Cet appel peut déclencher une carte de chemins par joueur de soutien, même pour des blocages sans déplacement. | ProbabilityToBlock$2.compareHelper 145–263, UtilitiesAI.matchAssisterAndSquare 1063–1161, @116–126 |
| Améliorer | Exclut temporairement l'attaquant, écarte notamment le porteur des soutiens, traite les cases imposant Guard et le gain nécessaire pour changer les dés. Peut choisir un déplacement préparatoire. | DrefsanteAI.moveFreePlayerToImproveBlock 2051–2185, getBestBlockOrBlitzAction 4441–4626 |

### Ce qui fait accepter ou refuser un combat

`getBestProbability` (4743–4783) fusionne puis trie des listes. Le comparateur privilégie la probabilité de ne pas subir de turnover, puis le résultat interne PutKo, avec tolérance de 0,00001. À égalité interviennent notamment la possession par l'attaquant, la préférence pour le blocage face au blitz, le rapport de force et les soutiens. Le nom PutKo ne suffit pas à en faire une probabilité de sortie KO au sens de BB. Certaines branches spéciales utilisent par exemple la probabilité de passer l'armure.

- `SquareBlockProbability` (96–101, 130, 144) calcule pour le blocage ordinaire la survie du tour par complément du risque. Pour le blitz, il multiplie cette valeur par la probabilité du trajet. PutKo est également pondéré lorsqu'un déplacement est associé.
- `getBestBlockOrBlitzAction` (@46–160, @425–445) distingue seuil pour tenter une amélioration et seuil final d'acceptation. Le rapport PutKo / (1 − probabilité de conserver le tour) doit atteindre 1 dans la branche finale, avec valeur conventionnelle 999 si la probabilité de conserver le tour vaut 1. Le test d'intérêt d'une amélioration utilise notamment la probabilité du trajet diminuée de 1/36 lorsqu'un trajet existe. Des compétences spéciales modifient le chemin de décision.
- `matchAssisterAndSquare` impose une probabilité de meilleur trajet strictement supérieure à 0,95 dans la boucle examinée, tient compte de Guard, puis retire les soutiens déjà affectés. Aucun optimum global démontré. Si le combat ne convient pas, le moteur peut préparer, relever un joueur, ou retirer le candidat et passer au suivant. L'action préparatoire sélectionnée ne garantit pas que le combat aura lieu ensuite.

**Deux risques repérés dans le bytecode, sans reproduction en match.** Si le premier candidat a une probabilité de conserver le tour inférieure ou égale à zéro, @91 saute au contrôle @1085 sans le retirer à @1079. Avec liste non vide et action vide, @1099 retourne à @33. Il reste à prouver qu'un tel candidat peut parvenir en tête. Dans le comparateur, après égalité des probabilités, @80–111 pénalise le premier attaquant porteur avant de tester le second. Deux candidats du même porteur peuvent ainsi être départagés de façon incohérente. Pour BB, exiger un progrès de boucle et un ordre stable, y compris à probabilité nulle et à égalité.

## 5. Comment le travail est limité et réutilisé

1. **Filtre avant recherche.** `Utilities.getMinMovementToGoToCase` (569–599) utilise les écarts de coordonnées, un cas d'obstacle diagonal et un cache. `isSquareCanBeReached` (723–744) compare cette estimation à la portée. Le choix du ramasseur et la recherche d'approche d'une cible l'utilisent avant l'évaluation détaillée. Un filtre positif n'est pas une preuve d'accessibilité.
2. **Calcul à la demande par joueur.** `Utilities.getPathsToGoToSquare` (3019–3024) teste Player.isCheminsMisAJour. À la première demande avec indicateur faux, il appelle calculatePossibleMoves pour le joueur puis lit l'entrée de destination. Les demandes suivantes avec indicateur vrai lisent directement cette table. Une seule case demandée peut donc provoquer une recherche étendue.
3. **Propagation.** `calculatePossibleMoves` (822–1043) traite séparément Ball and Chain, relève les occupations, obtient le mouvement possible, vide les chemins du joueur puis exclut les cases hors portée. Il amorce voisins et sauts admissibles. Les parcours acceptables dont la longueur reste inférieure au mouvement sont prolongés. Les cases à revoir sont regroupées et ordonnées par distance. Chaque passe commence avec un indicateur d'arrêt vrai, remis à faux par certaines améliorations. La boucle se termine quand celui-ci reste vrai (@770–1273).
4. **Variantes.** `evaluateNeighbour` (1072–1279) filtre notamment cases exclues, cycles et doublons. Il compare probabilité, longueur incluant le saut et disponibilité du saut. `PathsToGoToASquare.isPotentiallyBestParcoursOfThisSize` (21–75) peut conserver un chemin plus court ou épargnant un saut. Meilleur et acceptable sont deux attributs distincts. `getPossibleMoves` (1320–1343) parcourt 390 cases pour en extraire les meilleurs chemins. L'approche d'une cible peut aussi consulter des variantes acceptables plus courtes. Ces heuristiques ne démontrent pas une frontière de Pareto exacte.
5. **Coût par variante.** `ProbabilitiesTool.evaluateParcours` (290–350) parcourt la séquence et appelle evaluateMoveOneSquare (246–285), notamment pour esquive, saut, tentacules et mouvement supplémentaire. La réutilisation de la table n'élimine donc pas les évaluations répétées de préfixes au cours de sa construction.
6. **Invalidations distinctes.** `DrefsanteAI.cleanCached` (194–195) appelle Utilities.cleanCached (559–560) qui vide CachedMinMovementToGoToCase. Les chemins dépendent d'un autre mécanisme, dont la remise à faux dans FFAIProxy.updatePlayer (533–625, @219). Utilities.clearBuffersBecauseOnePlayerHasMoved (1436–1438) vide deux tables de voisins. La présence de MoveEvaluationCache et MoveEvaluationCacheParameter ne démontre pas leur utilisation. Aucune référence directe trouvée hors de ces deux classes dans les 178 classes examinées.

**Limite de la conclusion sur les budgets.** Les appels à currentTimeMillis repérés dans GameManager servent à la graine et à la durée du match. Aucun arrêt au temps ou au nombre d'expansions identifié dans la décision examinée. Les seuils de risque, la portée, les exclusions et la fin de propagation bornent ou réduisent le travail de différentes façons. Ils ne constituent pas une garantie de temps. La carte de sécurité complète, la recherche de transferts, les différents passages de combat et les soutiens pendant le tri constituent des coûts à mesurer. Aucun classement CPU déduit du nombre d'appels statiques.

## 6. Décisions réactives et limites d'intégration

- `DialogAI.askForReroll` (75–108) accepte notamment sur le ballon ou à proximité, dans certains contextes de lancer de coéquipier, d'atterrissage et de Blood Lust. Sinon il compare le stock à 8 moins le tour courant. `askRerollForBlock` (170–196) traite séparément choix du dé, porteur, possibilité de sortie et compétences. Le pont Python transmet qui choisit les dés dans reroll (487–517), mais sa branche block (738–779) utilise directement la relance si elle est proposée dans ce contexte particulier.
- `DialogAI.askOnWhichSquarePushed` (584–589) distingue les deux camps. `askToFollow` tient entre autres compte du porteur et du voisinage du ballon. `askUsingBribe` (1185) renvoie vrai sans arbitrage. Ces décisions n'ont pas toutes la même sophistication.
- `protect` et `isOptionAvailable` (Python 594–619) vérifient le type proposé. Cela ne valide pas le triplet joueur, cible et case. `player_action` (724–736) restitue directement le résultat de protect sur une file non vide. La replanification n'est donc pas uniforme. `handle_illegal_action` (974–979) délègue à une action forcée. Des traitements incomplets subsistent pour saut, lancer de coéquipier, Blood Lust et défense parfaite (696–704, 960–972).
- FFAIProxy.playTurn (@26–56, @1836–1856) peut produire END_TURN en l'absence de joueur actif si la réponse n'a pas d'acteur, ou si la liste finale est vide. Distinguer une conversion technique du choix explicite de fin de tour de l'IA. Les résultats du pont Bot Bowl ne sont pas automatiquement transposables à l'application Java.

## 7. Application à R1.2 et critères de vérification

Le diagnostic R1.1 de la graine 85 rapporte huit activations et trois joueurs restants. Le compteur 985/1000 concerne des **expansions de recherche**, à distinguer du nombre de trajets complets. Les contacts signalés 142–143, 194–195 et 246–247 justifient un examen local pour les joueurs 0, 1 et 2. Ni ces contacts ni les refus de calcul agrégés ne prouvent qu'un blocage légal et souhaitable était disponible au moment du defer. La distribution exacte testée reste à identifier.

| Vérification dans BB | Observation permettant de conclure |
|---|---|
| Suivre la même position, la phase et le joueur actif depuis le contrôleur jusqu'au repli | Pour chaque paire, distinguer inéligible selon LRB6, non générée, exclue par mission, rejetée au risque, non évaluée ou perdue au repli. |
| Isoler la génération locale avant l'amélioration | Si un blocage est légal sans déplacement, son identification ne demande aucune expansion de chemin. Un blitz reste soumis à ses propres conditions. |
| Interrompre la recherche de soutien après validation locale | Le candidat initial reste identifiable, sa valeur de base est conservée et l'amélioration inachevée est signalée. Aucune obligation de frapper. |
| Comparer deux missions du même joueur puis modifier l'état | Relever constructions et réutilisations de carte, vérifier que les résultats restent équivalents à un calcul neuf, distinguer carte partielle et destination impossible. |
| Vérifier sortie et replanification | Distinguer fin légale unique, renoncement tactique motivé, activation à poursuivre et calcul interrompu. Valider chaque commande après changement du plateau. Tester aussi égalité et probabilité nulle. |

Ces vérifications sont proposées, non exécutées. Conserver LRB6, V1, les limites existantes et la traçabilité. Ne pas recopier les constantes, substituer une action forcée au defer ou déduire une amélioration sportive sans mesure. R1.2 doit établir le point de perte éventuel avant toute décision R2. LUGL fera l'objet d'une analyse séparée.

**Confiance élevée** sur les appels, conditions et valeurs repérés. **Confiance moyenne** sur les économies transférables. Cause du defer et gains en match non établis.
