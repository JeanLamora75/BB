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
