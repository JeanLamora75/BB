# BB-SPIKE-001 — L06-D Journal et replay, incrément 1
30/11/2026. Étude de faisabilité, branche study/bb-spike-001. Aucun uv, Jira ou merge main.
## Architecture
Winston : enveloppe bb-replay-v1, eventVersion 1 préservé. Métadonnées effectifs complets, seed, premier receveur, niveaux et AI_CONFIG. J0 résultat/statistiques collectives ; J1 sélection d'événements significatifs ; J2 journal complet existant + états observés aux frontières des commandes publiques ; J3 diagnostics par tour. Narration française par modèles séparée.
Amelia : src/replay/replay.ts, intégration src/ai/match.ts. ReplayRecorder observe les commandes réelles uniquement, attache un wrapper aux mutations publiques du Drive et ignore les appels imbriqués pour capturer la frontière externe. Capture session au démarrage, préparation, tirage/résolution engagement, effectif vide et fin. Aucun tirage supplémentaire ni état hypothétique. replayAt lit une copie indépendante de l'état enregistré, vérifie version, continuité seq, ordre des frames, fin et score ; ne relance pas le moteur.
## Limites explicites
coverage=command-boundaries : pas un reducer événementiel intégral, ni preuve de chaque transition interne. Les états observés sont des instantanés de vue tactique et compteurs, pas des checkpoints permettant de reprendre le moteur. Les transitions internes d'une commande, les placements intermédiaires durant l'engagement et certaines résolutions ne sont pas intégralement capturés. Pas de vérification cryptographique, pas de schéma de validation exhaustif des archives externes ; validation structurelle minimale. Pas de replay historique v1 reconstruit arbitrairement. Taille mémoire/coût des captures et duplication du journal restent à mesurer. Pas de qualification G3/G4 ni campagne.
## Preuves
E143 : 233/233, 0 FAIL, 0 SKIP (logs consultés), base L06-C.
E145 : module isolé 233/233, 0 FAIL, 0 SKIP, https://github.com/JeanLamora75/BB/actions/runs/46384099763.
Tests spécifiques publiés b717f0ab00303e63f65862dfe729a83716174fa9 : niveaux J0-J3, lecture indépendante, sérialisation et répétabilité, rejet archives structurellement incomplètes et narration. CI E148 à confirmer.
## Suite
Compléter couverture J2 par transitions causales ou deltas explicites, contrôles indépendants et preuves sur les cas réglementaires ; ne pas qualifier un replay intégral sur les seuls instantanés. G0–G4 réservés, G5–G7 non exécutés.
