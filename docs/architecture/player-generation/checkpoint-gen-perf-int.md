# Checkpoint BMAD — GEN-PERF clôturé / reprise INT

2026-12-16 — Amelia — spike/player-generation.
Moteur gelé : 66ae72d79fa0bf6c0687256e37168910379a302a. Dossier : [qualification GEN-PERF](qualification-gen-perf.md).
1449/1449 prévisualisations acquises, 20/20 mesures PERF08, 100 joueurs en 4,5414 s médian. Clôture limitée au périmètre mesuré, réserves acceptées. Ne pas rejouer les campagnes.

## Reprise INT01–06
- INT01 : cadrage documentaire antérieur validé ; préconditions opérationnelles à revérifier (têtes main/GEN, ancêtres POR01–06, divergence, chemins en conflit, état local et ressources). Les anciens SHA et chiffres de divergence ne sont pas des preuves actuelles.
- INT02 : préparer une branche d'intégration isolée issue de main, fusion conservant l'historique GEN, sans fusion séparée des POR déjà ancêtres. Non commencé ; aucune branche créée dans cette clôture.
- INT03 : vérifier ressources, World Map, archives, références, build et intégrité des chemins.
- INT04 : tests ciblés sur frontières d'intégration uniquement ; réutiliser R2, EXT et PERF.
- INT05 : recette Windows réelle avant fusion finale ; préserver installation portable, joueurs et PostgreSQL. Migration réelle distincte déjà rapportée réussie sur PC ; ne pas la rejouer automatiquement. Restauration des sauvegardes non démontrée.
- INT06 : préparer PR et dossier de décision ; fusion main uniquement après autorisation explicite.

## Arbitrages INT-A01–06 conservés
Data Studio admin indépendant des futurs services de jeu ; R25-04 et R25-08-M ouverts ; POR06 non globalement clôturé ; migration réelle séparément autorisée ; recette Windows préalable ; réutilisation des preuves. Préserver R25-08-D-DEP, D150/CA120 partiels, GAP12, GAP28, POR07/POR08 suspendus et les six réserves UX. Les dix risques et quinze critères INT antérieurs restent applicables ; leurs formulations originales devront être reprises à INT01, pas reconstituées ici.

## Prochaine action
Amelia : reprendre exclusivement INT01 opérationnel en lecture seule, vérifier les préconditions actuelles et consolider la transmission INT02. Aucun changement de branche, main, Jira, moteur ou données sans autorisation correspondante. Aucun autre agent ni workflow activé.
