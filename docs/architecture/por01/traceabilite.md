# POR01 — Matrice de traçabilité exhaustive

État intermédiaire : aucune clôture. CI initiale [49228205778](https://github.com/JeanLamora75/BB/actions/runs/49228205778), conclusion non relevée à la rédaction.

## Décisions
| ID | Décision | Story | Critères | Preuve / code | État |
|---|---|---|---|---|---|
| POR01-D01 | Conserver 44 champs | S01 | CA01 | SQL inchangé | statique |
| POR01-D02 | Joueurs sans portrait | S03 | CA02 | validation.py / test_modes | CI attendue |
| POR01-D03 | portrait_config source procédurale | S02 | CA02,CA17 | schema / validation.py | partiel |
| POR01-D04 | portrait_path permanent | S03 | CA02 | validation.py / liste autorisée | partiel |
| POR01-D05 | Interdire cache persistant | S03 | CA02,CA03 | validation.py / liste autorisée | partiel |
| POR01-D06 | Refuser nouveaux états ambigus | S03 | CA03 | validation.py / test_modes | intégration absente |
| POR01-D07 | Auditer avant exclusivité SQL | S01 | CA04 | audit-players.sql | base réelle inaccessible |
| POR01-D08 | Ne rien supprimer automatiquement | S06 | CA20 | qualification.md / SQL inchangé | statique |
| POR01-D09 | Huit combinaisons | S02 | CA06 | schema / test_structure_and_production | CI attendue |
| POR01-D10 | Cohérence métier | S03 | CA07 | validation.py | CI attendue |
| POR01-D11 | Gabarit précis | S04 | CA13 | bundle.py / graphics.py | CI attendue |
| POR01-D12 | Pas de substitution sexuelle | S05 | CA08 | graphics.py | CI attendue |
| POR01-D13 | Séparer structure/disponibilité | S05 | CA05,CA08 | validation.py / graphics.py | CI attendue |
| POR01-D14 | Candidats techniques | S05 | CA15 | graphics.py production=False | CI attendue |
| POR01-D15 | Exclure non homologués | S05 | CA15 | graphics.py production=True | CI attendue |
| POR01-D16 | Identifiants et révisions | S04 | CA13 | bundle.py / graphics.py | révision liée au commit, à qualifier |
| POR01-D17 | Obligatoires natifs | S04 | CA09 | bundle.py / graphics.py | CI attendue |
| POR01-D18 | Facultatif/non applicable | S05 | CA10,CA11 | graphics.py | tests négatifs à compléter |
| POR01-D19 | Palettes effectives | S05 | CA12 | graphics.py | tests négatifs à compléter |
| POR01-D20 | Synchronisation par défaut | S05 | CA12 | corpus natifs synchronisés | règle de défaut non implémentée |
| POR01-D21 | Marques max une | S02 | CA05 | schema | test négatif à compléter |
| POR01-D22 | Équipement contextuel distinct | S02 | CA18 | schema | CI attendue |
| POR01-D23 | Révision stable changement équipe | S03 | CA18 | contrat sans contexte | test transition absent |
| POR01-D24 | schemaVersion=1 | S02 | CA05 | schema | CI attendue |
| POR01-D25 | Versions indépendantes | S04 | CA13 | schema / bundle.py | partiel |
| POR01-D26 | Manifestes immuables | S04 | CA14,CA19 | bundle.py / graphics.py | artefacts CI attendus |
| POR01-D27 | Seed facultative non autoritaire | S02 | CA17 | schema | test dédié absent |
| POR01-D28 | Refus historique incompatible | S05 | CA16 | graphics.py | tests négatifs à compléter |
| POR01-D29 | Migration explicite préservant apparence | S06 | CA20 | qualification.md | non éprouvée |
| POR01-D30 | Diagnostics exploitables | S05 | CA07,CA16 | validation.py / graphics.py | CI attendue |

## Critères
| ID | État / preuve |
|---|---|
| POR01-CA01 | SQL 44 champs inchangé |
| POR01-CA02 | Modes et test_modes |
| POR01-CA03 | Refus ambigu mais intégration écriture absente |
| POR01-CA04 | Audit SQL non exécuté sur base réelle |
| POR01-CA05 | Draft 2020-12, CI attendue |
| POR01-CA06 | 8 couples, test structure |
| POR01-CA07 | Identité, test structure |
| POR01-CA08 | Catalogue exact, test féminin |
| POR01-CA09 | Slots requis, test négatif à compléter |
| POR01-CA10 | Corpus R2/R3 facultatifs |
| POR01-CA11 | Contrôle catégorie, test négatif absent |
| POR01-CA12 | Contrôle palettes, défaut à compléter |
| POR01-CA13 | Références versionnées, CI attendue |
| POR01-CA14 | Manifestes SHA-256, CI attendue |
| POR01-CA15 | Candidats refusés en production, CI attendue |
| POR01-CA16 | Diagnostics présents, test suppression absent |
| POR01-CA17 | Seed facultative, test dédié absent |
| POR01-CA18 | Contexte absent du contrat, test transition absent |
| POR01-CA19 | Lecture locale, CI attendue |
| POR01-CA20 | Stratégie non éprouvée |

## Stories et écarts
| Story | Écart | Livraison / réserve |
|---|---|---|
| S01 | GAP15 | Audit statique et SQL, audit réel restant |
| S02 | GAP13 | Schéma versionné, recette attendue |
| S03 | GAP14 | Validation isolée, écriture et transition non intégrées |
| S04 | GAP16 | Génération de bundle candidat, archive durable à confirmer |
| S05 | GAP14/16 | Contrôles locaux, tests négatifs à compléter |
| S06 | GAP13–16 | CI R2/R3, migration non exécutée |

Aucun écart déclaré fermé. Aucun changement de main ou Jira.
