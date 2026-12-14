# POR02 — Traçabilité de qualification

Source : mission Amelia validée, PL07.3 au commit 86860ffb82f7638aaeba1424a31b153bf7373a92. Base POR01 e1acfa2c1a36b76682f2c2067e16ef84ca29457b. Aucune homologation artistique. Les états sont provisoires jusqu'à lecture de la CI.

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
| CA13 | Compatibilité anatomique et graphique | POR01 graphics; limites des règles natives | PARTIEL — Compatibilité limitée aux règles exécutables POR01; pas de preuve anatomique indépendante. |
| CA14 | Révision active unique | choose; unicité par identifiant | PARTIEL — Unicité par identifiant vérifiée par code, pas de test négatif multi-révisions. |
| CA15 | Palettes compatibles | Q1/Q2 | PASS (périmètre qualification) |
| CA16 | Synchronisation | test_palette_sync | PASS (périmètre qualification) |
| CA17 | Poids peau et iris | policy; poids non uniformes à tester | PARTIEL — Poids configurables implémentés; Q2 uniforme uniquement. |
| CA18 | Limite cicatrice | Q1 / schema | PASS (périmètre qualification) |
| CA19 | Limite tatouage | Q1 / schema | PASS (périmètre qualification) |
| CA20 | Paramètres visuels effectifs | morphology; effet visuel non démontré | PARTIEL — Exclusion des métadonnées et équipements démontrée par code; équivalence visuelle des composants non démontrée. |
| CA21 | Doublons équipe | Q3 | PASS (périmètre qualification) |
| CA22 | Retirages bornés | Q3 / test_bounds | PASS (périmètre qualification) |
| CA23 | Saturation acceptée | Q3 saturation; espace réduit à éprouver | PARTIEL — Limite zéro testée; saturation complète d'un espace réduit non démontrée. |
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
| S01 | Entrées/sorties — code publié, recette attendue |
| S02 | Catalogues — code publié, recette attendue |
| S03 | Morphologie — code publié, recette attendue |
| S04 | Palettes et marques — code publié, recette attendue |
| S05 | Équipe — code publié, recette attendue |
| S06 | Reproductibilité — code publié, recette attendue |
| S07 | Lots — code publié, recette attendue |
| S08 | Statistiques — code publié, recette attendue |

GAP17 : générateur et qualification à démontrer. GAP12 : ouvert, aucune qualification perceptuelle. Aucun travail POR03–08.

## Contrat et protocole
Generator(root) vérifie les archives SHA-256 et les ressources au chargement. generate(species, gender, mode, seed, policy, team, existing) retourne ok, config POR01 ou null, diagnostics, attempts et, en cas de succès, policy et duplicate. batch(requests) retourne un résultat par demande. Le mode par défaut production refuse les candidats. Une politique explicite contient id, optional, defaultOptional, scar, tattoo, skinWeights, irisWeights, maxRetries. Les poids absents valent 1 ; valeurs 0 permises. Les probabilités sont provisoires. La version d'algorithme inclut le SHA-256 de la politique ; conserver la politique retournée pour reproduction. La comparaison d'équipe utilise les champs morphologiques canoniques, pas une empreinte POR04. Q2 utilise 5 écarts-types binomiaux (minimum 1 occurrence), conditionnellement à la présence ; sans contexte équipe. Q3 : 250 équipes de 12 par espèce, comparaison appariée par seed. Les tests ne prouvent pas la diversité perceptuelle ni la compatibilité au-delà des règles POR01.

## Qualification observée — CI 49239050420
Source testé : 64797df5d366dda0f790e3676a5f6a98f9951f4b. Archives relues : proofs/49239050420/{receipt.json,unit.txt,campaigns.json}. Six tests unitaires réussis. Q1 : 4000/4000, zéro incompatible. Q2 : 40000 tirages, 423 contrôles de fréquence conformes (171 humain, 28 orc, 122 elfe, 102 nain). Q3 : 1000 équipes, 12000 joueurs, 24 doublons avant (0,2 %), zéro après, 24 retirages, tous orcs (0,8 % avant). Limite zéro et acceptation du doublon vérifiées. Q2 : cheveux humains 50,50 %, pilosité 49,90 %, cicatrices 15,06 %, tatouages 10,16 %, défenses orques 48,98 %, cheveux elfes 49,57 %. Les taux proviennent du rapport, pas d'une qualification perceptuelle.

Bilan : 25 critères PASS dans le périmètre testé, 5 partiels (CA13, CA14, CA17, CA20, CA23). S01/S02/S06/S07 : qualifiées dans le périmètre testé ; S03/S04/S05/S08 : réserves associées. GAP17 partiel, GAP12 ouvert. Aucune homologation production, aucun catalogue féminin disponible. Les politiques restent provisoires. POR02 non clôturé au sens strict des 30 critères. Aucune modification main/Jira.
