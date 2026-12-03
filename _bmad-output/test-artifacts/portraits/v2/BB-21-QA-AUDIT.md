# BB-21 — Audit QA indépendant Murat

Date : 2026-12-03. Commit testé : 875b5c51c88adcb1bd3ddadc9414d7142763756d.
CI : https://github.com/JeanLamora75/BB/actions/runs/47136877898 ; job 144361268055.
Audit historique : https://github.com/JeanLamora75/BB/actions/runs/47136878087.
Journaux consultés : 138 exécutions V2 et 9 V1, toutes OK ; 12 PNG P06-v2 à zéro pixel différent ; git diff et upload artifact réussis. Les exécutions peuvent inclure des doublons de découverte unittest. Pas de nouvelle exécution indépendante : revue des journaux et du code par Murat dans le même environnement conversationnel.

## Décision
NO GO certification globale et bascule V2. PASS technique limité aux suites exécutées ; artistique PENDING_HUMAN ; compatibilité BLOCKED ; publication du code vérifiée, publication de production NOT_RUN. Aucun écart approuvé. SC13 et T03 non homologués.

## Anomalies
- QA-01 bloquante : cli.py n'accepte que standard-overlay et skin-overlay ; facial-hair, adaptive-eyebrows, equipment, anchored-overlay et palette-transform non intégrées.
- QA-02 bloquante : matrix.py vérifie des identifiants déclarés, pas leur correspondance aux PNG ; require_resources non raccordé à toutes les ressources.
- QA-03 majeure : rule_report({}) initialise toutes les règles NOT_RUN ; preuve par règle non renseignée.
- QA-04 bloquante : géométrie BB-4 et profils PNG réels incomplets.
- QA-05 majeure : migration historique non équivalente à catalogue de production compatible ; publication réelle et reprise non démontrées.
- QA-06 majeure : aucun test ne démontre à lui seul l'homologation artistique ; revue humaine requise.

## AC-01 à 25
PASS désigne uniquement le périmètre cité, pas une certification globale.
| AC | Statut | Preuve / limite |
|---|---|---|
| AC-01 | PASS | Résolution sur fixture, un candidat |
| AC-02 | PASS | SHA erroné rejeté sur fixture |
| AC-03 | PASS | Ressource absente rejetée |
| AC-04 | PASS | Incompatibilité rejetée sur fixture |
| AC-05 | PASS | Dimensions et mode invalides rejetés |
| AC-06 | BLOCKED | Contrôles locaux verts mais stratégies non raccordées |
| AC-07 | BLOCKED | Protections testées isolément |
| AC-08 | PASS | Sources suivies et références P06 inchangées sur périmètre testé |
| AC-09 | BLOCKED | Ancrages PNG réels incomplets |
| AC-10 | PASS | Graphe et cycles sur fixtures |
| AC-11 | BLOCKED | Pas de quatre portraits tatouage réels |
| AC-12 | BLOCKED | Axes déclaratifs non liés aux ressources réelles |
| AC-13 | PASS | Planches Pillow sur fixtures |
| AC-14 | BLOCKED | Matrices réelles non exécutées |
| AC-15 | BLOCKED | Palette hors CLI |
| AC-16 | BLOCKED | Casque hors CLI |
| AC-17 | PASS | 12 PNG P06-v2, zéro pixel modifié |
| AC-18 | PASS | Archive sur fixtures uniquement |
| AC-19 | NOT_RUN | Publication distante réelle de production non démontrée |
| AC-20 | NOT_RUN | Reprise réelle nouveau chat non démontrée |
| AC-21 | NOT_RUN | Flux nominal réel non mesuré |
| AC-22 | NOT_RUN | Flux nominal réel non mesuré |
| AC-23 | PASS | Garde-fous et statuts distincts sur périmètre testé |
| AC-24 | BLOCKED | Extension au résolveur testée, composition non démontrée |
| AC-25 | BLOCKED | Rapport CLI initialise les 46 règles sans lier les preuves |

## BB-GFX-01 à 46
Les PASS sont limités aux opérations auditées, sans généralisation à toutes les familles. Les preuves sont les journaux CI ci-dessus et les limites sont établies par revue du code au commit testé.
| Règle | Statut | Preuve / limite |
|---|---|---|
| BB-GFX-01 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-02 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-03 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-04 | BLOCKED | Contrôles RGBA locaux, pas toutes stratégies |
| BB-GFX-05 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-06 | BLOCKED | Géométrie native par gabarit incomplète |
| BB-GFX-07 | BLOCKED | Comparaisons disponibles, pas tous candidats |
| BB-GFX-08 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-09 | BLOCKED | Formats contrôlés, catalogue incomplet |
| BB-GFX-10 | PASS | CI et P06-v2 exécutés avec Python/Pillow |
| BB-GFX-11 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-12 | PENDING_HUMAN | Décision ou revue artistique du porteur requise |
| BB-GFX-13 | PASS | Preuves CI de composition Python, aucune image IA présentée dans cet audit |
| BB-GFX-14 | BLOCKED | Rejets testés, couverture réelle incomplète |
| BB-GFX-15 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-16 | PASS | P06-v2 et planches CI Python uniquement |
| BB-GFX-17 | PASS | Audit recovery et contrôle de SHA source; périmètre humain masculin |
| BB-GFX-18 | BLOCKED | Contrôle hors support sur fixtures et P06; peau importée non auditée exhaustivement |
| BB-GFX-19 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-20 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-21 | PENDING_HUMAN | Décision ou revue artistique du porteur requise |
| BB-GFX-22 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-23 | PENDING_HUMAN | Décision ou revue artistique du porteur requise |
| BB-GFX-24 | PENDING_HUMAN | Décision ou revue artistique du porteur requise |
| BB-GFX-25 | BLOCKED | require_resources non intégré partout |
| BB-GFX-26 | BLOCKED | Séparation réelle de tous les états non vérifiée |
| BB-GFX-27 | BLOCKED | Ancrages buccaux PNG incomplets |
| BB-GFX-28 | BLOCKED | Masques de toutes les bouches non validés |
| BB-GFX-29 | BLOCKED | P06 valide, autres états non couverts |
| BB-GFX-30 | BLOCKED | P06 valide, matrice réelle manquante |
| BB-GFX-31 | BLOCKED | 140 cas planifiés, non exécutés |
| BB-GFX-32 | BLOCKED | P06 valide, autres états non couverts |
| BB-GFX-33 | BLOCKED | Stratégies spécialisées hors CLI |
| BB-GFX-34 | PASS | Régression P06-v2 réelle et tests Python |
| BB-GFX-35 | PENDING_HUMAN | Décision ou revue artistique du porteur requise |
| BB-GFX-36 | BLOCKED | Profils par regard manquants |
| BB-GFX-37 | BLOCKED | Tests de transformation isolés, intégration absente |
| BB-GFX-38 | BLOCKED | Tests orthogonaux seulement, qualité des autres rotations non vérifiée |
| BB-GFX-39 | BLOCKED | Protection sur fixtures, raccords non revus |
| BB-GFX-40 | BLOCKED | 110 cas planifiés, non exécutés |
| BB-GFX-41 | PASS | Tests de sourcils Pillow, pas de certification artistique |
| BB-GFX-42 | NOT_RUN | Pas de preuve réelle suffisante dans le périmètre audité |
| BB-GFX-43 | BLOCKED | Archive réelle complète non démontrée |
| BB-GFX-44 | BLOCKED | Manifeste des ressources homologuées non démontré |
| BB-GFX-45 | BLOCKED | Publication distante des productions non démontrée |
| BB-GFX-46 | BLOCKED | Sauvegarde pérenne de production non vérifiée |

## Conditions de reprise
Amelia : intégrer les stratégies dans la CLI, relier les références aux ressources vérifiées, compléter BB-4, exécuter les matrices réelles et publier les preuves par règle, démontrer archive/publication/reprise. Murat : refaire revue ciblée et contrôles négatifs. Porteur : valider artistiquement les révisions exactes et décider la bascule. Aucun changement Jira ni code par Murat.
