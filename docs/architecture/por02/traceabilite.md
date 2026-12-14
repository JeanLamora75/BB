# POR02 — Traçabilité de qualification

Source : mission Amelia validée, PL07.3 au commit 86860ffb82f7638aaeba1424a31b153bf7373a92. Base POR01 e1acfa2c1a36b76682f2c2067e16ef84ca29457b. Aucune homologation artistique. Verdicts actualisés après lecture de la CI 49269894445.

## Décisions
| ID | Objet | Preuve prévue |
|---|---|---|
| D01 | Autonomie | generator / tests / Q1-Q2 |
| D02 | Aucune image | generator / tests / Q1-Q2 |
| D03 | Contrat POR01 | generator / tests / Q1-Q2 |
| D04 | Individuel et lots | generator / tests / Q1-Q2 |
| D05 | Sans persistance | generator / tests / Q1-Q2 |
| D06 | Pas de générateur joueurs | generator / tests / Q1-Q2 |
| D07 | Catalogue espèce/sexe | generator / tests / Q1-Q2 |
| D08 | Huit combinaisons | generator / tests / Q1-Q2 |
| D09 | Candidats masculins en qualification | generator / tests / Q1-Q2 |
| D10 | Refus production | generator / tests / Q1-Q2 |
| D11 | Pas de substitution | generator / tests / Q1-Q2 |
| D12 | Diagnostic indisponibilité | generator / tests / Q1-Q2 |
| D13 | Gabarit compatible | generator / tests / Q1-Q2 |
| D14 | Composants requis | generator / tests / Q1-Q2 |
| D15 | Facultatifs pondérés | generator / tests / Q1-Q2 |
| D16 | Non applicables exclus | generator / tests / Q1-Q2 |
| D17 | Compatibilité anatomique/graphique | generator / tests / Q1-Q2 |
| D18 | Révision active unique | generator / tests / Q1-Q2 |
| D19 | Paramètres effectifs | generator / tests / Q1-Q2 |
| D20 | Équipement exclu | generator / tests / Q1-Q2 |
| D21 | Palettes compatibles | generator / tests / Q1-Q2 |
| D22 | Synchronisation | generator / tests / Q1-Q2 |
| D23 | Poids carnations/iris | generator / tests / Q1-Q2 |
| D24 | Probabilité cicatrice | generator / tests / Q1-Q2 |
| D25 | Probabilité tatouage | generator / tests / Q1-Q2 |
| D26 | Limite marques | generator / tests / Q1-Q2 |
| D27 | Pas unicité mondiale | Q3 |
| D28 | Diversité équipe | Q3 |
| D29 | Détection doublon | Q3 |
| D30 | Retirages bornés | Q3 |
| D31 | Doublon accepté | Q3 |
| D32 | Diversité perceptuelle distincte | Q3 |
| D33 | Seed facultative | generator / tests / Q1-Q2 |
| D34 | Reproductibilité | generator / tests / Q1-Q2 |
| D35 | Versions et politique | generator / tests / Q1-Q2 |
| D36 | Choix explicites | generator / tests / Q1-Q2 |
| D37 | Trois validations POR01 | generator / tests / Q1-Q2 |
| D38 | Diagnostics | generator / tests / Q1-Q2 |
| D39 | Pas écrasement | generator / tests / Q1-Q2 |
| D40 | Statistiques | Q1/Q2/Q3 |

## Critères
| ID | Objet | Preuve / réserve | Verdict |
|---|---|---|---|
| CA01 | Autonomie | generator | PASS (périmètre qualification) |
| CA02 | Aucune composition | generator | PASS (périmètre qualification) |
| CA03 | Conformité POR01 | Q1 / POR01 | PASS (périmètre qualification) |
| CA04 | Sans base | generator | PASS (périmètre qualification) |
| CA05 | Huit combinaisons | test_catalogues | PASS (périmètre qualification) |
| CA06 | Catalogue exact | test_catalogues | PASS (périmètre qualification) |
| CA07 | Pas de substitution | test_catalogues | PASS (périmètre qualification) |
| CA08 | Diagnostic indisponibilité | test_catalogues | PASS (périmètre qualification) |
| CA09 | Refus candidats production | test_catalogues | PASS (périmètre qualification) |
| CA10 | Composants requis | Q1 | PASS (périmètre qualification) |
| CA11 | Facultatifs pondérés | Q2 / test_bounds | PASS (périmètre qualification) |
| CA12 | Non applicables exclus | Q1 | PASS (périmètre qualification) |
| CA13 | Compatibilité anatomique et graphique | CI 49269894445 — POR01 graphics; limites des règles natives | PASS — règles exécutables POR01; tests négatifs gabarit, révision, identité, catégorie. Pas d'homologation anatomique indépendante. |
| CA14 | Révision active unique | CI 49269894445 — choose; unicité par identifiant | PASS — test_ca14_multiple_active_revisions |
| CA15 | Palettes compatibles | Q1/Q2 | PASS (périmètre qualification) |
| CA16 | Synchronisation | test_palette_sync | PASS (périmètre qualification) |
| CA17 | Poids peau et iris | CI 49269894445 — policy; poids non uniformes à tester | PASS — test_ca17_weighted_palettes : 754/246 carnations, 743/257 iris sur 1000. |
| CA18 | Limite cicatrice | Q1 / schema | PASS (périmètre qualification) |
| CA19 | Limite tatouage | Q1 / schema | PASS (périmètre qualification) |
| CA20 | Paramètres visuels effectifs | Audit CA20 409e4804 + test_ca20_nonvisual_context + validation explicite du propriétaire | PASS — périmètre fonctionnel du générateur |
| CA21 | Doublons équipe | Q3 | PASS (périmètre qualification) |
| CA22 | Retirages bornés | Q3 / test_bounds | PASS (périmètre qualification) |
| CA23 | Saturation acceptée | CI 49269894445 — Q3 saturation; espace réduit à éprouver | PASS — test_ca23_exhaustive_singleton : 9 tentatives, doublon valide accepté. |
| CA24 | Reproductibilité | test_reproducibility | PASS (périmètre qualification) |
| CA25 | Versions identifiables | provenance et politique | PASS (périmètre qualification) |
| CA26 | Choix explicites | test_reproducibility | PASS (périmètre qualification) |
| CA27 | Pas écrasement | test_reproducibility | PASS (périmètre qualification) |
| CA28 | Lots mixtes | test_batch | PASS (périmètre qualification) |
| CA29 | Distributions | Q2 | PASS (périmètre qualification) |
| CA30 | Zéro incompatible | Q1/Q2/Q3 | PASS (périmètre qualification) |

## Stories P0
| Story | Livraison |
|---|---|
| S01 | Entrées/sorties — code publié et tests exécutés |
| S02 | Catalogues — code publié et tests exécutés |
| S03 | Morphologie — code publié et tests exécutés |
| S04 | Palettes et marques — code publié et tests exécutés |
| S05 | Équipe — code publié et tests exécutés |
| S06 | Reproductibilité — code publié et tests exécutés |
| S07 | Lots — code publié et tests exécutés |
| S08 | Statistiques — code publié et tests exécutés |

GAP17 : clôturé dans le périmètre fonctionnel validé. GAP12 : ouvert, aucune qualification perceptuelle. Aucun travail POR03–08.

## Contrat et protocole
Generator(root) vérifie les archives SHA-256 et les ressources au chargement. generate(species, gender, mode, seed, policy, team, existing) retourne ok, config POR01 ou null, diagnostics, attempts et, en cas de succès, policy et duplicate. batch(requests) retourne un résultat par demande. Le mode par défaut production refuse les candidats. Une politique explicite contient id, optional, defaultOptional, scar, tattoo, skinWeights, irisWeights, maxRetries. Les poids absents valent 1 ; valeurs 0 permises. Les probabilités sont provisoires. La version d'algorithme inclut le SHA-256 de la politique ; conserver la politique retournée pour reproduction. La comparaison d'équipe utilise les champs morphologiques canoniques, pas une empreinte POR04. Q2 utilise 5 écarts-types binomiaux (minimum 1 occurrence), conditionnellement à la présence ; sans contexte équipe. Q3 : 250 équipes de 12 par espèce, comparaison appariée par seed. Les tests ne prouvent pas la diversité perceptuelle ni la compatibilité au-delà des règles POR01.

## Qualification observée — CI 49239050420
Source testé : 64797df5d366dda0f790e3676a5f6a98f9951f4b. Archives relues : proofs/49239050420/{receipt.json,unit.txt,campaigns.json}. Six tests unitaires réussis. Q1 : 4000/4000, zéro incompatible. Q2 : 40000 tirages, 423 contrôles de fréquence conformes (171 humain, 28 orc, 122 elfe, 102 nain). Q3 : 1000 équipes, 12000 joueurs, 24 doublons avant (0,2 %), zéro après, 24 retirages, tous orcs (0,8 % avant). Limite zéro et acceptation du doublon vérifiées. Q2 : cheveux humains 50,50 %, pilosité 49,90 %, cicatrices 15,06 %, tatouages 10,16 %, défenses orques 48,98 %, cheveux elfes 49,57 %. Les taux proviennent du rapport, pas d'une qualification perceptuelle.

Bilan : 25 critères PASS dans le périmètre testé, 5 partiels (CA13, CA14, CA17, CA20, CA23). S01/S02/S06/S07 : qualifiées dans le périmètre testé ; S03/S04/S05/S08 : réserves associées. GAP17 partiel, GAP12 ouvert. Aucune homologation production, aucun catalogue féminin disponible. Les politiques restent provisoires. POR02 non clôturé au sens strict des 30 critères. Aucune modification main/Jira.

## Qualification optimisée — CI 49269894445
Source testé : 726b79f334ebadc711bfd4c341e96f233e5b1220. Archives relues : proofs/49269894445/{receipt.json,unit.txt,campaigns.json}. SUCCESS, 19/19 tests en 9,102 s, dont 8 POR01 et 11 POR02. R2/R3 : 1200 sélections historiques sans régression détectée. CA17 : 754/246 carnations, 743/257 iris; zéro sélection des autres références. Q1 : 4000/4000. Q2 : 40000, 423/423 contrôles. Q3 : 1000 équipes, 12000 joueurs, 24 doublons avant, zéro après, 24 retirages. Durées : initialisation 0,4048 s; Q1 19,1088 s; Q2 63,1623 s; Q3 39,0850 s; total mesuré 121,7644 s. Pas de facteur de vitesse fiable sans mesure antérieure comparable. Les tests de non-régression sont Python, pas une nouvelle recette PostgreSQL/Node.

Verdict intermédiaire historique : 29 critères PASS dans le périmètre des règles exécutables, CA20 PARTIEL. S01–S04/S06/S07 qualifiées dans ce périmètre; S05/S08 restent limitées par CA20. GAP12 ouvert; GAP17 reste partiel au sens strict de la mission. Le contrôle des paramètres non visuels de contexte ne démontre pas à lui seul l'effet visuel de chaque référence native; aucune composition d'image ni homologation de production n'est effectuée. POR02 non clôturé définitivement. Aucun changement main/Jira.

## Clôture définitive — 14 décembre 2026
Le propriétaire valide explicitement la distinction entre exclusion des paramètres connus sans effet morphologique (POR02-CA20) et qualification visuelle exhaustive des références natives (chantier graphique distinct). CA20 PASS dans ce périmètre : test nonvisual_context, règles d'applicabilité des palettes, audit R2/R3 versionné dans ca20-audit.md (commit 409e4804d14d947971d20197581dfa0e8d1581d4). Les 63 références humaines non couvertes restent à qualifier graphiquement; aucune homologation artistique ni perceptuelle implicite.

Verdict final : 30/30 critères conformes dans le périmètre fonctionnel validé, 40 décisions consolidées, 8/8 stories qualifiées. GAP17 clôturé; GAP12 ouvert. POR02 clôturé. CI de référence 49269894445 SUCCESS, source technique 726b79f334ebadc711bfd4c341e96f233e5b1220, preuves permanentes dans proofs/49269894445. 19 tests réussis, Q1 4000/4000, Q2 40000 et 423/423 contrôles, Q3 1000 équipes et 24 doublons éliminés sur 12000 joueurs, durée 121,764 s. Les quatre catalogues masculins restent candidats, les quatre féminins indisponibles, production refusée. Non-régression Python POR01 démontrée, pas de nouvelle recette locale Node/PostgreSQL. Aucun travail POR03–08, aucune modification main ou Jira.
