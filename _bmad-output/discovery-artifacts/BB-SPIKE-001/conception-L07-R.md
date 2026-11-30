# L07-R — Conception tactique V1 proposée
Statut : BB-TACT-01..30 et chantier validés par le porteur ; arbitrages ci-dessous NON VALIDÉS. Aucun changement moteur autorisé avant validation. John pilote ; Mary/Winston conception ; Amelia code ; Murat QA ; Sally UX ; Camille documentation. Rôles instruits manuellement, sans uv. Branche study/bb-spike-001, aucune fusion main ni mutation Jira.
## Preuves et références
Recette utilisateur : H/O, A/B, seed21, receiver0, score0-0, 32 tours, 35 actions, 20000 expansions, 29 fins budget et 3 turnovers (exports utilisateur). Empreinte historique 647803717870220a3e28f5657ac3a09c0befe46f5f8b14e0d645ff873bc36b1c. Ne pas publier les fichiers utilisateur bruts. Références : passation-L06.md, protocole-experimental.md P01..07, TAC V0, src/ai/{policy-a,paths,evaluation,search}.ts, LRB6 fourni p7 : une action par joueur, séquentielle, fin volontaire possible, turnovers réglementaires. Pas de nouvelle recherche web. Le moteur actuel consomme son budget partagé puis end ; P01 exigeait déjà secours légal. Le pathfinding par coût croissant et quota peut ne pas atteindre les objectifs éloignés ; valeur immédiate et projection success-only limitées. 
## Arbitrages soumis au porteur
| ID | Recommandation | Décision proposée |
|---|---|---|
| BB-R-AD-01 | B | Planificateur stratégique et recherche commune TS ; conserver règles, offline, Worker |
| BB-R-AD-02 | B | Objectif de drive réévalué après événements ; récupération/sécurisation/progression/score/temporisation/défense |
| BB-R-AD-03 | C | Missions dynamiques selon profils, compétences, situation |
| BB-R-AD-04 | B | Ordre utilité/risque/urgence, actions sûres utiles avant risque sauf urgence |
| BB-R-AD-05 | C | Budget principal par tour + secours déterministe borné et comptabilisé séparément ; 250/1000/3000 historiques provisoires ; plafond total à figer avant qualification |
| BB-R-AD-06 | C | Fin réglementaire ou absence d'action utile après secours ; sécurité technique = échec explicite |
| BB-R-AD-07 | B | Ramasseur selon accessibilité, réussite, protection ; considérer tous candidats pertinents et approche si inaccessible |
| BB-R-AD-08 | C | Offensive contextuelle, cage/écran/transfert/percée non imposés |
| BB-R-AD-09 | B | Défense pression/couverture/soutiens/blocages |
| BB-R-AD-10 | B | A/B/C socle commun, recherche graduée, pas de dés truqués ; supériorité à démontrer |
| BB-R-AD-11 | C | Exploiter profils plutôt que coder une IA par race |
| BB-R-AD-12 | B | Formations offensives/défensives légales adaptées aux effectifs |
| BB-R-AD-13 | C | Risque et relances contextuels selon règles, compétences, urgence |
| BB-R-AD-14 | A | Budgets déterministes indépendants du matériel ; temps hors hash |
| BB-R-AD-15 | B | Export unique et explications factuelles ; pas de trace exhaustive des hypothèses |
## Architecture
Etat réel -> analyse (possession, score, tours, menaces) -> objectif drive et missions temporaires -> générateur légal commun (chemins orientés objectifs, couverture de tous éligibles, relèvement, blocages, transferts) -> évaluation risque/utilité -> A glouton, B faisceau borné, C réponses adverses abstraites/bornées -> validation/exécution Drive -> réévaluation. Projections isolées du RNG réel, aucune mutation de règles. Départager de façon stable. Budget secours : borne par joueur/action et par tour à définir/tester explicitement avant code ; pas de boucle ni fin automatique au seul épuisement principal. Si secours ne peut être exhaustif, distinguer absence d'option utile parmi options examinées et impossibilité technique ; ne pas prétendre optimum global. Version IA/évaluation/budget dans manifestes ; archives historiques inchangées ; compatibilité replay v1 ou migration explicite.
## Plan de réalisation
R1 TACT01..06 : budget, secours, couverture, fins, relèvement. R2 07..14 : récupération, profils, progression, protection, cage/écrans, receveurs/transferts, urgence. R3 15..21 : pression, couloirs, zones, soutiens, blocs, repositionnement, relances ; placement AD12 transversal. R4 22..26 : participation, inactivité contextualisée, délai récupération, causes fin, dossier unique. R5 27..30 : seed21 avant/après, trois races, déterminisme et performances. Chaque lot tests et CI sur SHA réel ; fixtures avant correction. 
## Contrat QA proposé
Seed21 : reproduire baseline et conserver métriques, vérifier récupération dès premier tour receveur si trajet légal raisonnable, sinon approche justifiée, distinguer tentative/échec de dés ; pas de score imposé ni quota d'activations. Zéro fin due au seul budget principal ; contrôle secours épuisé et absence d'action utile, pas d'action illégale ; invariants. Tester scénario sans risque TD, ballon proche/éloigné, joueur au sol, soutien, bloc favorable, défense immédiate, temps restant, bonus engagement, effectifs réduits. TAC04 V0 doit évoluer explicitement (budget zéro -> secours légal, pas fin systématique) avant gel TAC V1 ; ne pas modifier oracles après résultats sans nouvelle version. G4 18/20 et 6/6 critiques, calibration distincte. Seed21 régression connue, pas graine finale indépendante. G0/G1/G2 réserves à traiter ; G3 à rejouer sur nouvelle IA ; G5/G6 interdits tant que gates précédentes non qualifiées ; G7 physique non exécuté. Benchmarks historiques non comparables sans version/config identiques, renouveler après refonte, objectifs P06 inchangés. 
## Livraison
Conserver lancement GitHub Desktop précompilé, aucun npm local, sans ZIP ; vérifier publication Windows réelle. Reste validation des quinze arbitrages, spécification numérique budgets/heuristiques et oracles avant implémentation. Aucune CI nouvelle d'implémentation dans cette revue.
