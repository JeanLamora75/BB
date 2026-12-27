# BB — Référentiel de recherche tactique LRB6
---
project: BB
framework: BMAD 6.12.4
owner: Amelia
date: 2026-12-27
status: recherche en cours, aucune décision d'architecture définitive
related: match-engine-handover.md
---

## 1. Mission et reprise
Suspendre D08.7.6.5 et D08.8. Ne pas modifier le moteur pendant la recherche. Objectif produit : IA crédible qui maximise ses chances de victoire, cible de 10–15 % de 0-0 sur 960 matchs, sans modifier les règles ni les dés. Reprendre ici dans une nouvelle conversation, puis lire le handover (qui reste à actualiser). Un seul agent Amelia, étapes incrémentales, tests groupés, pas de benchmark massif sans validation.

## 2. Observations BB (benchmarks transmis par le propriétaire)
Tous les préliminaires ci-dessous : 20 matchs humains/humains, niveau A, seed 1. TD et turnovers deux camps; progression et pertes de possession côté mesuré. Les résultats ne prouvent pas une causalité générale.

| Version | 0-0 | TD | Turnovers | Esquives turnover | Progression | Activations |
|---|---:|---:|---:|---:|---:|---:|
| D08.1.4 | 25 % | 19 | 22 | 2 | — | — |
| D08.1.7 | 30 % | 18 | 14 | 1 | — | 2441 |
| D08.3 | 35 % | 16 | 13 | 1 | 284 | 2426 |
| D08.4–6 | 55 % | 10 | 10 | 6 | 257 | 2068 |
| D08.6 correctif | 50 % | 11 | 10 | 6 | 277 | 2110 |
| D08.7 | 55 % | 10 | 12 | 7 | 268 | 2136 |
| D08.7.6.1 | 60 % | 10 | 30 | 4 | 235 | 2199 |
| D08.7.6.3 | 55 % | 10 | 10 | 7 | 250 | 2160 |
| D08.7.6.4 | 55 % | 10 | 4 | 1 | 253 | 2172 |

Références : benchmark-d0814-prelim.txt, benchmark-d0817-prelim.txt, benchmark-d083-prelim.txt, benchmark-d08456-prelim.txt, benchmark-d086-correctif.txt, benchmark-d087-prelim.txt, benchmark-d08761-prelim.txt, benchmark-d08763-prelim.txt, benchmark-d08764-prelim.txt (fichiers transmis, présence GitHub non vérifiée). Historiques 960 matchs B06 78,54 %, C05 60,10 %, D07.6 59,69 % : ne pas comparer directement aux préliminaires.

État main : D08.4.4 restaurée (2ff9b5cc04dfb85b8f485249995d18ef9ba233f9), cages restaurées (ce30b3525738fa9742e4cdbf24b3bbf3038b592f), bonus de couloir D08.6 neutralisés (bb14e4ac7061feeb48ce2430ef3551326b42c617). Recherche de chemins D08.6.2 et passes D08.7 conservées. Dernier benchmark : 0 erreur, mais régression offensive persistante. Ne pas poursuivre les ablations à l'aveugle. Le test cage peut dépendre de l'état expérimental; tests complets non confirmés.

## 3. Référence normative
LRB6(7).pdf fourni par le propriétaire, édition anglaise Living Rulebook 6.0, copyright 2010. Texte extrait et sommaire contrôlé le 27 décembre 2026. Pagination imprimée : placement/kick-off p6; séquence, actions et turnovers p7; déplacement, zones de tacle, ramassage p8; blocages et blitz p9–10; blessures p11; passe/réception et rebonds p12–13; relances p14; victoire et TD p15; règles supplémentaires p19–21 à approfondir; compétences et rosters à vérifier au besoin. Ne pas importer de règles BB2020/2025. Le PDF n'est pas recopié dans GitHub. Copie publique à comparer à l'édition fournie : https://www.luccini.it/bloodbowl/downloads/LRB_6.0.pdf

Principes : un joueur effectue une action par tour, les actions spéciales sont limitées; le turnover interrompt les activations restantes selon ses conditions réglementaires. Une zone de tacle est exercée par un joueur debout sur les huit cases voisines. Un touchdown dépend de la possession et de la position réglementaires, non de la simple proximité. Les exceptions de turnover, les compétences et les relances doivent être vérifiées dans le texte avant toute implémentation. Lecture exhaustive non encore réalisée.

## 4. Tactiques humaines — sources consultées et implications BB
- S1 Coach, Cage Basics (2009, mise à jour 2017), https://bbtactics.com/cage-basics/ : protection diagonale du porteur. BB : mesurer les accès adverses réels et non le seul nombre de voisins.
- S2 Coach, The 2-1 Grind (2009/2017), https://bbtactics.com/2-1-grind/ : gestion du rythme des offensives et du temps de réponse adverse. BB : distinguer temporisation volontaire près de l'en-but et immobilisation involontaire. Ne pas imposer le 2-1.
- S3 Blood Bowl Strategies, How to move a cage forward, https://bloodbowlstrategies.com/en/how-to-move-a-cage-forward/ : contourner ou percer selon mobilité et force; coordonner ouverture et déplacement. BB : destination collective, prérequis, écran de destination; une pause peut être utile si le temps le permet.
- S4 Blood Bowl Strategies, How to stop an offensive, https://bloodbowlstrategies.com/en/how-to-stop-an-offense/ : défense en colonnes, couverture large et profondeur, limiter les contacts. BB : défense de retardement distincte de la récupération agressive; mesurer accès et temps adverse.
- S5 Exit23, Offense 101, https://exit23.games/blogs/blood-bowl/offense-101 et Defense 101, https://exit23.games/blogs/blood-bowl/defense-101 : écrans successifs, changement d'aile, menace de contre. Sources postérieures au LRB6 : principes spatiaux seulement, pas de règles.
- S6 Games Workshop, Touchline Tactics, https://www.warhammer-community.com/en-gb/articles/buo482id/touchline-tactics-how-to-counter-common-plays/ : source récente, confirme l'intérêt de contrer une cage par un écran. Non normative.
- S7 Blood Bowl Strategies, The Grind, https://bloodbowlstrategies.com/en/the-grind-or-winning-2-1/ : adapter le grind au risque et à la situation, abandonner le plan si la pression devient excessive.

Orientations BB à valider : humains polyvalents, orques force et cage mobile, nains anticipation et progression méthodique, elfes sylvains mobilité et écrans. Ne pas coder des stéréotypes rigides : tenir compte des profils, compétences, effectifs, adversaire et score.

## 5. IA et littérature scientifique
- S8 Justesen et al., Blood Bowl: A New Board Game Challenge and Competition for AI (2019), https://njustesen.github.io/njustesen/publications/justesen2019blood.pdf , section IV B : GrodBot évalue les actions par intentions, calcule les chemins par probabilité, choisit la meilleure valeur positive puis réévalue. Recherche de chemin de type Dijkstra, probabilités cumulées. Intentions : récupération, réception, déplacement du porteur, écrans offensifs/défensifs, cage, marquage, blitz, blocage, passe/transmission. Résultat publié : 10 victoires sur 10 contre agent aléatoire, 4,2 TD/match. Non comparable au self-play BB. GrodBot reste essentiellement glouton; ne pas lui attribuer une planification multi-activations non démontrée.
- S9 Bot Bowl I, https://njustesen.github.io/botbowl/bot-bowl-i : GrodBot vainqueur, EvoGrod optimise 16 paramètres; l'optimisation automatique ne garantit pas la victoire.
- S10 Bot Bowl II, https://njustesen.github.io/botbowl/bot-bowl-ii : Minigrod (formations dynamiques, sécurité) gagne; GrodBot MKII réduit les écrans et accentue la poursuite du ballon. Le tableau montre des différences selon adversaire; ne pas conclure qu'une heuristique isolée est universelle.
- S11 Bot Bowl III, https://njustesen.github.io/botbowl/bot-bowl-iii.html : MimicBot (imitation puis RL et règles scriptées) gagne, GrodBot deuxième, Dryad MCTS troisième. MCTS prometteur sur petites équipes, coût et efficacité à vérifier sur 11v11. Modèle réversible disponible dans Bot Bowl, pas nécessairement dans BB.
- S12 Humeau et al., Planning in the midst of chaos (2021), https://ieee-cog.org/2021/assets/papers/paper_99.pdf : modèle stochastique multi-actions et pistes de planification. Résumé consulté via index et catalogue https://github.com/njustesen/botbowl/blob/main/docs/papers.md ; PDF intégral inaccessible lors de l'ouverture. Ne pas attribuer de résultats détaillés non lus.
- S13 Tutoriels Bot Bowl : https://njustesen.github.io/botbowl/bots.html et https://njustesen.github.io/botbowl/a2c-pathfinding.html : interfaces d'agents et chemins assistés. Code GrodBot à auditer dans une prochaine étape, version et licence à vérifier avant toute réutilisation.

## 6. Hypothèses BB et architecture candidate (non validée)
La sécurité n'est pas une fin. La valeur d'une action dépend de sa contribution à un objectif collectif et de ses conséquences sur la réponse adverse. La baisse des turnovers avec stagnation des TD suggère une insuffisance de conversion offensive, mais ne prouve ni un défaut de planification ni un coefficient particulier.

Architecture candidate : stratégie du match (score, temps, possession) -> objectif du drive (récupérer, progresser, marquer, temporiser, défendre) -> destination et plan du tour -> prérequis et activations -> moteur LRB6 existant. Replanifier après les résultats aléatoires. Comparer à une amélioration plus simple du système glouton avant d'engager une refonte. Pas de RL/MCTS massif par défaut.

Exemple : à 12 cases de l'en-but avec trois tours, comparer destinations intermédiaires, mobilité réelle et risques; préparer une brèche et un écran si nécessaire, avancer le porteur, compléter la protection. Les actions sûres inutiles ne doivent pas être prioritaires. Une action de blocage peut être indispensable même si risquée. Évaluer une transmission sur le mouvement restant du receveur et le risque global, pas sur la distance seule.

## 7. Diagnostic expérimental proposé
Fichiers BB à inspecter : src/ai/policy-a.ts, paths.ts, evaluation.ts, offense.ts, block-evaluation.ts, rerolls.ts, fallback.ts. Budget A historique 250 expansions; vérifier couverture des destinations et effet du fallback. Ne pas supposer que le meilleur chemin est effectivement généré.
Observer 2–3 matchs déterministes avec traces par tour : score, temps, possession, distance en-but, actions légales candidates, valeurs décomposées, budget épuisé, décision fallback, alternatives de TD, relances, fin de tour, joueurs inutilisés, menace de blitz. Distinguer TD non généré, généré mais rejeté, sélectionné mais échoué. Mesurer les tours de possession sans progrès et les fins de mi-temps avec ballon. Éviter les traces massives : limiter aux situations diagnostiques.
Comparer versions figées D08.1.7 et D08.3 avec main, mêmes scénarios et graines, côtés alternés, adversaire de référence fixe puis self-play. Vérifier la faisabilité technique de politiques distinctes. Les mêmes graines ne garantissent pas les mêmes tirages après divergence des actions. Mesurer victoire, TD pour/contre, 0-0, conversion des drives, coût CPU, erreurs; turnovers et possession sont secondaires. Préserver règles et déterminisme. Benchmark complet seulement après validation des scénarios et préliminaires.

## 8. Plan de recherche et reprise
- R01 tactiques LRB6 : première synthèse enrichie disponible; approfondir compétences, coups d'envoi et cas de fin de mi-temps.
- R02 GrodBot : fonctionnement publié lu; audit du code source versionné à faire (prochaine étape).
- R03 autres Bot Bowl : résultats et approches identifiés; approfondir MimicBot et Minigrod.
- R04 comparaison BB : hypothèses initiales, audit ciblé restant.
- R05 traces de matchs : à faire.
- R06 causes de régression : non établies.
- R07 architecture : candidate, non approuvée.
- R08 documentation : ce document initial publié; mettre à jour à chaque jalon.
- R09 implémentation : suspendue.

Journal 2026-12-27 : recherche web explicitement autorisée, extraction du PDF local, synthèse des sources historiques et scientifiques. Aucun code moteur modifié, aucun test ni benchmark lancé. Confiance élevée dans les principes généraux, moyenne dans leur transposition, faible à moyenne dans les causes de régression. Sources web consultées par extraits, pas toutes lues intégralement. Prochaine action : audit ciblé GrodBot, puis diagnostic des traces BB. 

## 9. R02 — Comparaison GrodBot / Scripted Bot (2026-12-27)
Statut : partiel. Le code original GrodBot n'a pas été localisé dans la recherche ciblée du dépôt Bot Bowl ni sur le web. Ne pas confondre le Scripted Bot du tutoriel avec GrodBot. Sources : article 2019 section IV-B https://njustesen.github.io/njustesen/publications/justesen2019blood.pdf#page=6 ; tutoriel versionné https://github.com/njustesen/botbowl/blob/3e550bda3666c39efe478fb9465646af24576665/docs/bots-ii.md (lu, sections architecture et 1–5).

GrodBot : sélection globale gloutonne, fin de tour à valeur zéro, chemins maximisant la réussite, intentions et modificateurs. Scripted Bot : priorités explicites, plan d'une activation puis réévaluation. Le tutoriel place la progression sûre du porteur avant les blocages sûrs, le ramassage, les receveurs, le blitz, la cage et les soutiens. Il traite d'abord les joueurs au sol marqués. Il examine un TD direct, puis une transmission vers un joueur disponible pouvant marquer, puis une progression sans jet. Seuils pédagogiques 70 % pour TD/transmission, 33 % pour récupération, 94 % pour blocage sans chute : ne pas importer tels quels. Le tutoriel reconnaît que le chemin du receveur peut être bloqué par le déplacement préalable du porteur. La multiplication de probabilités avec relance d'équipe autorisée sur plusieurs segments doit aussi être vérifiée pour éviter de compter plusieurs fois la même ressource LRB6.

Hypothèses BB : comparer une politique de priorités contextuelles à la politique additive actuelle, sans modifier les règles; réserver une recherche de destination explicite au TD et aux progressions utiles; distinguer action préparatoire indispensable et bonus de soutien générique. Observer si la destination n'est pas générée, si elle est rejetée ou si elle échoue. Ne pas conclure que les priorités sont supérieures sans test contre adversaire fixe. R02 audit original restant; R03 peut avancer à partir des sources officielles, puis R04 audit BB. Aucun code ni test modifié. Licence GrodBot non vérifiée; aucune réutilisation de code.

## 10. R03 — Comparaison des agents Bot Bowl II et III (2026-12-27)
Sources primaires lues intégralement : [Bot Bowl II](https://github.com/njustesen/botbowl/blob/3e550bda3666c39efe478fb9465646af24576665/docs/bot-bowl-ii.md), [Bot Bowl III](https://github.com/njustesen/botbowl/blob/3e550bda3666c39efe478fb9465646af24576665/docs/bot-bowl-iii.md). Révision documentaire 3e550bda3666c39efe478fb9465646af24576665. Code des agents non audité.

### Bot Bowl II (2020)
Humains prédéfinis, 11v11, dix matchs par paire, 60 par agent, classement victoires puis nuls puis TD puis CAS. Temps maximal 120 s/tour. Résultats officiels :

| Agent | V/N/D | TD pour/contre | Approche |
|---|---|---|---|
| Minigrod | 47/10/3 | 151/12 | GrodBot, formations dynamiques, sécurité |
| GrodBot MKII | 47/7/6 | 144/13 | Corrections, moins d'écrans, poursuite du ballon |
| Scripted Plus Bot | 41/7/12 | 97/25 | Priorités, formations dynamiques, blitz près du ballon, poussées hors terrain |
| Gotebot | 26/9/25 | 49/45 | A2C, self-play, curriculum, interdiction GFI et fin de tour avec joueurs inutilisés |
| Sapling | 1/20/39 | 1/104 | MCTS et heuristique |
| Random | 0/23/37 | 0/116 | Aléatoire |
| Giaobot | 0/20/40 | 0/127 | IMPALA, LSTM, self-play |

Minigrod gagne au départage des nuls; confrontation directe contre GrodBot MKII 2/5/3. Ne pas attribuer causalement la victoire aux formations ou à la sécurité. Les scores agrégés incluent des adversaires faibles et ne sont pas comparables au self-play BB. Les règles rigides de Gotebot ne sont pas des recommandations LRB6.

### Bot Bowl III (2021)
BB2016, humains fixes, 120 s/tour, 15 s/décision adverse, dix matchs par paire, points 3/1/0. MimicBot gagne (acteur-critique avec attention, imitation d'un bot scripté puis RL, règles ajoutées); GrodBot deuxième, Dryad troisième (MCTS et modèle réversible, résultats prometteurs en 3–5 joueurs, limites en 11v11 selon organisateurs). Pas de chiffres détaillés extraits du tableau image. Nouveautés : chemins sûrs puis courts vers destinations accessibles, blitz optimisant dés de blocage et risque de déplacement, chemins assistés pour transmission et agression; modèle forward avec journal des mutations réversibles, évitant deepcopy. Replays compatibles v0.3.1 : https://drive.google.com/file/d/1Oz7nrBRTCwHIiqJDYF7m6j9kvMdpdSDl/view?usp=sharing (non téléchargés).

### Implications et décision provisoire BB
1. Priorité à une politique hybride explicable et peu coûteuse, sans entraînement RL ni MCTS global pour le moment. Ce choix est une hypothèse d'ingénierie, pas une preuve de supériorité.
2. Vérifier la couverture des destinations utiles et les chemins vers TD avant de modifier les poids. Examiner la possibilité de plans courts de préparation + progression avec budget strict, seulement si les traces le justifient.
3. Formations dynamiques : protection de la destination et possibilité d'avancer, plutôt que bonus statiques. Les mécanismes exacts Minigrod restent inconnus.
4. Comparaison contre adversaire figé, côtés alternés, mêmes scénarios; mesurer TD pour/contre, victoires, conversion des drives et coût CPU. Ne pas optimiser uniquement 0-0 ou turnovers.
5. R04 prochaine étape : audit ciblé policy-a.ts, paths.ts, evaluation.ts, offense.ts et fallback.ts; cartographier objectifs, génération, classement, sélection et réévaluation. R05 : traces ciblées pour distinguer défaut de génération, classement, exécution et coordination. Pas de modification moteur avant diagnostic.

R03 synthèse documentaire terminée; audit des implémentations externes non réalisé. R02 reste partiel. Aucun test ni benchmark lancé. R08 mis à jour. D08.7.6.5 et D08.8 restent suspendus.

## 11. R04 — Audit comparatif BB (2026-12-27)
Sources main consultées par sections ciblées, blobs : policy-a.ts f9e83414aa0fdbf43f6a785d57f596094a45952f (83–118,178–265,374–400), paths.ts fb8fa6df56e115277d421e51c62796421bc02af4 (38–98), evaluation.ts 84de555a0009cb5febc78878f6d2e8237f8afdbd (50–108), offense.ts b6a23273bae051f41151f9d30b1248575d97f6d7 (extraits), fallback.ts e70867df34fc5cfb94bca8d34266c0b74f2bee93 (intégral). Liens : https://github.com/JeanLamora75/BB/tree/main/src/ai .

Constats vérifiés : A budget 250 par tour, partagé entre activations; playTurn appelle choose avec le même objet budget à chaque itération. candidates réserve jusqu'au tiers restant à la recherche TD si immediateScoringCarrier existe, puis explore blocs, agressions, transferts, chemins et blitz. TD certain généré prioritaire; TD risqué comparé par valeur. Transferts : recherche de TD conditionnelle du receveur plafonnée à min(32,floor((restant-1)/8)), zéro si quota nul. Chemins : file ordonnée par dépense + 2*objective + pénalité de risque - bonus récupération; arrêt au budget, pas de garantie de couverture exhaustive. Valeur additive : TD1000, récupération180, progression6, turnover90, autres composantes, multipliées par réussite pour les récompenses. Préparations sûres conditionnelles à 85 % de la meilleure valeur, pas de plan collectif explicite. Urgence et cageClock déjà présents. Fallback sur end ou récupération insuffisante : 16 expansions/joueur, max16 joueurs, plafond cumulé8192; chemins conservateurs sans GFI ni Leap, déplacements seuls, récupération >=.5 en mode objectif. Réévaluation après activation existante.

F01 budget épuisé tôt; F02 secours sans actions spéciales; F03 TD non généré faute de budget; F04 conflits de valeurs additives; F05 quota receveur; F06 soutien centré sur porteur actuel. F01–F03 prioritaires pour diagnostic, pas de causalité démontrée. Ne pas augmenter arbitrairement budget ou changer fallback avant mesure. Vérifier également si la consommation des expansions (y compris états périmés) représente correctement le coût CPU.

R05 prochaine étape : inspecter télémétrie existante et scripts avant toute instrumentation. Sur 2–3 matchs déterministes, relever par activation budget avant/après, nombre et familles de candidats, chemin TD trouvé/sélectionné, action principale et action réellement exécutée, fallback et motif, distance du porteur, activations restantes. Agréger fraction d'activations en fallback, rang de première saturation, progression avant/après saturation, tours de possession sans progrès, TD accessibles non générés (à confirmer par recherche diagnostique indépendante bornée). Ne pas confondre absence de candidat avec absence de chemin légal. Comparer D08.3 et main si faisable. Mesurer CPU et préserver déterminisme; aucun changement de décision dans instrumentation. R04 audit ciblé terminé, R06 causalité non établie, R09 suspendu. Aucun code moteur ni test modifié.

## 12. R05.1 — Audit de la télémétrie existante + piste externe corrigée (2026-12-27)

### Vérification du dépôt proposé par le propriétaire
[CRLG/GROSBOT_MBED](https://github.com/CRLG/GROSBOT_MBED), branche master : README https://github.com/CRLG/GROSBOT_MBED/blob/master/README.md : « Logiciel embarqué dans le MBED du robot principal de l'année 2019 », compilation `arm-none-eabi-gcc`. Dossiers Soft_MBED, Config_Labotbox, sous-module de robotique LABOTBOX. Il **ne s'agit pas** de GrodBot, l'agent de Blood Bowl de Peter Moore. Ne plus le proposer comme source de tactique. Source code GrodBot original toujours non identifié, R02 partiel.

### Télémétrie actuelle de BB : lecture effective
- `src/ai/search.ts` main, SHA 395c7d1d02f6cbaedd87b576277a8f995adc3369 : `diagnoseTurn` journalise, sans modifier la politique : `budgetBefore/budgetAfter`, `budgetLimit`, `expanded`, `budgetExhausted`, `fallbackExpanded`, `fallbackDecisions`, `fallbackExamined`; par décision : `remainingBefore/remainingAfter`, `selected`, `player`, `origin`, `destination`, `value`, `scoring` (inRange,found,selected,bestSuccess), `recovery`, `fallback` (choix final, expansions, joueurs examinés), `passCandidates`. Le `fallback` réécrit le choix apparent lors de l'observation et conserve la décision de secours; attention à ne pas confondre décision candidate et action finale.
- `src/ai/match.ts` main, SHA 3bd6834d5654e7c8c5c33a9c9131d97b2a1bbe34 : `simulateMatch(...)` expose `aiDiagnostics` par tour et `replay`; diagnostique `diagnoseTurn` avec temps, score, tactique. Traces déjà accessibles en mémoire.
- `scripts/bb-tactical-benchmark.mjs` main, SHA a8f0e3a04601428a9ec618e8a40495b0e35b70d2 : le rapport de benchmark **n'agrège pas encore** les champs budget/fallback cités, malgré leur présence dans `aiDiagnostics`. Il agrège scoring/recovery mais perd la liaison activation, décision, état et budget. On peut produire un diagnostic ciblé **sans toucher au moteur**, à partir de `simulateMatch` et de `aiDiagnostics` avec 1–3 scénarios. Préférer un script d'analyse séparé, sortie compacte et structurée, et n'utiliser le benchmark existant que pour comparaison finale.

### Plan R05.2 opérationnel (pas encore exécuté)
Analyser 2–3 matchs déterministes, recueillir par côté/mi-temps/tour : budget au début/fin, première saturation, décisions recherche contre secours, scoring inRange/found/selected, réception, positions de porteur et progression en replay. Agréger : part de décisions secourues, budget restant quand score possible, TD en portée mais absent, actions et progression avant/après saturation, tours de possession sans progrès. Distinguer « TD non trouvé par la recherche » de « TD réellement légal/accessible » : le dernier nécessite une contre-recherche indépendante avec budget contrôlé et simulation des règles; ne pas en déduire une erreur de recherche à partir du diagnostic seul. Attention : les appels de recherche et de fallback sont comptés séparément. Éviter la journalisation exhaustive et ne pas modifier la logique métier pour instrumenter. Comparaison D08.3/main ensuite si besoin, mais aucun changement d'algorithme avant les traces.

R05.1 terminé. Aucun test, benchmark ou code moteur modifié. Prochaine action incrémentale : script de diagnostic minimal, puis une seule exécution locale groupée. Source de vérité GitHub main.

## 13. Vérification du dépôt Bot Bowl et audit de son exemple scripté (2026-12-27)

Source explicitement indiquée par le propriétaire : https://github.com/njustesen/botbowl . Arbre récursif de `main` obtenu par GitHub API le 27 décembre 2026, 1 389 entrées, non tronqué; recherche sur chemins `grod`, `scripted_bot_example`, `bots-ii` : **aucun fichier nommé GrodBot** dans cet arbre. Cela ne prouve pas l'absence de GrodBot dans l'historique, les branches, les releases ou d'autres dépôts. Ne pas attribuer à GrodBot le code de l'exemple ci-dessous.

Code vérifié : [examples/scripted_bot_example.py](https://github.com/njustesen/botbowl/blob/main/examples/scripted_bot_example.py), blob e306a9e7d86d9918aca33a4cd280baee5d2acd9b, lignes 190–490 et inventaire ciblé; [docs/bots.md](https://github.com/njustesen/botbowl/blob/main/docs/bots.md), blob 0aad9a9c8c89b75865a5bfe1986ee2f2c17a4e5e. `MyScriptedBot` est une IA **pédagogique distincte de GrodBot**, héritant de ProcBot.

Détails vérifiés par le code : `turn` conserve une liste d'actions pendant l'activation, valide les actions prévues et reconstruit `_make_plan` après épuisement de la liste; à chaque nouveau tour, efface le plan. `_make_plan` traite séquentiellement : relever marqué, TD porteur si chemin sûr prob>=0.7, transmission vers receveur susceptible de marquer si produit des probabilités>=0.7 ou tour 8, avancer porteur par chemin sans dés, blocages sûrs p_self_up>0.94 sans risque de perte de balle, ramassage si chance>0.33 puis prolongation sûre, préparer receveur, blitz score>=1.25, quatre coins de cage si trajet prob>0.94, cases de soutien si trajet sans dés, rapprochement ballon, blocages risqués, fin. Ce classement est un **exemple**, pas une stratégie optimale démontrée ni une recommandation absolue. La multiplication des probabilités de chemins, réception et touchdown peut surestimer le bénéfice de relances d'équipe partagées (hypothèse à vérifier avant adaptation).

Conclusions BB : les fonctions de score TD explicites et le chemin le plus sûr, le mouvement du porteur prioritaire, la construction de cage seulement après déplacement et les recalculs à chaque activation sont des idées testables. Ne pas copier les seuils ou le code sans validation. **R02 code source GrodBot proprement dit reste non audité**; R05.1 telemetry BB déjà cartographiée. R05.2 prochaine action : diagnostic compact de 2–3 matchs déterministes avec `aiDiagnostics` existants, sans modification moteur. Recherche avancée limitée au dépôt explicitement donné; aucun benchmark/test n'a été exécuté. 

## 14. R05.2 — Script de diagnostic non intrusif (2026-12-27)
Publié `scripts/bb-ai-decision-diagnostic.mjs`, commit [709bfe1](https://github.com/JeanLamora75/BB/commit/709bfe1a734ff4c6006d91dd2e06fdf10cab382b). Script autonome, lecture des `simulateMatch(...).aiDiagnostics` existants. Trois graines fixes 1/2/3, Humains/Humains, A/A, 8 tours/mi-temps; vérification score et fin de tous les tours; résultat JSON compact avec score, budgets saturés, première saturation, décisions de fallback, coût du fallback, nombre d'occasions TD en portée/trouvées/sélectionnées, nombre d'actions après saturation et exemples diagnostiques limités. Aucun changement de code moteur ou règle. Le script ne prétend pas identifier les TD légalement possibles qui ne sont pas générés; `scoring.inRange` reflète les diagnostics de recherche, pas une preuve indépendante d'accessibilité. L'indicateur `endWithBudget` mesure les décisions terminant le tour avec quota restant, pas nécessairement un défaut. Le script ne mesure pas encore la progression par tour ni les intentions de la stratégie : R05.3 selon les observations seulement.

Exécution locale après GitHub Desktop Pull : `pnpm run build` puis `node scripts/bb-ai-decision-diagnostic.mjs > diagnostic-r052.json`; envoyer le JSON. Pas de nouvelle série de benchmarks, pas de tests à répéter pour un script observateur. Vérifier durée et erreurs. Publication sur main sans branche/PR, conformément aux usages du projet. Prochain pas : interpréter les 3 matchs et décider si davantage d'instrumentation est justifié, avant toute modification d'algorithme.

## 15. R05.2 — Résultats observés (2026-12-27)
Source : diagnostic-r052.json transmis par le propriétaire, version r05.2-v1, trois matchs A/A humains, graines 1–3, receveur 0, placement par défaut (pas les formations du benchmark D08). Scores 0–1, 0–0, 0–0. Totaux recalculés : 94 tours hors bonus, 90 saturés (95,74 %), 429 décisions dont 344 avec fallback (80,19 %, inclut décisions end), 285 avec budget nul avant recherche (66,43 %), 4 end avec budget initial restant. Expansions principales match total 23992 (inclut bonus éventuels), fallback hors bonus 42283; somme indicative 66275, fallback 63,8 % de cette somme, périmètres légèrement différents et coût CPU par expansion non établi. Aucun scoring.inRange/found/selected sur les six côtés, malgré un TD réel : diagnostic limité aux occasions directes du porteur dans recherche principale, ne couvre pas toutes les voies de score. Première saturation dès tour 1 ou 2 de première mi-temps pour tous les côtés. Fallback par graine 108/135,119/147,117/147. Saturation 27/30,31/32,32/32.
Conclusion : saturation et dépendance au secours confirmées dans cet échantillon, cause historique de régression non démontrée. R06 partiel. Prochaine expérience proposée R05.3 : comparer mêmes scénarios avec quota A temporairement augmenté (p.ex. 1000), mesurer temps, décisions, fallback et TD, puis comparer D08.3 si possible; aucune modification permanente avant validation. Alternative structurelle : répartir quota entre activations et réserver recherche offensive, réduire coût des recherches redondantes. Ne pas modifier coefficients ni règles. Aucun code moteur modifié à cette étape. Attente validation propriétaire.

## 16. R05.3 — Expérience budget A (2026-12-27)
Validation propriétaire reçue. Commit 7224e04ad3b7e59a88d2dcb0aa006e415fcbe1dc : unique modification de src/ai/paths.ts, AI_CONFIG.A.budget 250 -> 1000, temporaire. B/C, profondeur, largeur, règles et coefficients inchangés. Après Pull, pnpm run build puis Measure-Command { node scripts/bb-ai-decision-diagnostic.mjs > diagnostic-r053.json }. Attendre fichier et durée. Comparer aux trois graines R05.2, 90/94 tours saturés, 344/429 décisions fallback, 1 TD. Durée de référence R05.2 non mesurée; comparaison CPU relative non disponible sans mesure de référence. Ne pas généraliser à partir de trois matchs. Restaurer 250 ou décider d'une nouvelle expérience après analyse et validation. Aucun test local exécuté par Amelia. D08.8 suspendu.

## 17. R05.3 — Résultats budget 1000
Source diagnostic-r053.json, graines 1–3, scores 0–0 tous. 94 tours hors bonus, 89 saturés (94,68 %), 481 décisions, 370 fallback (76,92 %), 306 décisions avec budget nul avant recherche, 93952 expansions principales, 42186 fallback, 0 scoring.inRange/found/selected. Durée PowerShell 4,6290264 s pour trois matchs, référence 250 non chronométrée. Comparaison R05.2 : 90/94 saturés, 344/429 fallback, 23992 expansions principales, 42283 fallback, 1 TD. Augmentation brute du budget insuffisante sur cet échantillon; causalité historique non démontrée. Un fallback avec remainingBefore=1000 ne signifie pas que le budget reste intact après recherche : vérifier remainingAfter et motif. Prochaine étape proposée : restaurer 250, auditer allocation interne et déclenchement fallback, puis tester quota par activation avec plafond global et réserve pour actions décisives, après validation. Aucun changement moteur supplémentaire. Budget expérimental 1000 toujours actif sur main. D08.8 suspendu.

## 18. R05.4 — Allocation dynamique expérimentale
Validation propriétaire : Continue. R05.4.1 restauration 250 commit 60c3b14c12a1dcafa5e24adba7c9c1bfb4aaafa5. R05.4.2 audit policy-a.ts : partage entre joueurs déjà présent, mais recherche initiale peut consommer tout le budget; transferts et recherche de réception prélèvent aussi sur le quota. R05.4.3 fallback appelé sur end ou ballon libre sans récupération sélectionnée >=0.5; rapport peut conserver choix principal, donc compteur fallback ne signifie pas toujours remplacement. R05.4.4 commit a979c41b2894411574d949521a1c496440e20d1a : search A utilise localCandidates avec quota ceil(restant/min(4,max(1,joueurs éligibles))), au moins ceil(restant/2) si immediateScoringCarrier non nul. Seules expansions réellement consommées imputées au budget global. B/C inchangés. Choix expérimental non calibré, risque de couverture insuffisante par activation; ne garantit pas quatre activations ni réserve permanente. playTurnA direct via chooseA non modifié : expérimentation limitée au chemin search A (simulateMatch/diagnoseTurn/playTurnLevel). R05.4.5 en attente : Pull, build, tests ciblés existants et diagnostic mêmes graines; chronométrer. Aucun test exécuté par Amelia. Ne pas lancer D08.8. Comparer R05.2 et R05.3, ne pas conclure sur seule baisse fallback.

### R05.4.5 — Validation intermédiaire
Build local réussi, tests 27/28 : échec assertion forwardLane deuxième case (tests/match-rerolls.test.mjs:210), fonctionnalité D08.6 neutralisée en bb14e4a. Commit cc1126e23d207776de437cb7f41ff916cde79d15 : test.skip explicite, assertion conservée, réactiver avec fonctionnalité. Aucun changement moteur. Attendu 27 pass, 1 skip, 0 fail; relancer tests et diagnostic R05.4 sans rebuild si dist inchangé. Résultats encore attendus.

## 19. R05.4.5 — Résultats allocation dynamique
Source diagnostic-r054.json, trois graines, tous 0–0. Totaux vérifiés par lecture JSON : 94 tours, 6 saturés (6,38 %), 697 décisions, 267 avec rapport fallback (38,31 %), 1 décision après saturation, 91 end avec budget initial positif, 19981 expansions principales et 22401 secours. Aucun scoring inRange/found/selected. Comparaison R05.2 : saturation 90/94, fallback 344/429, 285 décisions après saturation, 23992+42283 expansions, 1 TD. Réduction indicative expansions cumulées 36,05 %, périmètres bonus différents; décisions incluent end, fallback rapport ne signifie pas toujours substitution. R05.4 améliore disponibilité du quota, pas efficacité offensive démontrée. Durée et résultat des tests après skip non communiqués. Conserver provisoirement expérimentation pour diagnostic, sans validation définitive. R05.5 proposé : observer possession, distance du porteur, progression par tour, familles de candidats, motif fallback et quota local, distinguer absence de candidat et valeur non positive, comparer avec référence D08.3 si possible. Pas de modification moteur supplémentaire ni benchmark complet avant validation. R05.4 test D08.6 suspendu reste à réactiver avec fonctionnalité.

## 20. R05.5 — Diagnostic offensif
Validation propriétaire Continue. Commit 0bf168edc7f50841d318d875478e02914ba21d66 enrichit search.ts avec quota, counts/positive/best par famille, primarySelected, possession, carrierDistance, eligiblePlayers. Aucun changement de classement ou exécution. Commit bc9907661e86315d8776f1305d3e4cc4f2a58ec9 ajoute scripts/bb-ai-offense-diagnostic.mjs, trois graines identiques, agrégats par possession et traces par tour/décision. FallbackEnd vs fallbackRecovery inféré de primarySelected, pas preuve de substitution. Distance observée avant décision, pas résultat garanti; pas de contre-recherche indépendante. Pull, pnpm run build, node scripts/bb-ai-offense-diagnostic.mjs > diagnostic-r055.json. Comparer scores et expansions R05.4 pour vérifier neutralité. Compilation et exécution non vérifiées localement. D08.3 comparaison différée jusqu'à lecture des traces. Budget dynamique conservé provisoirement; test D08.6 suspendu. Aucun benchmark complet.


## R06.1–R06.2 — Audit de la valeur offensive (2026-12-27)

R05.5 (résultats rapportés lors de l'analyse précédente, trois graines) : scores 0-0, expansions 6388/6648/6945 identiques à R05.4 ; 142 propositions principales de fin de tour sur 284 décisions en possession, 95 remplacées par le secours. Quota local restant ne prouve pas une exploration suffisante. Aucun porteur observé à moins de dix cases de l'en-but. Échantillon étroit, pas de causalité démontrée.

Lecture de evaluation.ts, policy-a.ts et offense.ts sur main :
- F07 : valeur marginale immédiate, sans plan explicite de progression sur plusieurs tours. Urgence existante dépend du score, du temps et du rythme nécessaire ; ne pas la présenter comme absente.
- F08 : end vaut zéro ; tri global et exceptions de préparation à 85 % de la meilleure action risquée positive. Une préparation à valeur négative ne peut bénéficier de ces exceptions.
- F09 : coût de turnover 90, multiplié par urgence et activations restantes (0,8 à 1,4). Exemple analytique hors modificateurs : déplacement de trois cases à 2/3 de réussite, gain 18, coût 30, mouvement 0,75, total -18,75 avant autres termes. Ce n'est pas une trace réelle. WEIGHTS.protection=5 n'est pas directement appliqué dans evaluatePath.
- F10 : support centré sur porteur actuel, avec anticipation de deux cases et bonus de cage ; carrierSafety compare protection actuelle et destination sans plan de déplacement des soutiens. Risque de verrouillage mutuel, à démontrer.
- F11 : transferts directs avant recherche du porteur, quota partagé avec autres familles ; la présence d'un budget restant ne garantit pas la découverte de chemins utiles.
- F12 : receivingPosition valorise les réceptions, mais renvoie zéro pour stratégie off_ lorsque le porteur a déjà joué. Une préparation de réception pour le prochain tour peut ainsi être ignorée.

Orientation R07 candidate : objectif de drive selon score/temps/possession, destination intermédiaire atteignable, préparation ciblée de cette destination, progression fiable puis protection, réévaluation après activation. Conserver règles LRB6, probabilités, priorité TD certain, plafonds et déterminisme. Ne pas modifier les coefficients globalement sans preuve. Prochaine étape R06.3 : audit ciblé des chemins et des coefficients de stratégie, distinguer chemin absent et chemin rejeté ; proposer ensuite une expérience isolée. Aucun changement moteur ni test local à ce stade.
