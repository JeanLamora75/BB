# BB-SPIKE-001 — L06-B Statistiques collectives

30/11/2026 — étude de faisabilité, branche study/bb-spike-001 exclusivement. Pas de Jira, fusion main, uv, campagne ni qualification produit.

## Contrat
- Projection pure `teamStats(events, teams, officialScore?)` dans src/stats/team.ts ; agrégation des joueurs L06-A par side (0/1), y compris miroir. Les valeurs causales inconnues restent null.
- Score = TD attribués + points automatiques du moteur TurnClock.emptySetup ; ces derniers ne sont pas des TD individuels. Avec score TurnClock fourni, divergence => erreur explicite. Résultat win/draw/loss uniquement lorsque le score final est fourni par l'appelant ; simulateMatch ne le fournit qu'à la fin.
- Actions déclarées, ramassages, réceptions, lancers effectivement résolus (pas les passes interceptées avant lancer), précisions, complétions, interceptions, blocages, agressions, transmissions tentées, mises à terre, XP événementiels et relances. Une transmission déclarée n'est pas une réception réussie.
- Turnovers : premier signal dans chaque tour actif ordinaire ou bonus, ventilation par première cause journalisée ; signaux supplémentaires comptés séparément. TD séparés des turnovers d'échec. Signaux sans contexte actif dans unassigned ; pas de prétention à une classification réglementaire exhaustive.
- KO, blessures, sonnés, expulsions, récupérations KO : occurrences subies, pas individus uniques ni causalité de toutes les blessures. Relances de blocage historiques sans joueur attribuées uniquement si équipe active connue ; compteur séparé.
- Possession : champs additifs possessionObserved et possessionSide dans turn-start du Drive ; compte des débuts de tours ordinaires avec ballon détenu par équipe, quelle que soit équipe active. Ballon libre exclu des deux comptes. Pas de mesure en secondes, pas de temps de possession reconstitué. Si échantillon absent/invalide, null.
- Dés : histogrammes globaux des tirages observés D3/D6, directions D8 codées 0..7, faces de blocage 0..4, autres uniformes séparés. Ne pas recompter pass-roll, block-selected, riot, corner-convention, ni résultats de blessures d'engagement déjà enregistrés dans kickoff-random. Les histogrammes ne prouvent pas G2 et ne sont pas une attribution par équipe.
- simulateMatch expose statistics pour un match terminé, avec contrôle du score. Journal v1 préservé, aucun changement des politiques IA ou des tirages intentionnel.

## Preuves CI Murat
Base L06-A E115 : 221 tests selon preuve E114 et succès E115.
E116/E117 : tests ajoutés avant le module, exécutions en échec (phase initiale).
E119/E123 : succès de la projection intermédiaire.
E126 et E127 : commit b3280d860186cec0e752e921aa803c4158cbdd7b, jobs 141724878604 et 141724911674 ; journaux lus : 228 tests, 228 pass, 0 fail, 0 skipped.
- https://github.com/JeanLamora75/BB/actions/runs/46382554786
- https://github.com/JeanLamora75/BB/actions/runs/46382565102
Sept nouveaux tests : miroir/score automatique, déduplication turnover/bonus, dés sans double comptage, possession historique inconnue, match miroir H/H graine 42, échantillons explicites et match H/O graine 17. Les deux matchs sont des diagnostics A/A, pas une campagne.

## Réserves et suite
La cause primaire est l'ordre du journal, non une nouvelle règle LRB6. Les sources de dés non journalisées ne peuvent être reconstituées ; les distributions sont observées. Les réserves L06-A, ARB04/05, PF et G0–G4 persistent ; G5–G7 non exécutés. Aucun test local ni mobile, ni qualification multiruntime. L06-B livré sur périmètre expérimental avec réserves. Suite L06-C diagnostics IA : niveaux, budgets, expansions, décisions, profondeur effective, secours et erreurs ; séparer hypothèses et décisions réelles, temps hors hash. Ne pas modifier les politiques pour instrumenter.
