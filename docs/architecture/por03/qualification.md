# POR03 — Qualification clôturée
Source testée : fc99ef7a6414d9ad2a4e30b8e50618371ed3fbf5.
CI 49341599851 terminée : 33 tests Python par OS, Node réussi, C1–C4 et profilage réussis sur les deux OS. R04 Linux conforme ; Windows non conforme exclusivement sur quatre seuils CA39, acceptés par le propriétaire.
PASS limité à la preuve indiquée ; PARTIEL signifie non clôturable ; ATTENTE signifie preuve manquante.
| Critère | Verdict | Preuve / réserve |
|---|---|---|
| CA01 | PASS | Compositeur autonome, tests natifs |
| CA02 | PASS | Adaptateurs Pillow V2, inspection code |
| CA03 | PASS | Intégration Node native |
| CA04 | PASS | Configurations POR02 dans tests natifs |
| CA05 | PASS | Rejet structure invalide |
| CA06 | PASS | Inspection du chemin de composition sans tirage ; C1 et C2 réussies |
| CA07 | PASS | Configuration inchangée, service sans écriture métier |
| CA08 | PASS | C1 : 1000 configurations, quatre espèces, sur chaque OS |
| CA09 | PASS | Contrat POR01 huit identités |
| CA10 | PASS | Validation catalogue exact POR01 réexécutée |
| CA11 | PASS | CI 49349845832 : alternance catalogue v1/v2/v1, seconde révision fixture à ressources identiques ; provenance et pixels conservés. Ne démontre pas la migration d'assets entre deux releases réelles. |
| CA12 | PASS | Tests corruption et rechargement après éviction réussis sur les deux OS |
| CA13 | PASS | CI 49349845832 : quatre espèces composées avec socket.socket, create_connection et getaddrinfo interdits ; inspection des lectures locales. Pas de test pare-feu système. |
| CA14 | PASS | Production candidate refusée |
| CA15 | PASS | CI 49349845832 : 16 configurations historiques R3, quatre par espèce, empreintes pixel identiques sur les deux OS ; complément aux 200 configurations C2 et tests de parité natifs. |
| CA16 | PASS | C1–C3 : assertions identifiants natifs et sélections réussies |
| CA17 | PASS | C1–C3 : assertions palettes et marques réussies |
| CA18 | PASS | CI 49349845832 : tous postes graphiques disponibles, casque activé/désactivé, quatre espèces ; différence RGBA nulle hors union des supports. |
| CA19 | PASS | Configuration et révision inchangées en test contexte |
| CA20 | PASS | Composition sans équipe dans test natif |
| CA21 | PASS | Refus portrait personnalisé |
| CA22 | PASS | 512x512 contrôlé après décodage |
| CA23 | PASS | PNG RGBA décodé sans perte |
| CA24 | DÉROGATION VALIDÉE | Décision utilisateur du 14/12/2026 : fond natif opaque autorisé. PNG RGBA 512 et alpha non vide restent obligatoires ; transparence future par modification des assets. |
| CA25 | PASS | C2 : neuf répétitions du corpus de 200 par OS |
| CA26 | PASS | C2 : égalité des empreintes PNG et pixels entre répétitions et workers sur chaque OS |
| CA27 | PASS | Provenance disponible dans résultat |
| CA28 | PASS | Deux workers par défaut ; C1 et C3 réussies |
| CA29 | PASS | C3 : 1, 2 et 4 workers, 1000 compositions par mode et OS ; choix B |
| CA30 | PASS | Spawn natif sur deux OS |
| CA31 | PASS | Tests cache, réutilisation et isolation ; L1 inférieur à 128 Mio sur les deux OS |
| CA32 | PASS | Slots et queue bornés ; C3 et saturation réussies |
| CA33 | PASS | Saturation testée |
| CA34 | PASS | Priorité interactive testée dans C4 |
| CA35 | PASS | Test Node perte du processus Python réel, reprise et empreinte pixels identique |
| CA36 | PASS | C3 : mesures finies, P50/P95/max, conditions froid/chaud/démarrage |
| CA37 | PASS | C4 échéance, reprise, fermeture et saturation ; tests Node complémentaires |
| CA38 | PASS | Tests Node PNG tronqué et corruption SHA-256 ; contrôle décodage Python |
| CA39 | DÉROGATION VALIDÉE | Décision propriétaire : accepte les quatre dépassements Windows mesurés dans CI 49341599851 |
| CA40 | PASS | C1–C4 et profilage réussis sur les deux OS ; CA24/CA39 dérogations propriétaire ; quatre réserves levées par CI 49349845832. Clôture du périmètre POR03, non homologation production. |

GAP19 et GAP20 traités dans le périmètre POR03 : adaptateurs Pillow et orchestrateur Node/worker qualifiés ; aucun verdict d'homologation production.
Les objectifs restent 1000 + 1800 + 3000 compositions, 100 scénarios C4 et qualification native sur deux OS. Aucun changement de main ou Jira.

## Décision fonctionnelle du 14 décembre 2026 — R02
Le propriétaire du projet autorise explicitement le fond natif opaque et reporte le détourage à une éventuelle évolution des assets. Le critère de transparence effective est levé, sans supprimer les contrôles de format PNG RGBA 512 × 512, d'intégrité et d'alpha non vide. Le module de silhouette reste facultatif. Aucun asset ni moteur natif modifié. R02 est levé sur le plan fonctionnel ; la non-régression technique est démontrée par CI 49341599851.

## Complément R03/R04 — 14 décembre 2026
Les preuves antérieures ne sont pas assimilées à une validation du nouveau code.
- CA12 : tests d'injection de corruption et de rechargement après éviction publiés.
- CA24 : dérogation fonctionnelle actée, fonds natifs opaques autorisés.
- CA34 : test d'équité sous flux interactif publié.
- CA35 : test de perte du véritable processus de rendu et reprise avec identité des pixels publié.
- CA38 : tests de troncature et de corruption SHA-256 du transport publiés.
- CA39 : décision actualisée ci-dessous.
- CA40 : campagnes intégrales Windows/Linux obligatoires ; verdict distant du nouveau code requis.
Les tests ont été qualifiés par CI 49341599851 puis CI 49349845832 ; le tableau ci-dessus constitue le verdict consolidé. Le verdict automatique des exigences mesurables ne suffit pas à lui seul à homologuer les 40 critères.

## Décision propriétaire — 14 décembre 2026 (choix B)
Deux workers par défaut, un worker également qualifié. CA28/CA29 : quatre workers facultatifs, fonctionnement, intégrité, résilience et budgets mémoire toujours obligatoires. CA39 : seuils P95 humains/orcs 100 ms, elfes 200 ms, nains 300 ms bloquants à un et deux workers sur Windows et Linux. À quatre workers, mesure P95 obligatoire mais dépassement non bloquant. Aucun autre critère assoupli. C1–C4 intégrales et profilage conservés. Le verdict automatique ne clôture pas à lui seul les 40 critères. Qualification finale explicitement demandée par le propriétaire ; résultats attendus sur le commit de cette décision.

## Décision propriétaire — acceptation des performances Windows (14/12/2026)
Dérogation CA39 limitée aux résultats mesurés du commit fc99ef7a6414d9ad2a4e30b8e50618371ed3fbf5. P95 Windows humains 112,55 / 123,47 ms (1/2 workers), nains 348,66 / 378,59 ms. Les résultats bruts et le verdict rouge historique ne sont pas modifiés. Seuils Linux et autres contraintes inchangés. Quatre workers facultatifs selon choix B. Pas de nouvelle campagne exhaustive pour ce seul changement documentaire.

Preuves : https://github.com/JeanLamora75/BB/actions/runs/49341599851 ; artefacts Windows 16787796051 et Linux 16789170246. 11600 compositions, 200 scénarios C4, 66 tests Python. Bilan avant tests complémentaires : 33 PASS, 2 dérogations, 5 PARTIEL (dont CA40 global). Voir verdict définitif ci-dessous. Aucune homologation production implicite.

## Clôture — 14 décembre 2026
CI ciblée https://github.com/JeanLamora75/BB/actions/runs/49349845832 ; source 7e1d2d8aa765eaf1b76f788c1af2dd92f4c98b18 ; quatre tests réussis par OS (Linux 17,953 s, Windows 19,001 s). Le moteur testé reste identique à fc99ef7 ; seuls les tests et la CI ont été ajoutés depuis. 38 PASS, 2 dérogations explicites (CA24 et CA39), zéro réserve bloquante dans le périmètre qualifié. POR03 CLÔTURÉ. La preuve CA11 utilise une révision synthétique, CA13 une interdiction des sockets Python, CA15 un échantillon historique fixe de 16 cas ; ne pas extrapoler à toutes les versions futures ou à une isolation système. Les catalogues candidats ne deviennent pas homologués en production. Avertissement non bloquant : paramètre mode Pillow déprécié, à traiter lors d'une future évolution du moteur natif. Aucun rejeu exhaustif.
