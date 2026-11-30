# Amelia — Mandat d'implémentation du spike BB-SPIKE-001
Autorisation du porteur : périmètre validé et préparation du protocole puis réalisation effective. Ce mandat ne crée pas de stories Jira et ne décide pas du MVP produit. Branche dédiée, PR, aucun uv. Les agents BMAD sont des rôles instruits et non des processus autonomes.
## Lots ordonnés
L01 socle TypeScript/pnpm, CI, structures de terrain, rosters, RNG, événements et tests G0/G2 unitaires. 
L02 machine à états, placements, tours, déplacement/ballon, météo et kickoff, tests règle.
L03 blocages/blitz, soutiens, poussées, blessures, fautes, KO et relances, tests règle.
L04 passe/interception/transmission, 7 compétences, interactions, couverture complète PF-01..09, matrice G1.
L05 pathfinding optimisé et référence exhaustive, utility A, modèles et planification B/C, compteurs budgets, scénarios G4.
L06 journal J0..J3, statistiques, replay, export et tests déterminisme G3.
L07 laboratoire Web/CLI, Worker, Test-BB-Lab.bat sans IDE/admin, tests offline/UI, campagnes et mesures G5..G7.
L08 audit indépendant Murat, correction des écarts, rapport de faisabilité sans extrapolation.
## Contrat de livraison
Chaque lot : tests d'abord, code réel, exécution des tests, commit et preuves. Ne pas simuler un match non couvert ; tant que PF-01..09 incomplet, marquer moteur incomplet et interdire de présenter résultats comme LRB6 complet. Les gates sont des dépendances de qualification, pas des obligations de prétendre leur exécution. Aucun test mobile supposé. Lire decisions.md, etude-technique.md, perimetre-fonctionnel.md et protocole-experimental.md. 
## Adaptation BMAD
Skill bmad-build exige le rendu via uv, puis HALT en cas d'indisponibilité ; contrainte explicite BB interdit uv. Aucun rendu ni workflow bmad-build exécuté. Mandat écrit remis à Amelia dans le contexte conversationnel ; pas de processus autonome ni de lancement de code dans ce commit. Une exécution manuelle adaptée devra être distinguée du workflow officiel, avec accord sur cette adaptation si nécessaire.
## Actualisation 30/11/2026
L01–L05 implémentés avec réserves, E94 216/216. Lire [passation-L06](passation-L06.md) et [plan-L06](plan-L06.md) avant reprise. G0–G4 non entièrement qualifiés ; pas de campagne officielle. Les règles du mandat restent inchangées.
