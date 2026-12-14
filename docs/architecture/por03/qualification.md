# POR03 — Qualification intermédiaire
Source testée : d49ad85cc199997cb5f347e7a4da16469a89c180.
CI 49288177735 : Linux et Windows, 24 tests Python réussis chacun, intégration Node réussie, C4 réussie dans sa couverture actuelle. C1–C3 interrompues par assertion tronquant les identifiants natifs imbriqués. Correctif 3333ee4bdb28d86e404c71b5a69e7a045cd6090f non encore qualifié.
PASS limité à la preuve indiquée ; PARTIEL signifie non clôturable ; ATTENTE signifie preuve manquante.
| Critère | Verdict | Preuve / réserve |
|---|---|---|
| CA01 | PASS | Compositeur autonome, tests natifs |
| CA02 | PASS | Adaptateurs Pillow V2, inspection code |
| CA03 | PASS | Intégration Node native |
| CA04 | PASS | Configurations POR02 dans tests natifs |
| CA05 | PASS | Rejet structure invalide |
| CA06 | PARTIEL | Aucun tirage dans chemin de composition ; corpus complet attendu |
| CA07 | PASS | Configuration inchangée, service sans écriture métier |
| CA08 | PARTIEL | Quatre espèces testées ; C1 complète attendue |
| CA09 | PASS | Contrat POR01 huit identités |
| CA10 | PASS | Validation catalogue exact POR01 réexécutée |
| CA11 | PARTIEL | Archives explicites ; coexistence historique effective non démontrée |
| CA12 | PARTIEL | Archives corrompues refusées ; corruption graphique individuelle à tester |
| CA13 | PARTIEL | Ressources locales ; isolation réseau explicite à démontrer |
| CA14 | PASS | Production candidate refusée |
| CA15 | PARTIEL | Moteurs natifs réutilisés ; preuve graphique complète attendue |
| CA16 | PARTIEL | Assertions corpus corrigées mais non rejouées |
| CA17 | PARTIEL | Palettes et marques ; C1 complète attendue |
| CA18 | PARTIEL | Couleurs équipe et config inchangée ; préservation pixels intrinsèques à démontrer |
| CA19 | PASS | Configuration et révision inchangées en test contexte |
| CA20 | PASS | Composition sans équipe dans test natif |
| CA21 | PASS | Refus portrait personnalisé |
| CA22 | PASS | 512x512 contrôlé après décodage |
| CA23 | PASS | PNG RGBA décodé sans perte |
| CA24 | DÉROGATION VALIDÉE | Décision utilisateur du 14/12/2026 : fond natif opaque autorisé. PNG RGBA 512 et alpha non vide restent obligatoires ; transparence future par modification des assets. |
| CA25 | PARTIEL | Répétitions unitaires ; C2 attendue |
| CA26 | PARTIEL | PNG identiques en test ; C2 attendue |
| CA27 | PASS | Provenance disponible dans résultat |
| CA28 | PARTIEL | Défaut deux slots ; charge réelle à démontrer |
| CA29 | PARTIEL | Modes configurables ; C3 attendue |
| CA30 | PASS | Spawn natif sur deux OS |
| CA31 | PARTIEL | Cache privé et métriques ; réutilisation mesurée à consolider |
| CA32 | PARTIEL | Slots bornés ; charge réelle attendue |
| CA33 | PASS | Saturation testée |
| CA34 | PASS | Priorité interactive testée dans C4 |
| CA35 | PARTIEL | Relance processus superviseur testée ; panne enfant Python à démontrer |
| CA36 | PARTIEL | Instrumentation disponible ; C3 attendue |
| CA37 | PARTIEL | Expiration et tentatives testées ; couverture complète attendue |
| CA38 | PARTIEL | PNG vérifié côté Python ; réponse tronquée côté Node à éprouver |
| CA39 | ATTENTE | C3 interrompue ; aucune mesure complète |
| CA40 | PARTIEL | Tests natifs réussis ; campagnes complètes attendues |

GAP19 et GAP20 ouverts. Aucun verdict global ni homologation production.
Les objectifs restent 1000 + 1800 + 3000 compositions, 100 scénarios C4 et qualification native sur deux OS. Aucun changement de main ou Jira.

## Décision fonctionnelle du 14 décembre 2026 — R02
Le propriétaire du projet autorise explicitement le fond natif opaque et reporte le détourage à une éventuelle évolution des assets. Le critère de transparence effective est levé, sans supprimer les contrôles de format PNG RGBA 512 × 512, d'intégrité et d'alpha non vide. Le module de silhouette reste facultatif. Aucun asset ni moteur natif modifié. R02 est levé sur le plan fonctionnel ; la non-régression technique reste à vérifier par la CI.

## Complément R03/R04 — 14 décembre 2026
Les preuves antérieures ne sont pas assimilées à une validation du nouveau code.
- CA12 : tests d'injection de corruption et de rechargement après éviction publiés.
- CA24 : dérogation fonctionnelle actée, fonds natifs opaques autorisés.
- CA34 : test d'équité sous flux interactif publié.
- CA35 : test de perte du véritable processus de rendu et reprise avec identité des pixels publié.
- CA38 : tests de troncature et de corruption SHA-256 du transport publiés.
- CA39 : décision actualisée ci-dessous.
- CA40 : campagnes intégrales Windows/Linux obligatoires ; verdict distant du nouveau code requis.
Les nouveaux tests sont à qualifier, pas présumés réussis. Les autres critères partiels du tableau restent ouverts tant que leurs preuves ne sont pas consolidées. Le verdict automatique des exigences mesurables ne suffit pas à lui seul à homologuer les 40 critères.

## Décision propriétaire — 14 décembre 2026 (choix B)
Deux workers par défaut, un worker également qualifié. CA28/CA29 : quatre workers facultatifs, fonctionnement, intégrité, résilience et budgets mémoire toujours obligatoires. CA39 : seuils P95 humains/orcs 100 ms, elfes 200 ms, nains 300 ms bloquants à un et deux workers sur Windows et Linux. À quatre workers, mesure P95 obligatoire mais dépassement non bloquant. Aucun autre critère assoupli. C1–C4 intégrales et profilage conservés. Le verdict automatique ne clôture pas à lui seul les 40 critères. Qualification finale explicitement demandée par le propriétaire ; résultats attendus sur le commit de cette décision.
