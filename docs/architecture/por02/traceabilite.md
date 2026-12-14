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
| CA01 | Autonomie | generator | À qualifier |
| CA02 | Aucune composition | generator | À qualifier |
| CA03 | Conformité POR01 | Q1 / POR01 | À qualifier |
| CA04 | Sans base | generator | À qualifier |
| CA05 | Huit combinaisons | test_catalogues | À qualifier |
| CA06 | Catalogue exact | test_catalogues | À qualifier |
| CA07 | Pas de substitution | test_catalogues | À qualifier |
| CA08 | Diagnostic indisponibilité | test_catalogues | À qualifier |
| CA09 | Refus candidats production | test_catalogues | À qualifier |
| CA10 | Composants requis | Q1 | À qualifier |
| CA11 | Facultatifs pondérés | Q2 / test_bounds | À qualifier |
| CA12 | Non applicables exclus | Q1 | À qualifier |
| CA13 | Compatibilité anatomique et graphique | POR01 graphics; limites des règles natives | À qualifier |
| CA14 | Révision active unique | choose; unicité par identifiant | À qualifier |
| CA15 | Palettes compatibles | Q1/Q2 | À qualifier |
| CA16 | Synchronisation | test_palette_sync | À qualifier |
| CA17 | Poids peau et iris | policy; poids non uniformes à tester | À qualifier |
| CA18 | Limite cicatrice | Q1 / schema | À qualifier |
| CA19 | Limite tatouage | Q1 / schema | À qualifier |
| CA20 | Paramètres visuels effectifs | morphology; effet visuel non démontré | À qualifier |
| CA21 | Doublons équipe | Q3 | À qualifier |
| CA22 | Retirages bornés | Q3 / test_bounds | À qualifier |
| CA23 | Saturation acceptée | Q3 saturation; espace réduit à éprouver | À qualifier |
| CA24 | Reproductibilité | test_reproducibility | À qualifier |
| CA25 | Versions identifiables | provenance et politique | À qualifier |
| CA26 | Choix explicites | test_reproducibility | À qualifier |
| CA27 | Pas écrasement | test_reproducibility | À qualifier |
| CA28 | Lots mixtes | test_batch | À qualifier |
| CA29 | Distributions | Q2 | À qualifier |
| CA30 | Zéro incompatible | Q1/Q2/Q3 | À qualifier |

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
