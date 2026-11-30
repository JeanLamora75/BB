# BB-SPIKE-001 — L06-A Statistiques individuelles : incrément expérimental

30 novembre 2026. Branche `study/bb-spike-001`. Aucun merge main, aucune mutation Jira. Il s'agit d'une étude de faisabilité, pas d'un PRD, MVP ou résultat de campagne.

## BMAD et cadre de décision
- John : conserver le statut de spike ; pas d'arbitrage produit.
- Mary : LRB6 EN fourni, page imprimée 26 « How to earn Star Player Points » : complétion = passe exacte attrapée par coéquipier dans la case cible ; TD 3, interception réussie 2, sortie réglementaire par blocage reçu ou donné 2, complétion 1. MVP/JPV 5 prévu par LRB6 mais explicitement hors calcul du spike ; FR utilisée pour les termes.
- Winston : maintien de `Journal` version 1 et de son `seq` ; enrichissement causal additif, projection pure distincte du moteur et de l'IA.
- Amelia : `src/stats/individual.ts`, instrumentations additives dans `src/match/drive.ts`, tests `tests/individual-stats.test.mjs`.
- Murat : contrôles CI sur SHA exact et vérification des réserves existantes.
- Camille : documentation des compteurs connus, inconnus et de la compatibilité v1.

## Contrat de projection
`individualStats(events,teams)` retourne `schema:'bb-individual-stats-v1'`, `coverage`, `players`, `limitations` et `unassigned`. Pas de tirage, mutation ni narration.
Les IDs numériques d'effectif sont 0–15 pour side 0 et 16–31 pour side 1 ; `rosterId` préfixé par l'équipe pour éviter collisions sur matchs miroirs. Un joueur sans activité est toujours présent au rapport.

Compte les déclarations d'action et leur ventilation, TD, ramassages, réceptions de toutes origines (distinctes des complétions), lancers tentés, passes précises, blocages, agressions, mises à terre subies, relances de dés équipe/compétence et relances de blocage désormais attribuées.

Le journal v1 est **étendu sans rupture de version** : `stat-contract` en ouverture de chaque drive, `pass-completed` uniquement après passe précise reçue par coéquipier dans la case visée sans rebond préalable, `interception-success` après jet d'interception réussi, `casualty-awarded` seulement après sortie sur blocage (émetteur attaquant ou défenseur selon victime), `block-reroll.player` précise l'acteur. Le compteur `eventStarPlayerPoints` = 3×TD + 1×COMP + 2×INT + 2×CAS ; il exclut explicitement JPV/MVP et progression persistante. Les événements simples `catch`, `injury` et `foul-injury` ne déclenchent pas automatiquement de XP.

Pour les journaux historiques sans contrat causal sur tous leurs drives, `coverage='legacy-incomplete'` et les champs `completedPasses`, `interceptions`, `casualtiesCredited`, `eventStarPlayerPoints` sont `null` (inconnus, jamais 0 arbitraire). `injuriesCaused` et `starPlayerPoints` complets restent `null` car les causes d'autres blessures et le MVP sont non couverts. Le détail de `unassigned` signale les relances de blocage sans auteur et événements sans attribution. Cette politique garantit la non-invention de compteurs historiques.

## Vérifications effectives
- E94, commit `2c15d1556579768e1a68af280c744b0c1be329b2` : 216/216 PASS, base avant L06.
- E103, commit `a24b8f3f6d7a90667a1c7b103f687e031154c9b6` : 219/219 PASS (premier incrément conservateur).
- E112, commit `18dd7df37a2beb7b0bbd735277841cec12ff5f5a` : **221 tests, 221 PASS, 0 FAIL, 0 SKIP**, contrôle type strict, build et installation figée PASS : https://github.com/JeanLamora75/BB/actions/runs/46381720211.
- Des CI intermédiaires ont échoué à la compilation (TS6133 et TS2322), puis corrigées sur la même branche ; ne pas les masquer. Les validations finales sont celles du SHA indiqué.
- Couverture des tests : événements sans double comptage, identité miroir, deux drives, contrats historiques incomplets, complétion effective depuis le moteur, attribution XP synthétique et exclusion d'une agression. Aucun test mobile/navigateur et aucune campagne G3/G4 exécutés.

## Réserves conservées
1. Vérifier avec Mary la matrice complète d'attribution des sorties (cas particuliers compétences, poussées/public, dommages indirects) ; les événements directs de blocage couvrent seulement les cas observables dans ce moteur réduit.
2. `injuriesCaused` toutes origines n'est pas disponible ; les blessures reçues ne prouvent pas l'auteur.
3. Les données historiques avant instrumentations ne doivent pas produire de complétion/XP supposés.
4. Pas de qualification G3 (100 graines, replay et multi-runtime), G4 (scénarios tactiques), G5–G7 ; les gates G0–G2 conservent leurs réserves préexistantes.
5. Avant L06-B, figer la distinction score/statistiques match/événements et auditer les doubles événements de turnover.

Les étapes suivantes restent L06-B (collectives), L06-C (diagnostics IA), L06-D (journal/replay), L06-E (export/déterminisme). Aucun GO de faisabilité n'est revendiqué.
