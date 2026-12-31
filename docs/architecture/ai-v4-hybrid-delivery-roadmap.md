# V4-HYBRID — livraison autonome puis intégration BB
29 décembre 2026 — Amelia seule, BMAD. A0 en cours.
## Mandat
**Objectif impératif :** construire un moteur V4 autonome LUGL/Drefsante, entièrement réécrit, reproduisant fidèlement les méthodes des deux références jusqu'à l'équivalence complète. Périmètre exclusif : V4 et ses deux références natives. Toute lecture, analyse, comparaison, qualification, modification ou investigation d'un autre moteur BB est interdite jusqu'à la simulation réussie de plusieurs matchs complets avec V4. Seules les qualifications propres à V4 sont pertinentes. Aucun élargissement de périmètre ni phase B sans validation explicite de l'utilisateur.
Livraison A : moteur autonome LUGL/Drefsante, sans dépendance décisionnelle ou réglementaire BB. Livraison B interdite avant qualification A et accord explicite utilisateur. Pas de quotas artificiels, fallback silencieux, erreur convertie en EndTurn, recherche externe ou entraînement coûteux sans accord. CI groupée, aucun test intermédiaire demandé sur PC utilisateur.
## Sources et décisions
- [LUGL BB2016](https://github.com/ssamot/LUGL-bloodbowl), révision f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31.
- Drefsante 0.8 : `references/Drefsante_AI-0.8/bloodbowl-0.8.jar`.
- Utilisateur confirme les autorisations des propriétaires pour reprendre tout ou partie du code et des principes. Licences non bloquantes selon cette déclaration, non vérifiées indépendamment; disponibilité des poids et dépendances à établir.
## Architecture directrice — décision utilisateur corrigée
Réécriture fidèle des méthodes LUGL BB2016 et Drefsante 0.8 dans un nouveau moteur autonome V4. Aucun import du moteur Rust, du moteur Java, de leurs exécuteurs ou de leurs environnements à l'exécution. Reproduire algorithmes, structures, seuils et comportements audités; ne pas inventer une troisième méthode. Livraison A sans dépendance aux moteurs décisionnels ou réglementaires BB; intégration B seulement après validation explicite A. Langage retenu pour A1 : TypeScript autonome, performance à qualifier; aucun choix imposé par l'utilisateur. Séparer état/règles autonomes, Reach, génération, projection, coordination Drefsante, évaluation LUGL, exécution et boucle réelle. Les références natives servent d'oracles de comparaison, pas de dépendances. Les poids LUGL compatibles restent utiles pour reproduire l'évaluateur réécrit; leur disponibilité n'est pas établie. Aucun remplacement arbitraire du réseau ni entraînement coûteux sans accord.
## Matrice initiale de conformité
Toutes les lignes ci-dessous : étudié via audits, non implémenté dans V4, non testé. Les références de lignes et détails des paramètres figurent dans les audits liés. Les tests sont des recettes proposées, pas des résultats.
| ID | Mécanisme / source | Reprise et recette | Phase |
|---|---|---|---|
| L01 | agents.rs 162–177, game.rs 1898–2009 | boucle réelle, activation complète, état réel distinct des projections; match reproductible | A1 |
| L02 | actions.rs 25–207 | Reach zones, probabilités locales, couches, prédécesseurs, arrêt ballon/TD, limite mouvement; comparer chemins | A2 |
| L03 | actions.rs 226–296 | sélection >5%, ballon libre >0, maxima contextuels porteur 99/70/90%, partenaires 99/75%, écran, défense; fixtures par contexte | A3 |
| L04 | actions.rs 343–377 | blocs adjacents locaux; test sans carte | A3 |
| L05 | actions.rs 378–414,451–464 | blitz approche probable, pas de frappe réservé, classement p*(2+dés signés)+bonus porteur 3, deux attaquants/cible; test classement | A3 |
| L06 | actions.rs 299–330,415–450 | passe mobile seuil 60%, bande/pression/probabilité; transmission >5%; tests directs/mobiles | A3 |
| L07 | game.rs 896–1019 | outcomes ordre natif, epsilon .01, 512 résultats/appel, agrégation des dés de blocage; distributions et coûts | A4 |
| L08 | mêmes routines | préfixe sans suite admissible : option locale maximale conserve poids; sinon omission des suites sous seuil; normalisation; mesurer masses et biais | A4 |
| L09 | learn.rs 111–194 | marge TD terminale, marge future réseau, signe camp, espérance commune, EndTurn concurrent; tests symétrie et score | A6 |
| L10 | learn.rs 61–98 | profondeur 1 tous candidats retenus, profondeur 2 optionnelle largeur 4 seuil normalisé .05; suites propres/adverses et ablations | A9 |
| L11 | dsets.rs 622–699, game.rs 746–824 | caches individuels/paires par fil et réseau, clés et symétrie; cohérence et mémoire | A6 |
| L12 | train_auto.rs 172–232, learn.rs 124–146 | Leaves concerne auto-jeu; ne pas inventer cache global match; entraînement hors périmètre sans accord | A6 |
| L13 | game.rs 588–606,1634–1714 | soutiens Guard, choix dés, relances; comparer politique Drefsante | A5/A8 |
| L14 | game.rs 1724–1894 | poussées, poursuites, interception, météo, passes/transmissions; recettes réglementaires | A8 |
| L15 | serve.rs 225–288 | contrôle fin epsilon .0001, plafond 4096; comparer exécution/projection | A4/A10 |
| D01 | DrefsanteAI.move 176–189, moveActionWhenHasBall 2604–2708 | hiérarchie possession propre/adverse/libre, action déjà choisie; tests d'ordre | A5 |
| D02 | ActionAndException 56–143 | exclusions temporaires, exceptions bloc/réception, libération; tests d'acteurs | A3/A5 |
| D03 | movePlayerWithBall 3670–3903 | TD >.60, relance >.50, dernier tour >.01; progression .69 à .99 selon contexte; tests limites | A5 |
| D04 | moveBallCarrierAtSafeScorablePosition 3910–3961 | temporisation selon score, temps, sûreté; test dernier tour et retard | A5 |
| D05 | moveActionWhenHasBall, isCanBeDoneBeforeEasyBlitzBlock 2713–2744 | protection, coins, soutiens, arbitrage porteur/combats | A5 |
| D06 | moveReceiverInSafeTouchDownArea 2227–2399, CatchUtilities 19–74 | préparation receveurs, passe/transmission, sécurité et probabilité | A5 |
| D07 | moveActionWhenNobodyHasBall, getPlayerWithHighestProbabilityToPickUpBall 4876–4916 | ramasseur réservé, deuxième joueur, nettoyage, seuil .50, protection et replanification | A5 |
| D08 | moveActionWhenOtherHasBall 751–856, moveWhenOtherIsAboutToScore 861–907 | pression, blitz, marquage receveurs, urgence .40/.30 selon branche | A5 |
| D09 | movePlayerToImproveDefensivePosition 1541–1579, UtilitiesAI.assessSquaresSafety 45–127 | couverture, menaces, préservation défenseurs; distinguer portée et trajet légal | A5 |
| D10 | UtilitiesAI.getPlayersAvailableForBlock 366–396, BlockUtilities 270–287 | détection locale, Jump Up et exclusions | A3 |
| D11 | ProbabilityToBlock$2, getBestProbability 4743–4783 | survie tour, PutKo interne, tolérance .00001, dés et soutiens; ne pas assimiler PutKo à KO | A5 |
| D12 | getBestBlockOrBlitzAction 4441–4626, moveFreePlayerToImproveBlock 2051–2185, matchAssisterAndSquare 1063–1161 | amélioration rapport force, Guard, exclusion porteur, soutien >.95, ratio final >=1 dans branche auditée; terminaison à probabilité nulle | A5 |
| D13 | Utilities.getMinMovementToGoToCase 569–599, isSquareCanBeReached 723–744 | filtre géométrique et cache distances; test faux positifs | A2 |
| D14 | getPathsToGoToSquare 3019–3024, calculatePossibleMoves 822–1043 | calcul à première demande, réutilisation par joueur, terminaison naturelle | A2 |
| D15 | evaluateNeighbour 1072–1279, PathsToGoToASquare 21–75 | variantes courtes et saut, acceptable vs meilleur; test chemin permettant frappe | A2 |
| D16 | cleanCached, FFAIProxy.updatePlayer, clearBuffersBecauseOnePlayerHasMoved | invalidations distinctes, comparaison recalcul neuf | A2 |
| D17 | DialogAI.askForReroll 75–108, askRerollForBlock 170–196 | stock, ballon, tour, choix dés et compétences | A5/A8 |
| D18 | DialogAI.askOnWhichSquarePushed, askToFollow, askUsingBribe | réactions, poussées, poursuites, agression; vérifier détails interceptions/compétences | A8 |
| D19 | movePlayerThatHasJustMoved 2749–2843, FFAIProxy.playTurn | continuation blitz, projection spécialisée ramassage, replanification réelle | A5/A8 |
| D20 | foulPlayerWithoutAskingSupport 542–637, riseUpPlayerBeforeToTakeRiskyAction 4231–4269 | faute, relevage, dégagement, libération exclusions, fin motivée | A8 |
| D21 | DrefsanteAI.init 93–145, FixedSetupTeam | placement réception/engagement, coup d'envoi; tests phases | A1/A8 |
## Divergences et risques
Reach LUGL ne garde pas toujours le trajet court permettant une frappe; reprendre variante Drefsante uniquement si elle change la faisabilité. Probabilités Reach approximatives (Dodge/Sure Feet consommables, blizzard); distinguer filtre et projection. Drefsante peut déclencher cartes pendant tri des soutiens, éviter double génération. LUGL BB2016 ne propose pas toutes les fautes/relevages/post-blitz; compléter via méthodes Drefsante, vérifier support réglementaire. Ponts des deux références peuvent transformer erreurs en fin de tour; ne pas reprendre ce comportement. Garde 4000 actions LUGL : interruption technique explicite, jamais match qualifié. Risque de boucle Drefsante à probabilité nulle et comparateur porteur incohérent : tests ciblés. Aucun gain sportif démontré.
## Feuille de route A
- A0 : sources, dépendances, modèle, matrice et architecture définitive; sortie sans mécanisme essentiel oublié ni dépendance BB. En cours.
- A1 : socle natif autonome, scénario reproductible et actions simples.
- A2 : Reach, variantes, filtres, cache à la demande; conformité et coût.
- A3 : génération complète, réduction LUGL et exclusions Drefsante; légalité et absence de doublons.
- A4 : projection sélective et masses, relances, mémoire; distributions mesurées.
- A5 : tactique Drefsante et réactions effectivement utilisées.
- A6 : évaluateur commun, profondeur 1, exécution et replanification; tour complet.
- A7 : premier match complet dès que possible, deux mi-temps, cible 60–120 s, mémoire stable, aucune interruption. Si cible manquée, profiler avant enrichissement.
- A8 : complétude règles, compétences, phases, cas rares, derniers tours.
- A9 : profondeur 2 seulement après qualification profondeur 1; gains et coût mesurés.
- A10 : tests, séries, benchmarks reproductibles et comparaison références compatibles.
- A11 : exécutable, lancement, visualisation/traces, statistiques, matrice finale, limites, documentation; STOP avant B.
## Livraison B (verrouillée)
B1 adaptateur LRB6; B2 données BB; B3 BB Lab opt-in, replays/statistiques; B4 qualification et comparaison A; B5 spécificités BB uniquement justifiées; B6 qualification finale et CI. Aucun remplacement défaut sans accord.
## Qualification
A : zéro interruption, erreur réglementaire connue, blocage ou fin par quota; reproductibilité, mémoire stable, couverture des références. Mesurer candidats générés/retenus, cartes, branches, masse omise/redistribuée, évaluations, temps phase/décision/tour/match, mémoire max, motifs d'arrêt; environnement documenté. Progression action/décision/tour/match/série/benchmark. B : >=80% participation utile (définition à figer), <=5% 0-0, cible 2–3 TD/match; zéro interruption/erreur/fin injustifiée, CI verte, dette bloquante nulle. Ne pas abaisser objectifs sans accord.
## Journal et reprise
A0 lot documentation : identité et configuration Amelia lues, audits récupérés, audit LUGL relu intégralement, matrice initiale établie. Lecture Drefsante tronquée : compléter uniquement sections manquantes nécessaires. Aucun code, test, benchmark ou CI vérifié. Dette : aucune nouvelle dette de code; matrice à affiner au niveau des paramètres et preuves sources. Statuts futurs : non étudié, étudié, non implémenté, partiel, implémenté, testé, qualifié en match, écart justifié, non applicable. Prochaine action exacte : compléter les contrats de réécriture et points Drefsante non vérifiés; les lectures natives sont des références uniquement. Si accès externe nécessite recherche nouvelle, demander accord. Si archive Drefsante indispensable et inaccessible, demander archive. Ne pas commencer A1 avant clôture A0.

## A0 — vérification native LUGL
Lecture directe à f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31 : Cargo.toml, README, Cargo.lock (b6cec9b6), Makefile (2134b80b). Rust édition 2024, minimum annoncé 1.85 à confirmer avec dépendances verrouillées. Dépendances indicatif 0.18.6, rand 0.8 small_rng, rayon 1.12.0, serde 1.0.229 derive, serde_json 1, toml 1.2.3. Compilation native sans dépendance Java/Python déclarée. Historique uniquement : Cargo.lock et données natives servent de références, pas de dépendances V4. Commandes de référence : cargo build --release --locked ; cargo test --release --locked ; target/release/blood_bowl_rl play --ruleset bb2016 --home-bot stock --away-bot stock --games 1. Non exécutées. Le Makefile fournit aussi bench et validate. Ne pas lancer setup ou sniff (entraînement). Les chemins models/bb2016.net et outputs/bb2016/latest.net renvoient 404 à cette révision; .gitignore également. Ne pas conclure à l'absence de tout checkpoint dans toutes les distributions. Demander à l'auteur ou à l'utilisateur un .net BB2016 compatible (idéalement ck_013 ou latest.net), sans entraînement ni remplacement arbitraire. Stock reste référence technique explicitement nommée. Historique : l'import natif envisagé a été explicitement rejeté par l'utilisateur; aucune copie effectuée. A0 reste ouvert : modèle, arbitrage tactique et complétude de matrice à confirmer. Aucun test, CI ou code moteur modifié dans ce lot.

## Décision utilisateur prioritaire — réécriture, pas intégration
L'utilisateur confirme que V4 doit réécrire les méthodes des deux références pour notre moteur. Annule toute proposition antérieure d'import natif, y compris engines/v4-hybrid/ comme copie du dépôt. A1 crée un socle neuf autonome; les phases A2–A11 reproduisent les méthodes, sans dépendance BB avant B. Aucun code importé à ce jour. Les commandes Cargo historiques servent uniquement à vérifier la référence, pas à construire V4.
### Contrat de convergence proposé
Drefsante fournit les priorités contextuelles et les actions préparatoires réellement exécutables, les exclusions avec exceptions et les décisions réactives. LUGL fournit la représentation des activations, les cartes partagées, la réduction native des candidats, la projection sélective et le classement commun des actions retenues. Une préparation Drefsante doit produire un candidat légal, non une simple annotation; les exclusions sont révisables après chaque activation réelle. Conserver les seuils dans leurs branches d'origine, ne pas multiplier arbitrairement les scores ni introduire un bonus de mission BB. Les arbitrages exacts entre priorité stricte et valeur commune doivent être validés par fixtures de référence avant de déclarer conformité. Profondeur 1 avant profondeur 2. Aucun budget global ou par joueur ajouté. Tests différentiels sur scénarios communs, puis tours et matchs complets. La disponibilité du réseau et son format restent ouverts; pas de promesse de reproduction sportive sans poids ou décision explicite alternative.
Prochain lot A0 : préciser contrats d'état autonome et d'évaluation réécrite, vérifier format réseau dans sources LUGL ciblées, compléter matrice et arrêter choix de langage. Aucun test ni code moteur dans ce lot.

## A0 — contrats de réécriture autonome
Choix proposé pour A1 : TypeScript indépendant, sous engines/v4-hybrid/, sans import de BB ni Rust/Java. Etat réel unique, état projeté isolé, règles BB2016 de référence, RNG reproductible injecté, actions légales et résultats distincts, transitions testables, réévaluation après activation réelle. Reach partagé et chemins paresseux, coordination Drefsante contextuelle avec réservations et préparations légales, réduction LUGL, projection sélective, valeur commune, réactions réglementaires. Pas de quota artificiel. Tester chaque contrat avant composition; aucune conformité déclarée avant tests.
Evaluateur : src/dsets.rs à f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31, lignes 335–351, 518 et 579–599. Geo, d, dp, pr et tableaux f32 : phi1_w/b, phi2_w/b, rho1_w/b, rho2_w/b, rho3_w/b, optionnels psi1_w/b, psi2_w/b. Réécrire avec Float32Array, encodage exact et caches individuels/relationnels, agrégations somme/max par camp; comparer sortie sur fixtures, avec tolérance numérique documentée. Format sérialisé .net non encore identifié (dsets.rs expose from_arrays, pas le lecteur disque). Poids indisponibles aux deux chemins testés; ne pas initialiser aléatoirement comme substitut sportif. A1 peut être préparé indépendamment du modèle; A6 qualification neuronale reste conditionnelle. A0 : contrats proposés documentés, matrice exhaustive et arbitrage exact encore non certifiés. Aucun code ni test exécuté.

## A0 — format des modèles résolu
Source exacte : LUGL src/net.rs lignes 6–8, 38–85, 88–112, révision f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31. Signature ASCII BBDEEP1 suivie de NUL (8 octets), longueur JSON u32 little-endian à offset 8, JSON UTF-8 à offset 12, puis tableaux f32 little-endian dans l'ordre arrays (couples nom/nombre de coefficients). En-tête arch dsets ou dspairs, nin, width, geo [w,h,side,o_tz,o_fl,np], dp pour dspairs, pr (défaut PAIR_R), nmax mentionné mais non consommé par lecteur Rust. Vérifier nin, géométrie, dimensions et noms attendus, limites du buffer, valeurs finies; rejeter doublons/troncature et incompatibilité explicite. BBUNTRN suivi de NUL est marqueur non entraîné, valeur future 0 dans LUGL; ne pas le substituer silencieusement au modèle qualifié. Réécriture TypeScript DataView et Float32Array, aucun runtime externe requis pour lecture/inférence. Tests synthétiques du lecteur possibles sans checkpoint; équivalence numérique réelle exige modèle compatible et oracle. src/ckpt.rs confirme index.csv donne durée réelle d'entraînement et ck_NNN est indice, non garantie de N heures. Format résolu; disponibilité poids reste ouverte pour A6, pas prérequis A1. A0 reste non certifié sur exhaustivité matrice et arbitrage; aucun code moteur ni CI dans ce lot.

## A0 — décision de passage au développement
Les 36 lignes L01–L15/D01–D21 constituent le registre initial de couverture, pas une preuve d'exhaustivité. Ajouter L16 lecteur BBDEEP1 et validation modèle (A6), L17 encodage Geo/PKey et agrégations Deep Sets exactes (A6), L18 politique Stock de référence distincte (A6/A10), L19 terminaison explicite et diagnostics (A1/A7), D22 sécurité chemin vs sécurité position vs possession (A2/A5). Toutes étudiées, non implémentées, non testées. Contrat d'arbitrage : préserver les décisions prioritaires explicitement déterminées par les branches Drefsante (notamment TD et urgence), puis appliquer les réservations/exceptions et produire les préparations légales; pour les choix non déterminés par ces branches, classer les candidats admissibles par espérance LUGL, sans bonus inventé. Si conflit ou ensemble vide, réévaluer les exceptions selon la branche source, tracer le motif, ne jamais convertir erreur en EndTurn. Ce contrat de composition est une décision V4, non une propriété démontrée des références; tests comparatifs A5/A6 obligatoires. TypeScript retenu pour A1, réécriture indépendante sous engines/v4-hybrid/. Aucun import moteur BB/Rust/Java. A0 cadrage suffisamment défini pour proposer passage A1; exhaustivité source non certifiée (audit Drefsante partiellement relu, compétences et réactions à compléter aux phases concernées). Poids entraînés non disponibles, blocage qualification A6 uniquement. Aucun code ni test réalisé. Prochaine action A1 : créer types état/action, RNG injecté, invariants et tests déterministes; pas de tactique avant socle. Validation A0 par utilisateur avant démarrage conformément au mandat; aucun changement de livraison B.

## A1 — journal de réalisation
GO utilisateur reçu. Socle autonome TypeScript créé : state.ts (72291405), state.test.ts (b8d81121), activation.ts (8125fd5d), activation.test.ts (b4d0e5a8), movement.ts (768b5d70), dice.ts (d958212f), dice.test.ts (4fbb83a1), move-checks.ts (9bdb45d4). A1 partiel : état, RNG xorshift32 choisi pour reproductibilité, cycle activation, déplacement sans jet, primitives AG/GFI, préparation des contrôles ordinaires. Aucun test exécuté, compilation et CI non vérifiées. L01/D21 restent partiels ou non implémentés selon sous-mécanisme; aucune conformité qualifiée. Préparation move-checks : ordre GFI/esquive à vérifier directement dans game.rs BB2016 avant résolution; exceptions compétences et météo non complètes. Ne pas dupliquer la légalité entre movement.ts et move-checks.ts : unifier au prochain lot. A1 reste ouvert : exécution des jets, relances, chute/armure/ballon, turnover, score/drive, mi-temps, scénario, tests. Aucune dépendance BB, aucun entraînement. Prochaine action exacte : vérifier ordre natif des jets et écrire tests de préparation, puis résoudre les transitions avec états intermédiaires explicites.


### A1.8–A1.22 — Premier jalon technique

Socle autonome : résolution des jets et relances, déplacement, blessures, rebonds, tours, TD, statuts hors terrain, préparation des drives, placement et engagement simplifiés LUGL BB2016. Sources game.rs et audits existants. Scénario déterministe intégré (3a546954). CI dédiée b6d17e18, run 52574255977 : compilation stricte réussie, 16 tests réussis, 0 échec, 112.557238 ms de tests. Qualification partielle seulement, aucun match complet. CI générale BB run 52574256034 en échec sur distribution et historical, causalité non établie. Restent notamment blocages, blitz, passes, transmissions, fautes, compétences, réactions, cycle complet des drives et événements. Prochain lot : blocages natifs LUGL, puis réactions Drefsante. Aucun passage A2/B autorisé par ce jalon.


### A1.27 — Implementation checkpoint (2026-12-29)

Status: partial implementation, qualification pending. Do not mark A1 complete.
- A1.27.1: shared dice selection for projection and sampling, explicit Drefsante policy; tests added (fb1088c, 9028347).
- A1.27.2: turn-scoped team reroll consumption and sampled block retry; tests added (d00a25b, 2056f4f, f931614). Remaining: ordinary checks, exact reroll projection.
- A1.27.3: optional follow callback, Drefsante context adapter and physical tests (9b24f65, 1d8a148, 02973ea). Remaining: qualify state predicates against reference semantics, supply genuine Reach-dependent predicates; default follow remains.
- A1.27.4: block action composition, shared blitz movement state and action boundaries (0f941e4, 366d12f, 77e1616, db5afbf, 05bdbc4, f583ed6). Remaining: rush-assisted blitz blocks, full movement resolution, scheduler and drive integration, regulatory qualification.
- A1.27.5: CI run 52582839525 for f583ed6 completed successfully: 26 tests passed, 0 failed, 0 skipped; test duration 220.833179 ms. Remaining implementation gaps above are not qualified by this result.
- No BB runtime integration. A11 and explicit authorization remain mandatory before phase B.


### A1.28–A1.29 — Qualification intermédiaire (2026-12-29)

- A1.28 : projection exacte des relances de blocage, politique ordinaire Drefsante raccordée au stock réel et au résolveur de déplacement; tests de conservation de masse, choix, priorité compétences et consommation (4091453, d6713ae, e36985c, 1513118, c12976c).
- A1.29 : blocage de blitz avec GFI, Sprint, blizzard, Sure Feet et relance partagée; déplacement physique ordinaire avec jets, ramassage, chute, blessure, rebond, turnover et TD (6b3a8d5, fb3c722, 7fdee74, 5b51ca7). Deux fixtures de blocage corrigées pour isoler le GFI de la relance tactique contre porteur (b2c3589).
- CI dédiée run 52589704882, commit b2c35893ee669cf72120294857b445a284e5653c : compilation TypeScript stricte réussie, 39/39 tests réussis, 0 échec, 0 ignoré, 240.356206 ms. Précédent run 52588894453 : 37/39, deux échecs de fixtures.
- CI générale BB run 52589704895 : échec des jobs historical (pnpm test) et distribution (Verify published precompiled distribution); node, portable-windows, smoke et morphology réussis. Échecs déjà observés au jalon A1.22; causalité exacte non établie, hors correction V4 de ce lot.
- A1 reste partiel : pas de qualification en match, pas de certification exhaustive des règles ni des prédicats Reach, compétences exceptionnelles et cycle complet à traiter. Prochain lot proposé A1.30 : projection exacte des jets ordinaires et ressources, puis raccordement des actions restantes et ordonnanceur selon la feuille de route. Aucun passage A2/B, aucune intégration BB, aucun benchmark ni test PC.


### A1.30 — Projection des jets ordinaires (2026-12-29)

Sélection commune des relances entre exécution et projection, propagation exacte des probabilités, fusion des branches par ressources et échec terminal (de2ea09). Tests analytiques et appartenance des résultats échantillonnés sur 512 graines (ea940ff). Adaptateur Drefsante projetant le stock et la disponibilité réels sans mutation du tour source (771fe76), tests contextuels et ressources (69e1143).
CI dédiée run 52591344128, commit 69e11438ed4aea3e61aaca6b16a2f36797081f4d : compilation stricte réussie, 43 tests réussis, zéro échec/ignoré, 313.930861 ms. CI générale run 52591344343 en cours au moment de la vérification.
Qualification limitée aux jets et ressources ordinaires; les transitions physiques projetées, prédicats Reach réels, compétences exceptionnelles, actions restantes et ordonnanceur restent à réaliser. Les politiques projetables doivent être indépendantes de la graine RNG. Prochaine action proposée A1.31 : projection des transitions physiques ordinaires, avec partage des règles d'exécution et traitement explicite des issues de chute/ballon. A1 reste partiel; aucune intégration BB ni qualification en match.


### A1.31 — Projection physique des déplacements ordinaires (2026-12-29)

Projection armure/blessure avec règles partagées (9f33f50), vérification exhaustive des 48 configurations et 1296 combinaisons par configuration (4f915b3). Projection rebonds/réceptions/renvois avec fusion des états et masse résiduelle explicite au garde-fou existant de 128 transitions (359b489, 3635440). Composition des jets, blessures, ballon et frontières d'action dans projectMoveStep, helpers physiques communs avec l'exécution (4fe771e), tests d'intégration et appartenance des états échantillonnés (1c80b2d).
CI dédiée run 52593722321, commit 1c80b2de7ddc5628c2e579bc6a20e9e067c49c2b : compilation réussie, 53/53 tests, zéro échec/ignoré, 570.55732 ms. CI générale run 52593722384 : historical (Run pnpm test) et distribution (Verify published precompiled distribution) en échec; node, morphology, smoke et portable-windows réussis. Cause exacte non établie; mêmes étapes en échec aux qualifications antérieures.
Périmètre limité aux déplacements ordinaires et règles actuellement implémentées; résidu ballon non redistribué, pas de qualification en match. A1.32 proposé : projection physique des blocages avec partage des transitions et conservation des ressources/probabilités. A1 reste partiel, A2/B non engagés, aucune intégration BB.


### A1.32 — Projection physique des blocages (2026-12-29)

Primitives physiques communes (9059471), projection des poussées en chaîne, public et follow-up par branche (326aa1d), blessures, possession et turnover (818c34c), composition avec distribution et relances Drefsante et frontière d'action commune (2545a65). Trois tests supplémentaires (63179df) : masse, ressources, immutabilité, 512 comparaisons action et 128 comparaisons sortie public.
CI dédiée 52596351990 sur 63179df422f4482c4328148e51c471e08e17a9cc : compilation réussie, 56/56 tests, zéro échec/ignoré, 658.108896 ms. CI générale 52596351900 encore en cours lors du contrôle.
Qualification limitée au périmètre testé. A1.33 proposé : projection des blitz avec rush, tests spécifiques des chaînes de poussées, cohérence des ressources et frontières. A1 reste partiel; A2 et B non engagés, aucune intégration BB.


### A1.33 — Projection des blitz avec sprint (2026-12-29)

Composition des projections rush/blocage et chute en cas d'échec (1f79544), tests de stock partagé, Sure Feet, Sprint et Blizzard (8900840), chaînes de poussées et Stand Firm (3ace518), concordance sur 1536 échantillons répartis entre trois configurations (2abe27b).
CI dédiée 52597354222 sur 2abe27b87997261fd175fd91124384479fcfda04 : compilation réussie, 61/61 tests, zéro échec/ignoré, 940.535938 ms. CI générale 52597354205 en cours lors du contrôle.
A1.33 qualifié sur le périmètre implémenté; ne constitue pas une qualification exhaustive LRB6 ni en match. A1 reste partiel. Prochaine étape proposée : vérifier les critères A1 restant ouverts dans la feuille de route avant de choisir le prochain lot réglementaire. A2/B non engagés, aucune intégration BB.


### A1.34 — Ordonnanceur autonome
Scheduler (9f5bacd), placement/engagement (09e62a2), cycle d'action et persistance des compétences (377ab82), scénario scripté reproductible sur 32 tours (6486385).
CI dédiée 52598295680 : compilation réussie, 62/62 tests, zéro échec/ignoré, 949.448286 ms. CI générale 52598295683 en échec : distribution, historical. Causalité non établie.
Scénario de cycle de vie, non match tactique : les fins de tour sont explicites, les déplacements/blocages ne sont pas exercés par ce scénario. Prochain lot A1.35 : tests d'intégration ciblés du cycle avec déplacement, turnover et touchdown, vérifier les frontières et critères de sortie A1 avant A2. Compétences exceptionnelles et événements d'engagement restent A8; aucune intégration BB.


### A1.35 — Qualification du socle autonome
Tests intégrés déplacement/TD (ab52c29), turnover et relance (15ae677), blocage/blitz (ef77b95). CI V4 52600565031 : 67/67, zéro échec/ignoré, 1004.699146 ms. CI générale 52600565023 en cours.
Critères A1 initiaux : socle autonome, scénario reproductible et actions simples exercées en CI : satisfaits sur le périmètre actuel. A1 clôturé comme jalon technique, non comme certification LRB6 ou match tactique. L01/D21 restent partiels pour les comportements non exercés; passes, transmissions, fautes, compétences et engagement complet restent à raccorder aux phases prévues. Aucun gain sportif démontré. A2 ouvert : reprendre les contrats Reach L02/D13–D16 dans les audits existants, puis implémenter cartes et variantes, cache à la demande et invalidation, tests de chemins et coûts. Pas de nouvelle recherche ni intégration BB. B verrouillé.


### A2.4.4 — Contrat de variantes et limite de fidélité
Audit Drefsante existant : evaluateNeighbour 1072–1279 et PathsToGoToASquare.isPotentiallyBestParcoursOfThisSize 21–75 distinguent meilleur/acceptable, longueur, probabilité et disponibilité du saut. Le résumé ne fournit pas les conditions booléennes exactes. Les commits 093f3f2, 6fd922c, e80edf2 implémentent uniquement le sous-ensemble ordinaire longueur/probabilité, avec exclusion des cycles. Ne pas présenter cette sélection comme équivalente à la méthode native ni comme Pareto exact (historique des cases visitées non conservé dans les clés). Reprise ciblée du bytecode de ces méthodes requise avant certification Drefsante; aucune heuristique de substitution. A2.4 reste partiel. A2.5 cache à la demande peut avancer indépendamment, avec invalidation sur changement d'état et options. A2 ne sera pas déclaré intégralement qualifié tant que ces écarts ne seront pas résolus ou explicitement reportés.


### A2.6.1 — Qualification intermédiaire Reach
CI V4 52605830911 (#69), commit 93cb741 : 75/75, 0 échec, 0 ignoré, 848.311493 ms. Huit nouveaux tests Reach et cache validés. CI générale 52605831102 : historical=failure; node=success; distribution=failure; smoke=success; morphology=success; portable-windows=success. A2 reste partiel : critères natifs Drefsante, sauts et probabilités avec compétences à qualifier; aucune performance en match démontrée. Prochaine étape : lecture ciblée du bytecode Drefsante pour A2.4, sans nouvel audit global.


### A2.6.6 — Qualification Reach ordinaire
CI V4 52607517845 (#73), commit 697bfc8 : 82/82, zéro échec/ignoré, 652.355212 ms. CI générale 52607517763 en cours. Politique Drefsante d272677, tests 317febc, raccordement e897318, intégration 697bfc8. Tests internes réussis, pas de preuve indépendante d'équivalence bytecode. Reach ordinaire LUGL et Drefsante, reconstruction et cache qualifiés sur le périmètre testé. A2 reste partiel : sauts, relances/compétences dans les probabilités, présélection par couche et ordre natif Drefsante, distinction meilleur/acceptable au-delà du cas ordinaire. Ne pas considérer les estimations locales comme probabilités exactes. Prochaine étape A2.7 : raccorder les probabilités de parcours aux ressources de compétences déjà modélisées, en distinguant estimation native et projection exacte; vérifier les contrats natifs avant toute modification. A3 et B non engagés.


### A2.7.4 — Qualification des projections de parcours
CI V4 52608400329 (#77), commit b5773df : 86/86, zéro échec/ignoré, 953.802724 ms. CI générale 52608400326 en cours. Modules 7904440, 477994d, 1df7f42, b5773df : projection conditionnelle des checks ordinaires, consommation persistante Dodge/Sure Feet/Sure Hands et relance collective, annotation indépendante du classement Reach. Aucun changement de classement natif. Limites : état initial des ressources fourni par appelant, contrôle d'origine non suffisant pour prouver identité du snapshot, météo ramassage et transitions physiques hors module. A2.7 qualifié sur ce périmètre. A2 reste partiel. A2.8 : traiter les sauts et leur disponibilité dans les parcours selon les contrats documentés des moteurs de référence, sans inventer de règles ni déclarer une équivalence non démontrée. A3 et B non engagés.


### A2.8 — Leap : qualification du socle (2026-12-29)

- Propagation Drefsante par coût de mouvement, distinction des arêtes move/leap, disponibilité du saut dans le cache, reconstruction typée et projection conditionnelle avec ressources persistantes.
- Exécution et projection physique mutualisées avec les déplacements ordinaires.
- CI V4 #89, commit 86f71bf67cffccdd8a25c23d92f392a203474c61, run 52611651330 : compilation réussie, 93 tests réussis, 0 échec, 0 ignoré, 1438.309716 ms. CI générale 52611651205 encore en cours lors du contrôle.
- A2.8 : socle technique qualifié, pas équivalence native ni conformité LRB6 intégrale. Restent notamment la validation de l'ordre des jets et de la case de chute lors d'un rush associé au saut, les cas ballon/TD, les compétences exceptionnelles, et les limites de présélection par couche et historique des cases visitées.
- Suite : qualification ciblée de ces cas et raccordements avant clôture A2. Aucune intégration BB ; B reste verrouillé.


### A2.9.3 — Qualification groupée (2026-12-29)

CI V4 #91, run 52612552176, commit ea762dcf6b4f54b19fd6aa9f67d13fbd50e7aab5 : 99/99 tests réussis, 0 échec, 0 ignoré, 1356.381449 ms. Six nouveaux tests couvrent ballon, touchdown, rush, blizzard et mouvement restant. L'ordre des jets testé caractérise l'implémentation actuelle, sans établir l'équivalence réglementaire de la case de chute.
CI générale 52612554718 : node, smoke, portable-windows et morphology réussis ; historical et distribution en échec comme précédemment, causalité non réexaminée.
Suite A2.9.4 : vérifier les prédicats et la conservation des variantes Drefsante à partir du bytecode disponible, sans nouvelle recherche ni heuristique arbitraire. A2 reste ouvert ; B verrouillé.


### A2.9.4 — Vérification directe du prédicat Drefsante

Archive fournie Drefsante_AI-0.8(5).zip, bloodbowl-0.8.jar, javap -c -p be.drefsante.bloodbowl.model.utilities.PathsToGoToASquare. Méthode isPotentiallyBestParcoursOfThisSize, offsets 0–200 : tolérance 1e-4 ; branches 30–99 (coût inférieur ou égal, probabilité supérieure, préservation du parcours sans Leap), 102–147 (tolérance sans Leap contre Leap), 150–163 (rejet à coût égal), 164–188 (rejet si parcours acceptable plus court sauf Leap déjà utilisé contre candidat sans Leap). Correspondance des branches avec drefsante-path-policy.ts établie ; aucune modification du prédicat nécessaire. Limites : HashSet natif versus ordre de tableau V4, mutations pendant comparaison, présélection par couche et sélection bestParcours distincte non qualifiées. Prochaine étape : examiner le mécanisme natif d'insertion et de sélection du meilleur parcours, puis adapter uniquement les divergences démontrées.


### A2.9.8 — Qualification de la politique d'insertion
- CI V4 #104, run 52617553688, commit d1551b2 : 111/111, 0 échec, 0 ignoré, 1222.780895 ms.
- Comparateur, insertion conditionnelle, meilleur mémorisé et alternatives raccordés. Les tests V4 existants ont été adaptés au changement de comportement (trois chemins retenus sur la destination marquée, meilleur de coût quatre).
- Cette qualification est interne, pas une preuve d'équivalence native. Restent notamment les gardes de evaluateNeighbour, l'ordre de propagation, la présélection par couche et la gestion des invalidations de préfixes.
- CI générale #2084, run 52617553624 : historical et distribution en échec; node, portable-windows, morphology et smoke réussis. Causalité V4 non établie.
- Suite A2.9.9 : qualifier les gardes et la propagation sur le bytecode disponible, sans nouvelle recherche externe. A3 et intégration BB non ouverts par cette qualification.

### A2.9.9 — Invalidation de préfixes
- Vérification directe via javap de PathsToGoToASquare.removeParcoursStartingBy : offsets 11–74 préparation du préfixe, 100–115 égalité destination Leap, 128–235 comparaison ordonnée, 240–255 invalidation, 274–336 effacement du pointeur bestParcours et invalidation globale.
- Le second argument Parcours n'est pas lu par cette méthode. Les flags best stockés ne sont pas explicitement effacés.
- Aucun appel à removeParcoursStartingBy trouvé dans le désassemblage Utilities consulté. Ne pas déclencher artificiellement cette politique lors de chaque remplacement de meilleur chemin.
- Fonction isolée et quatre tests disponibles; raccordement suspendu jusqu'à identification d'un appelant réel. Poursuivre les gardes de propagation indépendamment.


### A2.9.10 — Qualification exclusions et cache
- CI V4 #110, run 52620963474, commit 4bffaa2 : 119/119, 0 échec, 0 ignoré, 929.025577 ms.
- Exclusions explicites des destinations ordinaires et Leap, normalisation des ensembles dans la clé du cache Drefsante, tests de non-contamination LUGL.
- Invalidation des préfixes testée isolément; déclencheur natif non identifié, non raccordée.
- CI générale #2092 en cours au moment de la consultation.
- A2.9.11 : distinguer déduplication exacte des séquences et présélection par coût/destination/Leap; qualifier l'ordre de propagation. Ne pas assimiler cette CI à une équivalence native ni à une qualification tactique. A3 reste à ouvrir.


### A2.9.11 — Identité et présélection
- Identité par ensemble de cases et destination Leap; raccordement aux doublons stockés et aux couches. Présélection probabiliste par destination/coût/Leap supprimée (1c5ee32).
- CI V4 #115, run 52622583044 : 123/123, 0 échec, 0 ignoré, 1286.165152 ms. Comparaison avec 929.025577 ms sur 119 tests : non assimilable à un benchmark Reach.
- CI générale #2098 : distribution et historical en échec; smoke, node, morphology, portable-windows réussis. Causalité non établie.
- A2.9.12 : qualifier la représentation native des cases, l'ordre de propagation et les gardes restantes par lecture ciblée du bytecode déjà disponible. Pas de plafond arbitraire. A2 non clôturé.


### A2.9.12.1 — Ordonnancement natif
Lecture locale ciblée du bytecode Utilities.calculatePossibleMoves (Drefsante 0.8).
- 26–140 : ensemble des cases occupées des deux équipes; 143–166 : budget et sortie si nul.
- 167–211 : Leap disponible hors QUICK_SNAP, compétence non utilisée, budget >=2; filtre de portée.
- 235–249 : LinkedHashSet des destinations à inspecter; 260–423 : initialisation voisins ordinaires, stockage du meilleur parcours; 360–383 : ajout de la destination aux exclusions si probabilité strictement >0.99; 408–413 : addNewCaseToInspect.
- 426–675 : initialisation Leap après voisins ordinaires.
- 678–732 : parcours origine si joueur non terminé.
- 770–853 : copie HashSet de la liste de travail, itération des destinations et parcours acceptables de coût inférieur au budget.
- 856–954 : extension ordinaire; 957–1032 : extension Leap si non consommé et budget suffisant.
- Divergence V4 : couches par coût et origine non publiée. Avant raccordement du seuil 0.99, vérifier ses autres usages et les conditions de réinscription dans la liste de travail; ne pas l'appliquer comme plafond global. Prochaine étape : fin de boucle 1034–1271 et addNewCaseToInspect.


### A2.9.12.2 — Liste de travail et filtre Leap
Bytecode local Utilities, vérifié directement.
- addNewCaseToInspect 0–14 : ajoute tous les voisins de la destination au Set fourni.
- calculatePossibleMoves 770–790 : copie de la liste courante dans HashSet, itération de la liste originale (correction de la formulation A2.9.12.1 : la copie n'est pas la collection itérée).
- 1014–1183 : si départ et arrivée sans zone de tacle adverse, rejeter Leap vers voisin immédiat ou si un voisin commun est libre et sans zone adverse. Sinon conserver le candidat pour evaluateNeighbour.
- 1253–1273 : retirer les exclusions de la copie enrichie, trier par distance à l'origine, poursuivre si le booléen de terminaison est faux.
- 1276–1281 : post-traitement BloodLust, non transposé ici.
- evaluateNeighbour 744–756 : stockage puis ajout des voisins à la liste suivante.
- Prochaine étape : transposer le filtre Leap d'extension (distinct de l'initialisation), avec tests; puis vérifier le comparateur de tri et les transitions exactes du booléen avant remplacement de la boucle V4.


### A2.9.12.7 — Qualification filtre Leap
- Filtre des extensions Leap redondantes, hors initialisation, raccordé à Reach Drefsante (fe132dc); tests unitaires et intégration.
- CI V4 #119 run 52624014686 commit 360ea54 : 128/128, 0 échec, 0 ignoré, 1032.771564 ms.
- Comparaison indicative avec #115 (1286.165152 ms, 123 tests), baisse 19.7 %, non attribuable avec certitude au filtre sans benchmark isolé.
- CI générale #2105 en cours lors de la consultation.
- A2.9.13 : vérifier le comparateur de distance, les transitions de terminaison et les exclusions dynamiques dans le bytecode local avant transposition de la liste de travail. A2 non clôturé.


### A2.9.13.1 — Vérification locale des passes
- Utilities.calculatePossibleMoves 744–745 initialise le booléen à faux; 770–771 le remet à vrai au début de chaque passe; 1271–1273 boucle si faux.
- evaluateNeighbour 637–643 et 664–677 : exemples de remise à faux lors de l'acceptation. 697–743 : exclusion de la case source si écart de probabilité <=1e-5, coût égal au minimum calculé et absence de Leap.
- Correction A2.9.12.2 : 744–750 stocke le parcours; 751–756 ajoute les voisins même sur certaines branches de rejet (saut vers 751). Ne pas limiter cette inscription aux seuls parcours acceptés.
- sortSquareByDistanceToReference 37–61 : distance calculée par getMinMovementToGoToCase(false, origine, destination, true), et non par distance géométrique supposée. 80–96 : Collections.sort avec Utilities$1, puis LinkedHashSet.
- Prochaine étape : lire Utilities$1 et getMinMovementToGoToCase pour transposer le tri exact; aucune modification de propagation dans ce commit.

### R2 — Qualification intermédiaire des probabilités et des passes

- CI V4 #141, run 52628570123, commit 6b354f18c7e96dac12a680c07d0eb4f54a756a18 : 145 tests réussis, 0 échec, 0 ignoré, 1226.75545 ms.
- Propagation par passes, exclusions, calcul probabiliste et disponibilité initiale des compétences intégrés et testés en interne.
- R2.1 : qualification interne acquise, fidélité native non démontrée. R2.2 : terminaison, réinscription et invalidation des préfixes à vérifier contre la référence. R2.3 : comparaison différentielle obligatoire. R2.4 : performances. R2.5 : clôture documentée.
- A2/R2 reste ouvert. Aucune déclaration d'équivalence complète ni ouverture d'A3 sur la seule base de la CI.

### R2.2 — Vérification ciblée du bytecode Drefsante 0.8

- Utilities.evaluateNeighbour, offsets 697–743 : exclusion de la case source (argument 1), écart absolu <= 1e-5, taille égale à la référence locale 17, sans Leap.
- Offsets 744–756 : addParcours puis addNewCaseToInspect(argument 4). La réinscription est distincte de l'acceptation.
- PathsToGoToASquare.removeParcoursStartingBy existe ; aucun appel trouvé dans le bytecode de Utilities. Ne pas inventer de déclencheur Reach. La recherche d'appelants hors Utilities reste ouverte si nécessaire.
- La déduplication globale et la conservation des parcours rejetés restent des points de conformité à qualifier ; aucune équivalence déclarée.

- R2.2 CI V4 #143 (52629351074), commit adcbf6bf3d5f4e2327d660989ab3f13fa5986ae2 : 145/145, 0 échec, 0 ignoré, 2043.074114 ms contre 1226.75545 ms au run #141. Observation non contrôlée, à mesurer en R2.4. CI générale #2132 annulée. La qualification interne ne prouve pas l'équivalence native ; déduplication et déclencheurs restent ouverts.

- R2.2 : CI V4 #146 (52630346974), commit 9b82f32e13c916f7796e81678c48eb5b0f518743 : 147/147, 0 échec, 0 ignoré, 1794.632262 ms. CI générale #2137 en cours lors du relevé. Qualification interne acquise ; R2.3 doit comparer les résultats aux références exécutables sur des états identiques (destinations, coûts, probabilités, alternatives, ordre et exclusions). Les différences de parcours et de politique doivent être documentées et corrigées avant clôture R2. Aucun passage à A3 ni intégration BB.

- R2.3 : ReachEnemyOracle exécuté localement sous OpenJDK 21.0.12.1, 80 lignes de résultats (MA 2, adversaire adjacent). JAR SHA-256 `657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157`. SHA-256 des lignes CSV numériques, LF final inclus : `aad152d44886286f37f909c237619f4f2b9fce8440094f19745cab81e14302da`. Commande : `java -Djava.awt.headless=true -cp bb-dref.jar:. ReachEnemyOracle | grep -E '^[0-9]+,' | sha256sum`. CI V4 #159 en cours au relevé ; aucune équivalence déclarée.

- R2.3 : CI V4 #160 (52632659745), 191/191 tests, 0 échec, 0 ignoré, 1891.544942 ms. Comparaisons des cartes natives terrain vide et adversaire adjacent réussies. ReachEnemyOracle réexécuté localement : 80 entrées conformes aux groupes de référence. Qualification limitée à ces scénarios ; compétences, autres configurations et LUGL restent à qualifier avant clôture R2.3.

- R2.3 : CI V4 #162 (52633210635) 195/195, 1914.636249 ms ; #164 (52633444497) 196/196, 1863.014136 ms ; zéro échec et zéro ignoré. Les cinq fixtures de compétences passent, dont Break Tackle ST4. La conformité des fixtures au JAR doit être vérifiée indépendamment avant de conclure à l'équivalence native complète. CI générale #2158 en échec, cause non examinée. Restent les configurations multi-adversaires et LUGL.

- R2.3 : CI V4 #171 (52710817837), 205/205 tests, 0 échec, 0 ignoré, 3326.443799 ms. Cinq tests de caractérisation LUGL conformes aux attentes de l'audit. Aucun oracle Rust original exécuté : sources LUGL et cargo absents du conteneur local. Ne pas assimiler caractérisation et équivalence différentielle. R2.3 reste ouvert.

- R2.3 : récupération autorisée de `ssamot/LUGL-bloodbowl@f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31:src/actions.rs`, blob `1f6e87c5a919af05450e37b4daed472526e9f32d`. Reach natif BB2016 : f32, MAXS=12, budget MA moins 3 si Prone (minimum 0), Sprint +3 sinon +2, p_with_rr pour Dodge et Sure Feet, rush 5/6 sans météo, zones des adversaires Standing et alert(), ordre DIRS natif. BB2025 et ses sauts distincts hors qualification BB2016. Les tests Blizzard actuels caractérisent V4 et non LUGL natif. Préserver la projection réglementaire distincte ; vérifier les helpers game.rs et préparer oracle Rust avant clôture.

- R2.3 : oracle Rust LUGL original au commit f5c107d exécuté avec succès via workflow V4 LUGL native oracle #1 (52712099814). Compilation et export des sept scénarios empty, marked, dodge, distracted, surefeet, prone, loose réussis ; artifact lugl-native-reach. Comparaison V4 des destinations, coûts, bits f32 et chemins encore à implémenter. Aucune équivalence différentielle déclarée.

- R2.3 : workflow V4 LUGL native oracle #2 (52712681273), job 163138552759, succès. Comparaison exacte Rust f5c107d / V4 b58a78d : empty 80, marked 79, dodge 79, distracted 79, surefeet 80, prone 48, loose 80, total 525 destinations, zéro divergence de coût, bits f32 ou chemin. Artifact 18224626904 SHA256 e1dc4c89379a6c1a3126aa655ebee30c0400cf68796275339806e46d44003180. Qualification limitée aux sept scénarios ; étendre aux configurations complexes et vérifier indépendamment les fixtures Drefsante avant clôture R2.3.

- R2.3 : qualification LUGL étendue #5 (52713507489) réussie : 858 destinations sur dix scénarios, zéro divergence ; dense 189, sprint 120, edge 24 en complément des 525 précédentes. Qualification limitée aux scénarios exécutés. CI générale #2185 (52713507643) en échec, cause non examinée. Priorité suivante : vérification indépendante des oracles Drefsante.

- R2.3 : exécution indépendante locale des oracles Java ReachMultiOracle et ReachOpponentSkillOracle réussie avec OpenJDK 21.0.12.1 et JAR SHA256 657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157. Exports natifs : multi 79, Tackle 80, PrehensileTail 80, Tentacles 80, total 319. Comparaison exhaustive des exports aux fixtures TypeScript encore à réaliser ; aucune équivalence supplémentaire déclarée.

- R2.3 : recompilation et exécution locale constatées des deux oracles Java (JAR SHA256 657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157). Regroupement des CSV par coût et probabilité : les listes de cases concordent avec les fixtures multi, Tackle, PrehensileTail et Tentacles (319 entrées). Comparaison des groupes par inspection ; le script compare-drefsante-fixtures.mjs reste à exécuter de bout en bout. Qualification limitée à ces scénarios.

- R2.3 : nouvelle compilation javac et exécution Java locale le 30 décembre ; SHA256 du JAR confirmé. Les groupes complets (coût, probabilité, identifiants) des 319 lignes multi/Tackle/PrehensileTail/Tentacles correspondent aux fixtures GitHub par inspection. Le comparateur JavaScript de bout en bout reste non exécuté ; ne pas assimiler cette inspection à sa validation. Étendre ensuite aux compétences du joueur actif.

- R2.3 : exécution locale effective de ReachSkillOracle avec OpenJDK 21.0.12.1, JAR SHA256 657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157. Dodge, SureFeet, Leap, BreakTackle ST3 et ST4 : 80 lignes CSV chacun, total 400. Comparaison individuelle aux fixtures encore à effectuer.

- R2.3 : compilation locale javac des trois classes ReachMultiOracle, ReachOpponentSkillOracle et ReachSkillOracle, puis neuf exécutions Java headless réellement constatées. JAR SHA256 confirmé 657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157. Les 719 lignes regroupées par coût/probabilité correspondent par inspection aux fixtures GitHub. Avec les 858 comparaisons LUGL automatisées, 1577 entrées qualifiées sur ces scénarios. Le comparateur JS complet reste à exécuter ; aucune preuve universelle d'équivalence.

- R2.3 : vérification automatisée effective : javac puis neuf exécutions Java locales, comparaison des empreintes FNV-1a 32 bits des triplets (case, coût, probabilité arrondie à 10^-12), triés par case, avec les fixtures main. Résultats (nombre, empreinte décimale) : Dodge (80,3045842221), SureFeet (80,3203200854), Leap (80,3205521933), BreakTackle (80,238156879), BreakTackleST4 (80,33795205), multi (79,3919479380), Tackle (80,238156879), PrehensileTail (80,2643352267), Tentacles (80,810885507). Neuf concordances sur 719 entrées. Empreinte non cryptographique : ne remplace pas le comparateur ligne par ligne ni une preuve universelle. JAR SHA256 confirmé. Prochaine étape : comparaison directe puis R2.4.

- R2.3 : comparaison directe locale Python réellement exécutée sur les neuf CSV natifs disponibles, avec références GitHub retranscrites, contrôle des identifiants, coûts, probabilités (tolérance 1e-12) et doublons natifs. 719/719, zéro écart, neuf scénarios. Le script JS du dépôt n'a pas été exécuté lui-même. Qualification différentielle de cette matrice terminée ; aucune preuve universelle. Ouvrir R2.4 (performances et caches), puis R2.5. A3 reste verrouillé jusqu'à validation finale.

- R2.4 : CI V4 Reach benchmark #2 (52721864636), succès compilation, mesures, invalidation et artefact. Médiane/p95 sans cache en ms : LUGL vide 0.530205/1.454851, dense 1.086338/1.341231 ; Drefsante vide 17.248428/24.930864, dense 31.142391/43.192210. Médiane cache en ms respectivement 0.001052, 0.001533, 0.001242, 0.001844. Heap processus respectivement 4809072,12907512,23815568,29133640 octets, non attribuable exclusivement au cache. Dix calculs et mille consultations par scénario. Baseline mesurée, pas de seuil de performance contractuel ni de preuve de stabilité mémoire. Reste qualification mémoire et charge multi-joueurs avant R2.5.

- R2.4 : CI benchmark #4 run 52722336867 succès. 198 calculs par moteur, 18 snapshots, 11 acteurs, 11 adversaires, contrôles cache et invalidation réussis. LUGL batch ms [9.742814,8.911544,1.5885,1.425429,1.421332,1.415003], heap post-GC octets [4844568,4891288,4914152,4914048,4911280,4911376]. Drefsante batch ms [174.420199,170.888274,145.322877,138.276548,142.13247,178.115227], heap [4931432,4936008,5025512,5029248,5028256,5033280]. Stabilisation observée sur six cycles, pas de preuve d'absence de fuite à long terme ni de seuil contractuel. R2.4 clôturé pour ce périmètre de qualification, R2.5 ouvert. R3 reste verrouillé avant revue finale des écarts et CI.

- R2.5 : V4 hybrid check #190 run 52722883094, commit a079d1335429f330e62a8c8e368f8c7fcedbb914 : 207 tests, 207 réussis, 0 échec, 0 ignoré, 3772.467854 ms. Correction du test Sure Feet : estimation native f32 avec relance et projection physique distincte selon disponibilité. CI générale 52722883065 encore en cours lors du contrôle. Qualification R2 sur matrice documentée réussie ; équivalence universelle non établie, notamment propagation Drefsante encore décrite comme approximation, ordre HashSet non reproduit, et déclencheur natif d'invalidation de préfixe non identifié. R3 non ouvert au titre de l'exigence utilisateur d'équivalence complète sans revue explicite de ces écarts.

- R2.5 HashSet : CI V4 #193 (52723474197) verte. Vérification directe javap de Parcours.hashCode : offsets 0–10 retour zéro si parc null, 11–30 somme Set.hashCode + 31*(destinationOfLeap+1). Oracle OpenJDK 21.0.12.1 exécuté : [7,3,1,0] -> [0,1,3,7] ; [33,1,17,2] inchangé ; [33,17,1,2,3,4,5,6,7,8,9,10,11] -> [33,1,2,3,4,5,6,7,8,9,10,11,17] ; [-1,-2,0,1] -> [-1,0,-2,1]. Cas arborescent Integer 0..704 par pas de 64 : [192,0,64,128,256,320,384,448,512,576,640,704]. Ce dernier ne constitue pas un oracle Parcours : les collisions de hash entre objets non Comparable peuvent dépendre de identityHashCode Java. Ne pas intégrer le modèle partiel comme équivalence générale ; qualifier les collisions Parcours et leur impact observable avant intégration.

- R2.5 : intégration de l'ordre des compartiments ordinaires (104a0d7), test de sélection à coût égal (b505786). CI V4 #199, run 52725783839 : 214/214, 0 échec, 0 ignoré, 3696.671063 ms. CI générale #2217 en échec, cause non examinée. Les compartiments arborescents restent explicitement non pris en charge ; les tests de référence ne démontrent pas leur absence générale. L'équivalence de la propagation et du déclenchement d'invalidation de préfixe reste à qualifier. R3 verrouillé.

- R2.5 préfixes : inspection locale exhaustive des constantes binaires des 1110 fichiers .class du JAR Drefsante 0.8 fourni : seul PathsToGoToASquare.class contient la chaîne removeParcoursStartingBy. javap confirme la déclaration publique. Aucun appel direct externe identifié dans ce JAR ; les appels réflexifs/dynamiques ne sont pas exclus par cette vérification. Conserver la politique isolée sans inventer de déclencheur. Investigation des appels directs terminée ; propagation et compartiments arborescents restent à qualifier.

- R2.5 : CI V4 #203 (52728360980), 218/218, 0 échec, 0 ignoré, 2362.505754 ms. Le comparateur compare les décisions d'insertion et les drapeaux par identité sur des permutations fournies ; les tests caractérisent une dépendance à l'ordre. L'ordre des compartiments arborescents Java peut dépendre de l'identité des objets ; une équivalence déterministe universelle ne peut être revendiquée sans définir le traitement de cette dépendance. Le diagnostic explicite reste en place. Ne pas substituer un tri arbitraire ni déclarer R2 terminé. R3 verrouillé.

- Décision utilisateur : accord explicite pour terminer R2 selon l'équivalence comportementale native, sans identité mémoire JVM identique. Critères restants : implémenter les compartiments arborescents avec départage compatible Java, qualifier les décisions et la propagation sur références natives, vérifier la CI finale. Cette décision ne valide pas les écarts algorithmiques ni les erreurs de production ; R3 reste verrouillé jusqu'à satisfaction des critères.

### R2.5 — Qualification finale des compartiments et de la propagation (30 décembre 2026)

- R2.5.1 : implémentation insertion-only des compartiments ordinaires et arborescents : hash signé, arbre rouge-noir, racine promue en tête de chaîne, insertion après parent, redistribution et désarbrage au seuil 6. Départage des collisions exactes par rang d’identité stable d’insertion en V4 ; rangs JVM observés injectables pour l’oracle. Ce choix, conforme à l’accord utilisateur, ne reproduit pas les identifiants mémoire Java. Pas de tri par score, pas de rejet artificiel de collision, aucune dépendance Java à l’exécution.
- R2.5.2 : correction des passes de propagation : sources ordonnées, insertion immédiatement visible aux sources suivantes, copie HashSet de la worklist avant tri stable par distance, ordre des voisins de la carte initialisée vérifié dans le JAR, préfiltre de distance, exclusion de la source, contrôle d’identité avant calcul de probabilité, initialisation Leap distincte. Le meilleur mémorisé aliasse le premier parcours, puis devient une copie distincte après remplacement ; les drapeaux stockés ne sont pas un substitut à ce meilleur. Référence : Utilities.calculatePossibleMoves offsets 235–1277, evaluateNeighbour 0–773, PathsToGoToASquare.setBestParcours/addParcours/indicateCurrentBest. Aucun déclencheur d’invalidation de préfixe inventé.
- R2.5.3 : OpenJDK 21.0.13.1, JAR fourni SHA256 657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157. Comparateur `compare-drefsante-hash-order.mjs` exécuté sur 23 scénarios : 19 génériques (dont splits, hash signés, égalités et permutations) et 4 avec les véritables Parcours (rangs des copies stockées observés) ; 1799 états successifs d’insertion et 8 sélections shortest/exact, zéro écart. Oracles Java et fixtures dans le dépôt. Réexécution des neuf oracles du comparateur `compare-drefsante-fixtures.mjs` avec CSV natifs capturés : 719/719, zéro écart. La référence LUGL 858/858 est inchangée et les tests V4 sont rejoués localement.
- R2.5.3 : deux cartes MA5 DEUX adversaires adjacents, avec/sans Leap, exécutées avec `ReachBoardCollisionOracle.java [Leap] details`. Avant correction, 4 écarts de meilleur parcours sur le scénario sans Leap. Après correction : 193 + 193 = 386 entrées de meilleur parcours (dont deux origines stationnaires), zéro écart coût/probabilité ; 282 + 421 = 703 parcours acceptables hors origine, zéro écart de coût, probabilité (tolérance 1e-12), sources ordonnées, destination de Leap et ordre d’itération. Les tests interrogent aussi shortest et exact-cost. Aucun tree bin dans ces deux cartes ; les tree bins sont qualifiés séparément sur les collisions synthétiques et les Parcours natifs. Équivalence comportementale démontrée pour la matrice, non universelle.
- R2.5.4 : 233/233 tests locaux, aucun échec/ignoré. Node 24.24.0, transpilation locale via stripTypeScriptTypes(mode transform) ; contrôle strict TypeScript attendu de la CI V4. Benchmark séquentiel sur le même environnement (référence main 71b2bbf vs lot final, sans seuil contractuel ni contrôle de contention) : Drefsante médiane/p95 vide 86.21/113.16 -> 29.37/47.48 ms, dense 170.63/288.15 -> 47.08/94.53 ms ; médianes cache 0.000821 et 0.000611 ms. Charge 198 calculs/18 snapshots/11 acteurs : cycles batch 300.60–609.84 ms, heap post-GC 8.07–8.84 Mo (baseline 7.99–8.11 Mo), invalidations correctes. Pas de preuve d’absence de fuite à long terme ; mesure indicative uniquement. Aucun quota artificiel.
- R2.5.5 : CI V4 hybrid check #207, run 52733070202, job 163207227749, commit `a977dd3217d74dc0fa7d20418393f6850140318c` : compilation TypeScript stricte réussie, 233/233 tests réussis, 0 échec, 0 ignoré, 2812.653289 ms. R2.5 et R2 clôturés au périmètre d’équivalence comportementale convenu (matrice et oracles ci-dessus). Les CI globales 52733070176 et 52733070163 étaient encore en cours au relevé ; aucune affirmation de qualification BB globale. R3 non démarré : prochaine étape A3/R3 sur demande, livraison B toujours interdite avant qualification A et accord utilisateur. Les modes/compétences hors matrice, l’identité JVM exacte, la stabilité mémoire en match long et l’absence universelle de divergences ne sont pas revendiqués.


## R3/A3 — Génération des actions et réduction native (30 décembre 2026)

- GO utilisateur et ouverture R3 depuis `d0bf46011502e0977ac07bf8687f4205ec9b7185`. R2 clôturé, aucune modification de Reach ni des moteurs précédents.
- R3.1–R3.3, L03–L06 : `lugl-actions.ts` implémente les deux modes originaux `legal_actions` (réduit) et `all_actions` (liste native non réduite sauf choix de l'origine mobile de passe), sur le cache A2. Sources directement relues à f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31 : actions.rs 208–fin, game.rs helpers de progression/zones/soutiens/disponibilité et block_dice, bb16.rs PASS_MATRIX et can_pass16. Ordre row-major, maxima à dernière égalité, tris stables, seuils et calculs f32, pas de budgets inventés. EndTurn explicite, blocs locaux, blitz avec coût de frappe réservé et deux attaquants/cible après classement natif, passes directes/mobiles et transmissions. Le mode all respecte aussi la convention native p_move du blitz sans probabilité supplémentaire de frappe. Le classement natif de dés hypothétiques est séparé du résolveur physique A1 (dont le contrôle de posture); ce n'est pas une modification de ses règles.
- R3.4, D02/D10 : `drefsante-action-availability.ts` représente les exclusions à durée de décision, exceptions bloc/réception, libération explicite et détection locale avec Jump Up, phase, compétence, cible et acteurs déjà commencés. Tiré de l'audit existant, non comparé au JAR : sémantique exacte des mutations et des appelants encore à confirmer. Jump Up est une opportunité, pas une commande ordinaire exécutable. `generateHybridCandidates` applique les disponibilités avant génération/réduction; variante Drefsante la plus courte uniquement quand les chemins LUGL atteignent une case d'approche mais aucun ne réserve le coût de frappe; marquage pathSource=drefsante-short, classement LUGL conservé. Cette composition est distincte du mode natif et relève du contrat V4; sa qualification native et les cas prone/Leap restent ouverts. Aucune libération implicite, aucun passage automatique à EndTurn sur erreur.
- R3.5 : 14/14 nouveaux tests ciblés réellement exécutés dans le conteneur Node 24.24.0 (transpilation stripTypeScriptTypes, pas tsc strict), zéro échec/ignoré; couverture des seuils, égalités, modes natifs, légalité structurelle et doublons, cache, exceptions provisoires, variante de frappe. Aucun test sur PC utilisateur. Oracle Rust original préparé : `lugl_actions_oracle.rs`, `lugl-action-scenarios.txt`, `compare-lugl-actions.mjs`, workflow V4 LUGL action oracle, 12 scénarios × 2 modes, comparaison ordonnée exacte catégories/acteurs/cibles/chemins/probabilités bits f32; résultat CI et oracle non encore vérifiés à ce jalon. Le JAR Drefsante n'est pas disponible dans l'espace courant (archive d'une autre conversation non accessible) : il faudra l'attacher de nouveau pour qualifier D02/D10 par bytecode et oracle. Les tests de caractérisation ne constituent pas une preuve d'équivalence Drefsante.
- Statut : R3 ouvert, L03–L06 implémentés et testés localement, qualification native en attente; D02/D10 partiels, audit + tests internes. Reste notamment la preuve différentielle des deux références, qualification des variantes, et revue finale de complétude/légalité (la projection, les transitions pass/handoff, Jump Up et autres compétences non prises en charge ne sont pas déclarées exécutables). Les préparations tactiques, fautes/relevage et continuité après blitz relèvent des phases A5/A8 conformément à la feuille de route. Aucune intégration BB.

### R3.5 — Qualification native LUGL et CI stricte, résultat vérifié

- Commit du lot : `b66309fccfc57869cf4155e5e9e2d94f25513cf5`. CI V4 hybrid check #208, run 52735857986, job 163216714972 : compilation TypeScript stricte réussie, **247/247 tests**, 0 échec, 0 annulé, 0 ignoré, 2197.738644 ms (journaux lus).
- Oracle Rust original BB2016 à f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31, workflow V4 LUGL action oracle #1, run 52735858026, job 163216714833 : compilation et export réussis, **3612/3612 candidats**, zéro divergence sur ordre, type, acteur, cible, chemin et bits f32; aucun doublon V4. Nombres (réduit/all) : empty 4/121, loose 14/287, offense 30/564, defense 32/881, transfer 17/506, blizzard 9/240, spent 5/237, prone 12/264, side1 18/328, edge 4/35, gameover 1/1, noavailable 1/1. Total réduit 147, all 3465; réduction native observée de 95,8 % sur cette matrice, non extrapolable au temps de match ni à un ensemble exhaustif de tous chemins légaux. Artifact lugl-native-actions 18234112991, SHA256 d754f64b0ab4d2015b6f15c8246c84fac350e96e22f07736e58778f562b80b99.
- L03–L06 : qualification différentielle réussie sur les 12 scénarios × 2 modes; pas d'équivalence universelle revendiquée. D02/D10, composition de la variante courte Drefsante : implémentation auditée partielle, tests internes verts; qualification native non réalisée sans JAR. R3 reste ouvert, A4 non démarré. Prochaine action exacte : récupérer l'archive Drefsante 0.8 fournie par l'utilisateur dans cette conversation, vérifier exclusivement ActionAndException, UtilitiesAI.getPlayersAvailableForBlock et BlockUtilities.getCanBlockPlayers, puis créer oracle des exclusions et disponibilités/Jump Up et qualifier la composition. Ne pas rouvrir R2, aucune intégration BB.
- Les workflows globaux BB étaient encore en cours au relevé initial; non qualifiés dans le cadre R3. Les deux CI V4 ciblées sont effectivement vertes; aucune conclusion de performance sportive, de légalité réglementaire complète ou de stabilité mémoire en match long.


### R3.4–R3.5 — Qualification native Drefsante 0.8 (30 décembre 2026)

- Archive utilisateur `Drefsante_AI-0.8(6).zip`, JAR `bloodbowl-0.8.jar` SHA256 `657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157` (identique à R2). Lecture ciblée du bytecode, oracle Java exécuté directement contre ce JAR avec OpenJDK 21.0.13.1, aucune nouvelle recherche Internet. Aucun test sur PC utilisateur.
- D02 : correction de la sémantique ActionAndException : ensembles indépendants cumulables, refus des acteurs DONE, acceptation de null par la méthode générale, retour booléen natif, motifs écrasés, fusion et libération, alias du set général (constructeur/getter), différences de rôle indépendantes. Les identifiants stables V4 remplacent l'identité objet JVM conformément à l'équivalence comportementale retenue. D10 : roster disponible, garde phase/activation/posture Jump Up, ordre natif des voisins, filtre Stab uniquement, exclusion Ball and Chain, cibles null/vides/distinctes. Le blitz ordinaire relève des exceptions de bloc, pas de mouvement. La branche Stab spécialisée et les éventuels contournements tactiques de réception restent des politiques appelantes A5/A8, pas une généralisation arbitraire.
- Correction du repli de blitz hybride : Utilities.getPossibleParcoursToPlayer, offsets 337–542, retourne le meilleur chemin acceptable si coût strictement inférieur à budget−1 ; sinon sélectionne la probabilité maximale parmi les variantes acceptables de coût strictement inférieur au budget, première égalité dans l'ordre natif. Ce n'est pas le plus court systématique. Le nom historique de l'annotation `drefsante-short` est conservé ; le repli n'intervient que si LUGL ne propose aucun chemin réservant la frappe pour ce couple acteur/cible. Classement LUGL intact, aucune heuristique ni budget ajouté.
- Oracle reproductible dans `engines/v4-hybrid/tools/DrefsanteActionOracle.java`, entrées et sorties natives `drefsante-action-*.txt`, `drefsante-blitz-*.txt` ; JAR non commis. Comparaison exacte TS/native de 44 lignes (32 mutations/états d'exclusion, 12 requêtes de disponibilité), 10 approches sur 3 vrais plateaux de blitz (ordinaire, Dodge, Leap), 3 comptages d'approches ; coût, séquence de cases, Leap, probabilité à 1e-12, absence de candidat LUGL viable et chemin/probabilité du candidat hybride vérifiés. SHA256 sorties action `a1b0c56e3370276e6cc5c04ca9d7d83d80dcfdec674c4d8fa668bb1c881d8fe3`, blitz `226f3a010f4d451956bad706a901338c29401fff9a48227cad584c96d0ea0835`. Exécution native renouvelée, sortie blitz identique. 19/19 tests ciblés Node 24 (transpilation stripTypeScriptTypes, pas tsc strict). La réduction 95,8 % mesurée sur la matrice LUGL reste un résultat de volume, pas une mesure de temps de match.
- Jump Up apparaît comme macro distincte `jumpUpBlock` (opportunité, pas transition physique A1) ; jet de relevage/compétences et mouvement spécial Ball and Chain relèvent des phases A4/A8. Pas d'affirmation de légalité universelle de tous les modes/compétences ni d'équivalence de toutes les politiques tactiques Drefsante A5. Aucune intégration BB, Reach A2 intact. R3 reste ouvert jusqu'à vérification de la CI stricte et de la non-régression de l'oracle Rust sur ce lot.


### R3/A3 — Clôture de la qualification comportementale

- Commit implémentation `6f1a1ecab53ec8fdfedbd18060a84405b9ece6e3`. CI V4 hybrid check #209, run 52738916171, job 163226910771 : succès, **252/252 tests**, 0 échec/annulé/ignoré, 3606.976927 ms ; compilation stricte et tests, journaux contrôlés. Les trois tests d'oracle Drefsante, dont les 3 vrais plateaux de blitz, sont présents et réussis. Les deux exports Java ont de plus été reproduits une seconde fois à l'identique.
- Oracle Rust original LUGL BB2016 #2, run 52738916100, job 163226913761 : succès, **3612/3612 candidats**, 0 différence (ordre, type, acteurs/cibles, chemin, bits f32), absence de doublons ; 147 candidats réduits contre 3465 all, soit 95,8 % de réduction observée sur la matrice. Artifact 18235452943, SHA256 `4e6ce312f28e15633ac145e14bdf3da4bd743ff9f2dc338d78dd9442fe30a1dd`.
- Mesure exploratoire R3.5 en conteneur Node 24, plateau synthétique 11v11 à MA6/ST3/AG3 sans compétences, porteur actif ID5, positions côté 0 [(6,2),(6,5),(6,8),(6,11),(8,3),(8,7),(8,10),(10,4),(10,6),(10,8),(10,10)], côté 1 x=21−x, mêmes y. 5 appels cache froid, 20 appels réutilisant le cache après un premier appel, candidats constants : LUGL réduit 110, all 2719, hybride 110 ; médianes froid/chaud (ms) respectivement 30,843/6,328 ; 9,769/5,314 ; 179,004/3,984. Mesure indicative mono-plateau, non normalisée (JIT/ordre et politique de disponibilité de test), surcoût froid hybride observé, pas de conclusion de vitesse relative générale, seuil artificiel ni extrapolation match long.
- CI BB globale #1720, run 52738916217 : échec du job fresh-clone 163226912153, étape de contrôle de distribution précompilée, erreur exacte « Distribution obsolete ou modifiee : recuperer la derniere publication GitHub. » ; audit et resume-integrity réussis. Ce résultat n'est pas assimilé à une CI V4 verte ni corrigé par republication BB, interdite avant A11. CI shared references #2231 encore en cours au relevé. Aucun changement de distribution.
- **R3/A3 clôturé selon le périmètre comportemental qualifié** : L03–L06 et D02/D10, génération/réduction native, blocages locaux et exceptions, choix de variante admissible, contrôle de structures/ordre/doublons. L'équivalence universelle tous états et compétences n'est pas revendiquée ; les macros ne constituent pas encore des transitions physiques complètes. R2 non rouvert. Prochaine étape A4/R4 : projection multi-issues et résolution des macros selon la feuille de route, puis orchestration tactique Drefsante A5 et prise en charge spécialisée A8. Aucune intégration BB avant A11 et accord utilisateur explicite.


### R4.2 — Clôture technique intermédiaire (2026-12-30)

- Énumération sélective LUGL : DFS, seuil cumulatif 0,01, maximum 512, collapse local et normalisation finale.
- Rejeux catégoriels des blocs, contrôles de mouvement, armure/blessures, rebonds et remises en jeu ; assemblage physique sur les transitions A1.
- Tests d'assemblage contre A1 sans élagage : CI V4 verte, run 52744270934, commit b7ac7fe6361ffb199a4ad20ba06ceee326b1668e.
- Ce jalon ne constitue pas une qualification native : ordre des tirages, politiques de relance, géométrie des pushes, réceptions et garde de récursion restent à comparer en R4.4.
- R4.3 : composer les activations complètes sans normalisation intermédiaire, y compris blitz, passe et transmission.


### R4.3 — point de reprise technique (non clôturé)

- Rejeu des macros ordinaires A3 : déplacement, blocage, blitz, passe, transmission, fin de tour et relevé ordinaire. CI V4 verte jusqu'au commit 871e29c (run 52748225828).
- Tests d'intégration publiés dans ccaa4cf ; run 52748879498 en cours lors du point de reprise.
- Jump Up direct et relevé MA inférieur à 3 restent explicitement non résolus. Jump Up ne fait pas partie des douze compétences BB2016 natives de LUGL ; qualifier séparément l'extension Drefsante, sans revendiquer une équivalence LUGL.
- R4.4 doit vérifier les distributions et états terminaux contre le Rust natif, notamment ordre des tirages, interceptions, réception, relances et poussées. R4.3 reste ouvert ; aucune qualification globale revendiquée.

### R4.3 — composition Jump Up et relevé MA faible (2026-12-30)

- Le relevé BB2016 à MA inférieur à 3 est déterministe depuis `c67cb268`, avec dépense des 3 MA (0 avec Jump Up). Le blocage Jump Up direct emprunte maintenant le pré-jet Drefsante, puis le bloc LUGL existant au sein de la même énumération, sans renormalisation intermédiaire.
- JAR de référence utilisateur SHA256 `657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157` : `Lrb6Rules.executeBlockAction` 0–159, `getAgilityModifier` 1090–1112 ; échec du relevé = acteur DONE, sans turnover automatique ni bloc. `FullBoardPresenter.askReroll`, `checkProResult`, `testLoner` et `DialogAI.askIfPlayerUsesSkill` 290–305 : Pro proposé prioritairement et accepté, 4+, échec de Pro relançable par l'équipe, Loner 4+ avec consommation de stock même en cas d'échec. Pas de deuxième relance du jet d'agilité. Les prédicats externes de relance ordinaire sont explicitement fournis à `jumpUpFacts` lorsque nécessaires.
- Oracle Java `tools/DrefsanteJumpUpOracle.java` exécuté contre le vrai JAR (OpenJDK 21), 36 jets forcés AG1–6, résultats respectifs 000111, 001111, 011111, 011111, 011111, 011111 ; test V4 de comparaison exacte sur ces 36 cas. Les branches de relance, la terminaison et l'assemblage macro sont testés en V4 ; leurs comparaisons différentielles complètes restent ouvertes. Pro/Loner **pendant le bloc LUGL qui suit** et autres compétences d'activation spécialisées restent A8 ; seule la porte Jump Up est ici portée de Drefsante. Pas d'équivalence Drefsante du bloc LUGL revendiquée.
- R4.3 : code et tests publiés sous réserve de CI stricte. R4.4 : qualification différentielle des distributions et états terminaux ; R4.5 : mesures. Aucune intégration BB.

### R4.3 — clôture technique vérifiée

- Commit implémentation `0bed220c8e3b4ba5907ab6946b2cc2ea227f2d81`. CI V4 hybrid check #230, run 52755217816, job 163281922143 : compilation stricte et tests réussis ; journal contrôlé : **284/284 tests**, 0 échec, annulé ou ignoré, 2131,533456 ms. Les sept nouveaux tests Jump Up (dont comparaison des 36 jets natifs) sont explicitement verts.
- **R4.3 clôturé pour la composition des macros ordinaires et la porte Jump Up**. Les limites A8 et l'absence de qualification différentielle complète des distributions restent explicitement documentées ci-dessus. R4.4 est le prochain jalon ; pas de réouverture de R2, pas d'intégration BB.

### R4.4 — distributions de blocage natives (2026-12-30)
- Oracle Rust original LUGL f5c107d8, commit V4 `0fbaf801d928f3ee32a0125cd2744b7c5e6c1707`, CI oracle 52758950647 job 163294469491 : 80 configurations (16 masques de compétences, 5 rapports de force), 300 lignes natives et 300 V4, zéro divergence, ordre et bits f32 exacts. CI V4 52758950453 verte. Un dé ne nécessite pas deux choix distincts.
- Qualification limitée à la distribution de blocage ; transitions physiques, énumération des macros et relances restent à comparer. R4.4 ouvert.

### R4.4 — qualification différentielle du ballon après blocage

CI native 52772897991 et V4 52772897996, commit 2d88fb5a1a2742cc29da0bee6e56cd397e7bb243 : succès. 80 configurations de blocage, 300/300 lignes f32 identiques ; scénario isolé ST3/ST3 sans compétences ni relance, défenseur porteur : 19 états terminaux du ballon dans chaque moteur, aucune divergence supérieure à 1e-6. Énumération de qualification epsilon 1e-6, plafond 65536, assertions théoriques récursives à 1e-5 pour la normalisation. Paramètres de production inchangés. Les tests de relance, turnover, poussée et blessure sont également verts. Cette preuve ne couvre pas encore les distributions conjointes complètes ni les activations composées ; R4.4 reste ouverte.

### R4.4 — qualification des activations de blocage et Blitz

Oracle natif 52773537320 : 231 états conjoints de blocage porteur, 19 états du ballon, aucune différence supérieure à 1e-6. Blitz sans approche : CI 52774460400 / 52774460479. Approche simple et rush sans relance : CI 52774984654 / 52774984544, turnover 1/3 et 4/9. Esquive préalable en zone de tacle : CI 52775333914 / 52775334076, turnover 2/3. Rush et blocage avec relance collective partagée : CI 52775884053 / 52775884231, consommation 4/9, turnover 1/6, jamais deux relances. Comparateur conjoint BLITZ ajouté au commit 972d8a555e37b9804eaead7dd80b1e443ebbebd4, qualification encore en attente. Les preuves sont limitées aux fixtures isolées ; les autres familles de macros et les différences intentionnelles de politique de relance restent à qualifier. Aucun changement de production.

### R4.4 — qualification différentielle des transferts et déplacements

CI native 52779824185 : 300 lignes de distribution de blocage exactes, BALL 19/19, JOINT 231/231, BLITZ 30/30, MOVE 9/9, HAND 14/14, PASS 49/49, aucune divergence supérieure à 1e-6. Les cinq distributions conjointes représentent 333 états dans leurs fixtures respectives. Correctif de production 7dbd960 : bonus +1 de réception de transmission BB2016. CI 52779495937 verte. Divergence connue : LUGL exec_move ramasse uniquement à destination finale, V4 ramasse à chaque entrée sur la case du ballon. CI 52777315059 démontre cette différence (1 contre 9 états). La fixture finale commune est qualifiée, mais la divergence intermédiaire n'est pas résolue. Ne pas revendiquer une équivalence globale : interceptions, passes longues, relances et autres configurations restent à qualifier. R4.4 ouverte.


### R4.4 — qualification des passes et relances

CI native 52782613852, commit c999764e2c25a5e71355db4755a93c18ac793b8e : succès, INTERCEPT 54/54, LONG 57/57, BOMB 57/57, RETRYTEAM 61/61, RETRYSKILL 49/49 ; 611 états conjoints au cumul, hors marginale BALL 19/19, et 300 lignes f32 exactes sur 80 configurations. CI V4 52782614329 verte. Les nouveaux scénarios de passage sur ballon intermédiaire et de rush raté avant ramassage sont ajoutés pour qualifier le correctif du rejeu de macro LUGL (destination seulement, chute sans ballon porté ne déclenche pas de rebond) ; la CI de ces deux scénarios reste à confirmer. Les transitions unitaires génériques sont inchangées. R4.4 ouverte.


### R4.4 — qualification du ramassage et des transferts mobiles

CI native 52785525066, commit c3cd9b57cc6bff4e21d6d258cb22f8a612a0ad43 : succès ; MOVETHROUGH 1/1, MOVEFALL 13/13, MOBILEH 60/60, MOBILEP 93/93, cumul 778 états conjoints qualifiés, 19 états marginaux BALL et 300 lignes f32 exactes sur 80 configurations. CI V4 52785525042 verte. La divergence de ramassage intermédiaire est résolue pour les macros LUGL sur les fixtures testées ; les transferts mobiles avec rush et stock partagé sont désormais qualifiés. Les transitions unitaires génériques restent distinctes. Les nouveaux tests ordonnés PRQ/FNQ/PRL/FNL/CAPQ comparent l'élagage normal (.01/512), fin (.0001/4096) et un plafond forcé (0/3) sur des passes avec relance, avant les mesures R4.5 ; qualification en attente. R4.4 ouverte.


### R4.4 — qualification de l’élagage ordonné

CI native 52786303399, commit 5cb5c6943cff9455f6812a385eb2c941a1ec6d03 : succès. PRQ 18/18, FNQ 231/231, PRL 45/45, FNL 1115/1115, CAPQ 3/3 : 1412 feuilles ordonnées comparées, aucune divergence supérieure à 1e-6. Les 15 autres familles différentielles restent vertes, dont 778 états conjoints et 19 états marginaux BALL ; 300 lignes f32 exactes sur 80 configurations. Les paramètres de production restent .01/512. Cette qualification ne constitue pas une mesure de performance R4.5 ni une preuve universelle des compétences spécialisées A8.


### R4.4 — clôture du périmètre ordinaire qualifié

R4.4 clôturé pour les scénarios ordinaires documentés : 80 configurations, 300 lignes f32 exactes, 20 familles différentielles vertes, dont 1412 feuilles ordonnées d’élagage (CI 52786303399). La divergence du ramassage intermédiaire est résolue pour les macros LUGL sur les fixtures MOVETHROUGH et MOVEFALL ; les transitions unitaires génériques restent distinctes ; les compétences spécialisées et réactions non couvertes restent à qualifier en A8. Aucune équivalence universelle revendiquée.

### R4.5 — mesures à réaliser

Comparer sur fixtures identiques les modes .01/512, .0001/4096 et une référence fine non saturée lorsque réalisable. Relever temps de projection, mémoire, nombre de feuilles, saturation, masse avant normalisation et distance de variation totale des distributions terminales agrégées. Séparer coût de compilation et coût de projection ; documenter environnement et répétitions. Aucun changement de seuil de production sans résultats. R4.5 ouverte, non qualifiée ; intégration B interdite.


### R4.5 — premières mesures passes

Commit 661948bd15a3c34facd4d827cf25264571d5ebec, CI V4 52789375025 et oracle 52789375107 : succès. Linux x64 Node v22.24.0, préchauffage et cinq répétitions. Pour les modes .01/512, .0001/4096, .000001/65536 respectivement : passe courte avec relance, 18/231/2092 feuilles, médianes 0.152/1.763/15.524 ms, TV 0.163548/0.023436/0 ; passe longue, 45/1115/1451 feuilles, médianes 0.744/20.294/28.690 ms, TV 0.256004/0.004557/0. Aucun plafond saturé. Masses brutes proches de 1 à 5e-8 près, sans signifier absence de biais : la fusion locale redistribue la masse. TV calculée sur ballon, frontière et stock de relances, référence fine non exhaustive. Les variations heap sont affectées par le GC et ne mesurent pas le pic. Les temps dépendent du runner ; l'oracle confirme les mêmes feuilles et TV. R4.5 reste ouverte : étendre aux blocs, déplacements et blitz, puis mesurer la mémoire isolément. Aucun changement des paramètres natifs de production.


### R4.5 — bilan et clôture du périmètre mesuré

CI V4 52789946862 (blocage/blitz), 52790102681 (déplacement), oracle 52791033756 (RSS isolée et régression différentielle) : succès. Modes .01/512, .0001/4096, .000001/65536 respectivement :
- Blocage porteur : 26/234/657 feuilles ; médianes .229/5.798/6.997 ms ; masse brute .943630/.997273/.999988 ; TV .181867/.006574/0.
- Blitz rush et relance : 21/75/84 feuilles ; médianes .225/.703/.585 ms ; masse brute .939772/.999405/1.00000004 ; TV .076303/.000595/0.
- Déplacement rush et ramassage : 12/13/13 feuilles ; médianes .158/.178/.165 ms ; masse brute .992284/1/1 ; TV .007716/0/0.
- Passes : résultats précédents, 18/231/2092 et 45/1115/1451 feuilles. Aucun plafond saturé sur ces cinq fixtures.
- RSS maximale en processus séparés, référence sans test puis benchmark complet, KiB : blocage/blitz 56980/79940 ; déplacement 56588/58548 ; transferts 56564/107584. Surcoût observé, non attribution causale par projection ; inclut runtime et trois modes, GC et allocations de test. Temps dépendants du runner, aucune garantie de latence en match.
- Oracle 52791033756 : 20 familles sans divergence supérieure à 1e-6.

R4.5 clôturé sur le périmètre des cinq fixtures instrumentées. La référence fine n'est pas exhaustive. L'élagage natif peut redistribuer la masse même si la masse brute est proche de 1. Conserver .01/512, conformément à la fidélité LUGL ; ne pas optimiser le biais avant qualification du moteur autonome. Mesures en match complet et compétences A8 restent hors de cette clôture. R4 ordinaire terminé ; prochain jalon R5 selon la feuille de route. Aucune intégration BB.


### R5 — qualification tactique intermédiaire (2026-12-30)

- Référence Drefsante AI 0.8 fournie par l'utilisateur, JAR SHA256 `657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157`. Oracles Java exécutés localement contre ce JAR ; le runtime V4 reste TypeScript autonome.
- D11 : 1 040 configurations natives de blocage/Blitz, force signée, différence de force, sortie de terrain, turnover, PutKo interne et push, tolérance 1e-12 pour les valeurs flottantes ; aucune divergence sur cette matrice. Classement et porte ordinaires D11/D12 : tests unitaires V4 uniquement à ce stade. Correction explicite du comparateur natif pour deux candidats du même porteur (contrat antisymétrique), et progression en présence d'un candidat de survie nulle.
- D09 : 1 560 cases (deux plateaux, deux équipes), distance au TD, exposition cumulative et contact, membership identique au natif ; ordre des listes de menace non qualifié. Ce n'est pas encore la décision défensive.
- D12 : six configurations de matching de soutien comparées au natif, avec les chemins R2 réels et une action de préparation ; gain, contraintes Guard, exclusions et seuil strict >.95. La correspondance n'est pas un matching maximal et les préparations sont à replanifier après le premier mouvement. La liste de cases d'amélioration reste fournie par la branche appelante.
- D01/D03/D04/D22 : primitives de contexte et seuils déjà présentes, pas de qualification end-to-end. Les préparations propres à D05/D06/D07/D08/D09, la génération/réduction complète des combats/blitz et leur support géométrique D11/D12, ainsi que D17/D19 et l'arbitrage réel, restent à terminer et confronter au natif. Aucun fallback EndTurn en cas d'erreur. Pas d'équivalence complète revendiquée ni de clôture R5. Aucune phase B.

### R5 — géométrie et préparation réelle des blocs ordinaires (2026-12-30)

- Premier lot `f0a6d1cbdc957e2ed0cc30200684eaa17192e3fe` : CI V4 hybride 52800072147 et oracle LUGL 52800072088 réussis.
- D12 : `DrefsanteAssistGeometryOracle` : 252 maps de cases d'amélioration (normale et Guard, bloc et Blitz hypothétique), comparaison des gains et ordre natif exact. `DrefsantePreparationOracle` : 84 appels directs à `moveFreePlayerToImproveBlock` dans le JAR, comparaison de la présence/absence d'action, du joueur et du trajet ordonné, zéro écart. Cela qualifie la préparation stationnaire ordinaire des scénarios exécutés.
- D11/D12 : `DrefsanteOrdinaryDecisionOracle` : 48 appels natifs au vrai `getBestBlockOrBlitzAction` avec candidats blocs stationnaires ordinaires, seuils .80/.95 et plateaux sans préparation spécialisée ; choix et chemin exacts. Intégration de la géométrie, des gains de soutien et des vrais chemins Reach au classement, action de préparation unique et replanification. Titchy compte comme marqueur des soutiens selon le natif. La branche générale de Blitz, les pré-actions spécifiques (Thrall, Really Stupid, relevé), les transitions spécialisées et le classement global à partir de la possession ne sont pas prouvés par ces matrices.
- R5 reste ouverte : D03/D04 sélection porteuse, D05–D08, D09 décision défensive, D17/D19 et D01 dispatch intégral ; les branches spéciales A8 restent séparées. CI stricte de ce nouveau lot à vérifier. Aucune phase B.

### R5 — preuve de sélection de touchdown et écart de chemin (2026-12-30)

- Lot `3473aa8c1bfd75ba43f1c9ba02489ab27141b0bf` : CI V4 hybride 52801203521 et oracle LUGL 52801203492 réussis. CI globale BB 52801203590 et références partagées 52801203430 en échec, causes non réauditées.
- D03 : 96 scénarios porteur seul, deux orientations, quatre distances et trois masques de compétences, JAR 0.8. Même présence/absence de proposition (24 absences, 72 propositions), destination et probabilité dans les 96 scénarios ; 54/72 trajets ordonnés identiques, **18 divergences d'itinéraire à destination/probabilité identiques** côté 1 (scénarios 60,63,64,67,68,71,84–95). Les tests conservent explicitement cette matrice d'écarts ; leur succès n'est pas une qualification du chemin natif sur ces 18 cas. Le meilleur chemin R2 doit être analysé sur ces nouvelles fixtures avant de proclamer l'équivalence complète. Pas de modification R2 dans ce lot. Les transferts vers d'autres receveurs, la temporisation et la progression menacée ne sont pas inclus dans cette preuve.
- D01 : orchestration explicite par étapes injectées : possession propre, continuation/adversaire, fallback même en présence du ballon porté, modification finale Blood Lust ; EndTurn uniquement sur absence d'acteurs ou décision explicite d'une branche. Aucun remplacement silencieux d'une décision manquante par EndTurn. Tests unitaires de l'ordre et des exclusions ; les corps de branches incomplets restent à raccorder, donc pas de qualification end-to-end.
- R5 est **ouverte** : équivalence complète non démontrée, écart reproductible sur les chemins R2 observés dans D03 et branches D04–D09, Blitz D11/D12, D17/D19 à terminer. Pas de phase B. Les paramètres LUGL restent inchangés.

### R5 — résolution ciblée de l'écart de chemin de D03

La cause des 18 divergences documentées au commit `808cf36602d4be39a207b34759587802e3811980` est identifiée : le calcul Reach natif Drefsante énumère des chemins traversant plusieurs cases d'en-but, même avec le ballon, tandis que le Reach Drefsante V4 arrêtait son expansion à la première case de TD. Correctif minimal limité à `calculateReachAlternatives` : préserver l'expansion de proposition dans l'en-but ; le rejeu physique LUGL et ses transitions continuent de terminer au **premier** TD. Le blocage de l'expansion sur ballon libre reste inchangé. Nouveau différentiel : **96/96** présence/absence, destination, probabilité et trajet ordonné, dont 72/72 trajets proposés et 24 absences. Test d'assemblage garantissant l'arrêt physique au premier TD malgré le suffixe de proposition ; tests locaux verts. Il s'agit d'une correction ciblée nécessaire à R5, pas d'une réouverture générale de R2. CI stricte de ce lot à vérifier.

R5 reste ouverte : le périmètre TD direct stationnaire est maintenant qualifié sur cette matrice, mais les autres branches de possession et de continuation et le Blitz général restent à porter et comparer. Pas de phase B.

### R5 — qualification du ramasseur prioritaire D07

- Lot `c6b1ab4f9128c71af0003b4c6830a3ef044b6626` : CI V4 hybride 52802502443 et oracle LUGL 52802502397 réussis ; CI globale BB 52802502502 et références partagées 52802502409 en échec, causes non réauditées. Correction des 18 trajectoires TD confirmée par la CI stricte.
- D07 : `DrefsantePickerOracle` invoque `getPlayerWithHighestProbabilityToPickUpBall` dans le vrai JAR. **168/168** scénarios (AG2–4, Sure Hands, Pro, Big Hand, Extra Arms, No Hands, Pass, pluie, marques, joueur DONE), comparaison du ramasseur, estimation de succès et chemin ordonné. La probabilité Pro suit l'estimateur natif ; une proposition de score interne nul (No Hands) peut être réservée par le natif si aucun meilleur acteur ne se présente : cela ne justifie pas son exécution immédiate. Exclusion réelle « Will take the ball » testée. Les actions de nettoyage, deuxième joueur, protection et priorité complète du ramassage ne sont pas incluses. CI stricte de ce nouveau lot à vérifier.
- R5 reste ouverte : qualification partielle D01, D03, D07, D09, D11/D12 ; D04/D05/D06/D08, défense, Blitz général, réactions/continuation D17/D19 et intégration du dispatch restent à terminer. Pas de phase B. Ne pas assimiler la réussite des matrices à une preuve d'équivalence de matchs complets.

### Référence Drefsante 0.8 — emplacement pérenne

Le 30 décembre 2026, l'utilisateur indique avoir décompressé les fichiers Drefsante AI 0.8 dans `references/Drefsante_AI-0.8/` à la racine du dépôt BB. Utiliser cet emplacement GitHub pour les audits et les oracles différentiels R5/A8, sans demander systématiquement une nouvelle archive. Vérifier la présence des fichiers nécessaires et l'identité du JAR avant qualification native. Référence réservée au développement et à la qualification : aucune dépendance Java/Drefsante à l'exécution de V4 autonome. Aucun changement de périmètre ni de statut de qualification.

### R5 — D05 protection et arbitrage V4 (2026-12-30)

- Le module autonome `carrier-protection.ts` évalue les menaces ordinaires directes et les approches de blitz issues des chemins retenus par Reach. Il réserve le coût de frappe, distingue relevage et mouvement, compare les alternatives accessibles, applique les estimations de combat et réévalue le plateau projeté après chaque déplacement de soutien. La projection de risque est une estimation tactique composée, pas une distribution physique conjointe ni une probabilité de KO.
- `createProtectedCarrierDispatcher` conserve les priorités D03/D04 (temporisation, scoring et transfert prioritaire), compare la protection à la destination de progression, puis permet une protection du porteur déjà activé. Les seuils de mouvement, critères d'éligibilité et contextes d'activation restent des paramètres explicites. Le combat ordinaire contre une menace immédiate passe par les gates D11/D12 ; les compétences et attaques spécialisées relèvent de leur périmètre distinct.
- Tests V4 : support et réservations, menace directe, coût de frappe, obstacle infranchissable, relevage, priorité du TD, protection après activation, arbitrage contre progression. La CI doit confirmer ce lot. **L'équivalence différentielle complète de D05 n'est pas démontrée** : l'ordre et le classement introduits ici constituent une politique V4 explicite ; les métriques combinées et scénarios spécialisés restent à qualifier. R5 reste ouverte. Aucune intégration BB.

### R5 — D05 matrice indépendante du périmètre ordinaire (2026-12-30)

- Limites corrigées : météo commune chemin/frappe, absence de menace future lorsque l'autre équipe a épuisé ses tours, relevage des soutiens explicitement éligibles et probabilité d'activation exigée pour les soutiens à compétence risquée.
- Matrice de qualification V4 : 40 configurations combinant orientations, obstacles, budgets, Sprint et relevage/Jump Up ; comparaison des approches avec une recherche en largeur indépendante sans code de Reach ni estimateurs de combat. Vérification des arêtes de mouvement, du coût et du domaine des probabilités. Tests physiques via les macros existantes sur un soutien sélectionné et une menace de blitz ; contrôle des distributions et de l'immuabilité.
- Critère de clôture fonctionnelle D05 ordinaire V4 : réussite de cette matrice, des tests D05 précédents et des contrôles V4/R5. Cette clôture locale ne constitue pas une preuve d'identité universelle avec une autre IA ; les actions spécialisées et la projection conjointe exacte restent en dehors de ce périmètre. Résultats CI à vérifier. R5 reste ouverte.


### R5 — D06 : bilan de clôture comportementale (2026-12-31)

- Référence de qualification : Drefsante 0.8, JAR de référence utilisé exclusivement pour les tests. V4 reste autonome.
- Preuve : [CI D06](https://github.com/JeanLamora75/BB/actions/runs/52946625901/job/163925696894), commit `92370febe52249a4f01ab58781c5b8748b112d1c`.
- Préparation 270/270 ; interceptions 130/130 ; compétences 150/150 ; compétences de course 30/30 ; météo 30/30. Décisions autonomes de score 182/182, acteurs 182/182, cibles 76/76, probabilités 140/140.
- Itinéraires : 158/182 identiques ; 24 variantes optimales reconnues par le comparateur (18 transmissions, 6 passes). Les répétitions D068_REPEAT sur des états identiques démontrent une variation native des chemins de transmission. Ne pas imposer un chemin arbitraire issu d'une observation unique. V4 conserve sa sélection déterministe ; l'équivalence de distribution des chemins et la règle de départage des passes ne sont pas démontrées.
- Passe de dernier recours : 90/92 itinéraires identiques. Deux divergences No Hands sont acceptées comme exception de légalité : V4 refuse une réception interdite. Ne pas reproduire une commande inexécutable.
- Statut : D06 qualifié comportementalement sur les matrices observées, avec exception No Hands documentée ; identité stricte des chemins et équivalence universelle non revendiquées. R5 reste ouverte. Ce bilan prévaut sur les mentions antérieures de D06 dans la présente feuille de route.


**Actualisation D06 — départage des passes :** le commit `ba54802494f95b8ff45aa8c08577498e786d0a92` généralise le départage des cases de lancement à tous les tours. [CI comparative réussie](https://github.com/JeanLamora75/BB/actions/runs/52947505637/job/163928636019) : 164/182 chemins strictement identiques, 182/182 décisions comportementales, 140/140 probabilités, 76/76 cibles de score. Les six écarts de passe sont éliminés ; seuls 18 chemins de transmission variables subsistent. La distribution native des chemins n'est pas certifiée. Les deux exceptions No Hands de la passe de dernier recours restent inchangées.

### R5 — D07 : qualification de l'arbitrage du ballon libre (2026-12-31)

- Base confirmée : 168/168 cas de sélection du ramasseur, estimation et trajet (voir qualification précédente).
- Audit de l'entrée native `moveActionWhenNobodyHasBall` et identité du JAR : [CI native réussie](https://github.com/JeanLamora75/BB/actions/runs/52948839492/job/163933104907). Réservations temporaires du ramasseur autour des préparations ; deux nettoyages (paramètres .88/.88 puis .88/.50), combat général .88/.88, relevage, seuil inclusif .50 sur la probabilité du trajet, second niveau de combat .50/.88, rapprochement .87, ramassage de dernier recours, repli et fin de tour explicite.
- Adaptateur `createNativeLooseBallStage` et tests d'ordre, seuil, réservations et maintien d'une action de préparation : [CI V4 réussie](https://github.com/JeanLamora75/BB/actions/runs/52948839503), [LUGL réussi](https://github.com/JeanLamora75/BB/actions/runs/52948839573) sur le lot `43bf9c2130f5ed91ddc8f06594c9974eb6d36b80`. Seuil rattaché à la probabilité du trajet dans le lot suivant ; nouveau passage CI requis.
- Le sélecteur natif de deuxième joueur est examiné (joueurs sûrs, exclusion du ramasseur et des acteurs réservés, cases adjacentes libres hors bord, chemins sûrs et acceptables). Une matrice Java dédiée de 64 états est ajoutée ; elle doit être exécutée puis confrontée au moteur V4. Les implémentations concrètes des étapes injectées, le deuxième joueur, le nettoyage par blitz, la protection et la comparaison de la chaîne intégrée restent ouverts. Le ramassage physiquement interdit No Hands n'est pas proposé à l'exécution. **D07 non clôturé ; R5 ouverte.** Ne pas assimiler les tests unitaires d'ordre à une équivalence end-to-end.

- Actualisation deuxième joueur : [oracle natif 64/64 exécuté](https://github.com/JeanLamora75/BB/actions/runs/52949400423/job/163934980632) après correction du montage Java ; sorties natives conservées en fixture. Comparateurs audités : valeur du joueur croissante, distance aux opposants non sonnés décroissante ; score de destination par nombre de cases voisines vides elles-mêmes voisines d'un équipier. Tolérance de sûreté du chemin strictement .001 autour de 1. Le portage `selectNativeSecondPlayer` utilise Reach, réservations, valeurs explicites du roster et départage déterministe des destinations à score égal. Le test différentiel mesure séparément acteur, ensemble optimal et itinéraire ordonné ; résultats CI à vérifier. Le classement inter-valeurs, les configurations complexes de compétences et l'intégration complète restent à qualifier. D07 reste ouvert.

- Résultat du lot `feb1a42b7bbcc6754bdf5f0cbbad78e52aa48f2c` : [CI V4 hybride](https://github.com/JeanLamora75/BB/actions/runs/52949719428/job/163936093363) **381/381 tests réussis**, [oracle LUGL](https://github.com/JeanLamora75/BB/actions/runs/52949719504) réussi. D07 : 168/168 ramasseurs ; 64/64 cas du deuxième joueur sans divergence sur acteur, absence/présence, ensemble optimal, réservations et probabilités de ramassage/trajectoire. Sur 32 propositions de soutien, 19 itinéraires ordonnés identiques, 13 autres destinations/itinéraires optimaux. Cela ne démontre ni l'identité des chemins ni leur distribution. Une répétition de 48 appels natifs sur quatre états identiques est ajoutée pour qualifier ces départages. Les CI globale BB et références partagées sont en échec ; causes non réauditées. Le sélecteur concret peut être fourni à l'arbitrage D07 avec les valeurs du roster ; le cas de réservation temporaire d'un acteur nul est préservé. Nouvelle CI requise. Nettoyage avec Blitz, rapprochement/protection, score depuis ballon libre et chaîne autonome intégrale restent ouverts.

- Actualisation `e4684ac5263721cffce4b40ab38b0782ce7dc4c0` : [CI V4](https://github.com/JeanLamora75/BB/actions/runs/52950187763/job/163937649725) **383/383 tests**, zéro échec. La sélection du deuxième joueur est raccordée à l'adaptateur D07 (test de mouvement réel du soutien), et l'exception temporaire nulle est testée. [Oracle répété](https://github.com/JeanLamora75/BB/actions/runs/52950187827/job/163937650096) : 48 appels, douze par état ; 3, 2, 3 et 2 trajets/destinations distincts pour les quatre états respectivement. Variabilité native confirmée sur états strictement identiques ; conserver le choix déterministe V4 parmi les optima. Le taux de chemins identiques reste 19/32 sur la matrice initiale ; la distribution des départages n'est pas certifiée. La matrice native de soutien démontre l'équivalence comportementale sur 64 cas, pas l'identité universelle. D07 reste ouvert pour le score depuis ballon libre, le nettoyage des zones avec Blitz réel, les mouvements de rapprochement/protection et la qualification de l'ensemble de la chaîne avec ses dépendances.


- Actualisation branches finales D07 : [oracle natif](https://github.com/JeanLamora75/BB/actions/runs/52951382317/job/163941626563), 32 appels au stub de score depuis ballon libre (toujours null), 160 appels directs aux étapes de rapprochement, joueurs isolés et nettoyage, 32 appels à l'entrée complète, 80 listes de cases candidates. Le stub est volontairement une identité ; la réservation Ball & Chain et les portages Reach de rapprochement et de combat sont implémentés. [CI V4 initiale](https://github.com/JeanLamora75/BB/actions/runs/52952049063/job/163943864761) : 389/389 tests, décisions rapprochement 30/32 à chacun des deux seuils, isolés 32/32, nettoyages 32/32 à chacun des deux seuils ; 44/80 listes strictes. Les destinations et itinéraires ne sont pas tous identiques. Les 36 listes divergentes contiennent uniquement des cases supplémentaires proches d'un adversaire dans le rayon de quatre cases du ballon ; le filtre est corrigé et les comparatifs d'acteurs/actions et d'ensembles de cases deviennent bloquants. Validation CI de ce correctif et audit exact du prédicat natif requis. La préparation autonome des receveurs en l'absence de porteur, l'intégration des étapes partagées et la comparaison de bout en bout restent à terminer. D07 et R5 restent ouverts.

- Résultat du correctif `12f49060e055a899e023d7305cb233efe929cef0` : [CI V4](https://github.com/JeanLamora75/BB/actions/runs/52967600401/job/163995441427) **389/389**, **80/80 listes de cases et probabilités**, **160/160 décisions acteur/action**. Rapprochement .99 et .87 et joueurs isolés : **96/96 destinations et chemins strictement identiques**. Nettoyages ciblés : 64/64 décisions, 62/64 destinations, 58/64 chemins ; six écarts ordonnés restent à arbitrer. [Audit natif](https://github.com/JeanLamora75/BB/actions/runs/52967600422/job/163995441222) confirme que le prédicat au nom trompeur interroge bien les adversaires et exclut une distance <=2. Les seuils de comparaison et les 96 trajets deviennent des invariants CI. Une extension native teste séparément le receveur sans porteur, le combat non ciblé et le relevage sur les 32 états ; résultats à comparer. D07 reste ouvert pour ces étapes et l'entrée intégrale.

- [Oracle natif étendu](https://github.com/JeanLamora75/BB/actions/runs/52967945286/job/163996574411) : 128 appels, zéro exception ; receveur 28 mouvements/4 absences de décision, combat général .88/.88 5 préparations/4 blitz/23 absences, .50/.88 5 préparations/10 blitz/17 absences ; relevage 2 mouvements/30 absences. Le comparateur de receveurs est transcrit séparément à partir des priorités observées (comparaison asymétrique et seuil .999 hors zone), avec tests de la sélection séquentielle. Les métriques de contact, le comparateur de profils et le raccordement des réservations/relevages au plateau doivent encore être qualifiés ; le comparateur seul n'est pas présenté comme un stage complet. Les 128 lignes natives sont conservées et les 64 cas de combat général ont un comparateur V4 dédié (résultats CI à vérifier).

- Actualisation D07 : [128 répétitions natives](https://github.com/JeanLamora75/BB/actions/runs/52968999333/job/164000106237), sur quatre états à divergence et quatre appels de combat. Aucune variation d'action/itinéraire au sein des répétitions d'un même appel ; les 13 écarts de chemin/destination ne peuvent donc pas être acceptés comme variabilité native démontrée. Les 224/224 décisions acteur/action de rapprochement, isolement, combat ciblé et général sont désormais des assertions CI. L'analyse de `SquareBlockProbability.hashCode` identifie une clé composite (case, dés, probabilités de push/KO/turnover, CaseProbability) à vérifier dans le départage de Blitz. Les observations sont conservées dans le dépôt.
- [Qualification V4 receveur/relevage](https://github.com/JeanLamora75/BB/actions/runs/52969547385/job/164001862351) : **393/393 tests**, 32/32 décisions du receveur sans porteur, 32/32 décisions de relevage, 64/64 chemins ordonnés et 64/64 ensembles d'exceptions identiques. Le comparateur de profil, les projections TD/contact et la sélection Reach ont été raccordés au stage D07 ; le relevage du ballon libre est disponible avec dépendance explicite du Stab stationnaire. Les 64 comparatifs deviennent bloquants. Comparaison de l'entrée complète sur les 32 états ordinaires ajoutée ; le résultat n'est pas encore certifié. Les situations spécialisées et continuations restent hors de cette matrice. D07 reste ouvert jusqu'à décision sur les écarts de combat et qualification d'intégration.

- [Entrée ordinaire D07](https://github.com/JeanLamora75/BB/actions/runs/52969943689/job/164003149080) : 394/394 tests V4 ; 32/32 décisions, 32/32 itinéraires et 32/32 ensembles de réservations identiques. La comparaison couvre le ramassage, les préparations et la fin de tour sur la matrice ordinaire ; les dépendances spécialisées ne sont pas simulées par des actions arbitraires (gates explicites dans le test). [Oracle des clés de combat](https://github.com/JeanLamora75/BB/actions/runs/52969943623/job/164003149085) : le départage stable s'appuie sur deux HashSet successifs, CaseProbability puis SquareBlockProbability ; clés composites Java reconstituées et portées dans le moteur. Les différents itinéraires natifs observés sont maintenant des assertions strictes, sous réserve de réussite CI de ce correctif. D07 reste ouvert jusqu'à vérification.
