# V4-HYBRID — livraison autonome puis intégration BB
29 décembre 2026 — Amelia seule, BMAD. A0 en cours.
## Mandat
Livraison A : moteur autonome LUGL/Drefsante, sans dépendance décisionnelle ou réglementaire BB. Livraison B interdite avant qualification A et accord explicite utilisateur. Préserver V1/V2/V2X/V3. Pas de quotas artificiels, fallback silencieux, erreur convertie en EndTurn, recherche externe ou entraînement coûteux sans accord. CI groupée, aucun test intermédiaire demandé sur PC utilisateur.
## Sources et décisions
- [Audit LUGL](ai-v2-audit-lugl.md), révision f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31.
- [Audit Drefsante 0.8](ai-v2-audit-drefsante-0.8.md).
- [Historique V3](ai-v3-hybrid-delivery-roadmap.md), uniquement enseignements et qualification. Match V3 interrompu après ~29 min en CI et ~42 min sur PC, heap ~4,1 Go; cause précise non profilée.
- Utilisateur confirme les autorisations des propriétaires pour reprendre tout ou partie du code et des principes. Licences non bloquantes selon cette déclaration, non vérifiées indépendamment; disponibilité des poids et dépendances à établir.
## Architecture directrice — décision utilisateur corrigée
Réécriture fidèle des méthodes LUGL BB2016 et Drefsante 0.8 dans un nouveau moteur autonome V4. Aucun import du moteur Rust, du moteur Java, de leurs exécuteurs ou de leurs environnements à l'exécution. Reproduire algorithmes, structures, seuils et comportements audités; ne pas inventer une troisième méthode. Livraison A sans dépendance aux moteurs décisionnels ou réglementaires BB; intégration B seulement après validation explicite A. Langage proposé TypeScript pour cohérence future BB, à confirmer selon faisabilité et performance; aucun choix imposé par l'utilisateur. Séparer état/règles autonomes, Reach, génération, projection, coordination Drefsante, évaluation LUGL, exécution et boucle réelle. Les références natives servent d'oracles de comparaison, pas de dépendances. Les poids LUGL compatibles restent utiles pour reproduire l'évaluateur réécrit; leur disponibilité n'est pas établie. Aucun remplacement arbitraire du réseau ni entraînement coûteux sans accord.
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
A : zéro interruption, erreur réglementaire connue, blocage ou fin par quota; reproductibilité, mémoire stable, couverture des références. Mesurer candidats générés/retenus, cartes, branches, masse omise/redistribuée, évaluations, temps phase/décision/tour/match, mémoire max, motifs d'arrêt; environnement documenté. Progression action/décision/tour/match/série/benchmark. B : >=80% participation utile (définition à figer), <=5% 0-0, cible 2–3 TD/match, >=80% score sportif contre V1 sur >=200 matchs, score=(V+.5N)/matchs; zéro interruption/erreur/fin injustifiée, CI verte, dette bloquante nulle. Ne pas abaisser objectifs sans accord.
## Journal et reprise
A0 lot documentation : identité et configuration Amelia lues, audits récupérés, audit LUGL relu intégralement, matrice initiale établie. Lecture groupée V3/Drefsante tronquée : compléter uniquement sections manquantes nécessaires. Aucun code, test, benchmark ou CI vérifié. Dette : aucune nouvelle dette de code; matrice à affiner au niveau des paramètres et preuves sources. Statuts futurs : non étudié, étudié, non implémenté, partiel, implémenté, testé, qualifié en match, écart justifié, non applicable. Prochaine action exacte : compléter les contrats de réécriture et points Drefsante non vérifiés; les lectures natives sont des références uniquement. Si accès externe nécessite recherche nouvelle, demander accord. Si archive Drefsante indispensable et inaccessible, demander archive. Ne pas commencer A1 avant clôture A0.

## A0 — vérification native LUGL
Lecture directe à f5c107d8b6dd258f59d4fd98cdb8f2111c04ea31 : Cargo.toml, README, Cargo.lock (b6cec9b6), Makefile (2134b80b). Rust édition 2024, minimum annoncé 1.85 à confirmer avec dépendances verrouillées. Dépendances indicatif 0.18.6, rand 0.8 small_rng, rayon 1.12.0, serde 1.0.229 derive, serde_json 1, toml 1.2.3. Compilation native sans dépendance Java/Python déclarée. Reprendre Cargo.lock et données réglementaires natives. Commandes de référence : cargo build --release --locked ; cargo test --release --locked ; target/release/blood_bowl_rl play --ruleset bb2016 --home-bot stock --away-bot stock --games 1. Non exécutées. Le Makefile fournit aussi bench et validate. Ne pas lancer setup ou sniff (entraînement). Les chemins models/bb2016.net et outputs/bb2016/latest.net renvoient 404 à cette révision; .gitignore également. Ne pas conclure à l'absence de tout checkpoint dans toutes les distributions. Demander à l'auteur ou à l'utilisateur un .net BB2016 compatible (idéalement ck_013 ou latest.net), sans entraînement ni remplacement arbitraire. Stock reste référence technique explicitement nommée. Historique : l'import natif envisagé a été explicitement rejeté par l'utilisateur; aucune copie effectuée. A0 reste ouvert : modèle, arbitrage tactique et complétude de matrice à confirmer. Aucun test, CI ou code moteur modifié dans ce lot.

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
