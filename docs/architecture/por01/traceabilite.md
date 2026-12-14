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

## Qualification consolidée — 14 décembre 2026
Les états ci-dessous remplacent les états intermédiaires ci-dessus. Sources : CI [49230214117](https://github.com/JeanLamora75/BB/actions/runs/49230214117) et [49230358140](https://github.com/JeanLamora75/BB/actions/runs/49230358140), toutes deux réussies. 7 tests Python, 4 Node, 1000 R2 et 200 R3 ; POR01_SQL_ROLLBACK_OK. Les deux JSON et le reçu sont présents dans Git. Les journaux .log ne sont pas présents ; correction .txt dea81ba14a4d750e0ce9fb581e3ca48d563fa4f6, recette à confirmer.

| Critère | Verdict | Preuve / réserve |
|---|---|---|
| POR01-CA01 | PASS | 44 champs vérifiés par la recette SQL |
| POR01-CA02 | PARTIEL | Modes testés ; aucun catalogue procédural homologué et registre permanent exhaustif non démontré |
| POR01-CA03 | PARTIEL | Pont Node testé et appelé par savePlayer ; test réel des écritures via savePlayer absent |
| POR01-CA04 | BLOQUÉ | Audit de la base réelle non exécuté |
| POR01-CA05 | PASS | Draft 2020-12 exécuté sur les corpus |
| POR01-CA06 | PASS | 8 identités structurelles, quatre candidates et quatre indisponibles |
| POR01-CA07 | PASS | Contrôle identité métier et cas négatif |
| POR01-CA08 | PASS | Refus catalogue féminin, sans substitution |
| POR01-CA09 | PASS | Composants requis testés |
| POR01-CA10 | PASS | Absence facultative explicite testée |
| POR01-CA11 | PASS | Catégorie non applicable refusée |
| POR01-CA12 | PASS | Palettes applicables et synchronisation testées |
| POR01-CA13 | PARTIEL | Références versionnées par commit, granularité native et historique moteur non démontrés |
| POR01-CA14 | PASS | Empreintes ressources, altération et absence testées ; bundle archivé |
| POR01-CA15 | PASS | Candidats refusés en production |
| POR01-CA16 | PASS | Références historiques incompatibles et ressources absentes refusées |
| POR01-CA17 | PASS | Seed indépendante des choix explicites |
| POR01-CA18 | PASS | Transition d’apparence et changement équipe testés hors écriture réelle |
| POR01-CA19 | PASS | Résolution locale sans réseau dans les validateurs |
| POR01-CA20 | PARTIEL | Retour arrière transactionnel SQL sur fixture réussi ; préservation visuelle d’une conversion réelle non démontrée |

Bilan : 15 PASS, 4 PARTIEL, 1 BLOQUÉ. Les résultats R2/R3 démontrent la compatibilité des sélections, pas une recomposition visuelle. GAP13 démontré ; GAP14 partiel (écritures réelles et registre permanent) ; GAP15 ouvert (audit réel) ; GAP16 partiel (bundle immuable archivé, granularité et provenance historique restantes). POR01 non clôturé.

## Qualification finale du socle disponible — 14 décembre 2026
CI [49231332253](https://github.com/JeanLamora75/BB/actions/runs/49231332253) : succès intégral, 7 tests Python, 5 Node (dont savePlayer sur PostgreSQL), 1200 sélections historiques, retour arrière SQL et refus du déploiement sur table non vide. Reçu, node.txt et postgres.txt relus dans Git. Le propriétaire déclare la table locale vide ; aucun accès ni changement local.

| Critère | Verdict actualisé |
|---|---|
| CA01 | PASS — 44 colonnes en recette |
| CA02 | PARTIEL — aucun portrait et refus des modes invalides en écriture réelle ; personnalisé positif seulement au pont, procédural candidat non homologué |
| CA03 | PASS — créations et modifications ambiguës refusées par savePlayer, données préservées |
| CA04 | À CONFIRMER — zéro joueur déclaré par propriétaire, audit SQL non exécuté |
| CA05 | PASS — schéma exécutable |
| CA06 | PASS — huit identités structurelles |
| CA07 | PASS — cohérence identité |
| CA08 | PASS — aucune substitution |
| CA09 | PASS — composants requis |
| CA10 | PASS — facultatifs |
| CA11 | PASS — non applicable |
| CA12 | PASS — synchronisation |
| CA13 | PARTIEL — révisions figées au commit source, provenance moteur historique non attestée |
| CA14 | PASS — intégrité SHA-256 |
| CA15 | PASS — candidats refusés en production |
| CA16 | PASS — ressources historiques indisponibles refusées |
| CA17 | PASS — seed non autoritaire |
| CA18 | PASS — transition d'apparence |
| CA19 | PASS — validation locale |
| CA20 | PASS CONDITIONNEL — installation préventive sur table vide et rollback de recette réussis ; conversion visuelle sans objet si zéro joueur confirmé |

Bilan : 16 PASS, 1 PASS conditionnel, 2 PARTIEL, 1 À CONFIRMER. Ne pas homologuer artificiellement les ressources ni inventer de provenance. Aucun déploiement local, aucun changement main/Jira.
