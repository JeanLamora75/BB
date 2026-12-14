# POR04 — Qualification définitive
Date : 2026-12-14. Verdict : CLÔTURÉ dans le périmètre technique et fonctionnel POR04 qualifié. 60/60 décisions, 50/50 critères (CA50 inclus), 6/6 GAP. Référentiel original : referentiel-fonctionnel.md (blob a9313c239c2a2929dd2af21ca87315d6768e2c8e).
Base POR03 : 72dad122578e58fe79f07b2128a33d131f312c30. Commit code final testé : bef24db480acae79d63cece9527ac0cb88b376c3.
CI finale : https://github.com/JeanLamora75/BB/actions/runs/49383162089 — Linux 151986998217 et Windows 151986998666, succès.
## Campagnes et preuves
| Campagne | Preuves cumulatives |
|---|---|
| C1 | 48 vecteurs Node/Python, mutations des références et versions, projection native, D13 exactitude des calques visibles |
| C2 | 16 configurations natives, quatre espèces, 16 profils chacune, contrôle alpha et pixels sans perte, métriques Q85/Q75 |
| C3 | 100 demandes threads, cinq maîtres et dix variantes, quatre processus sur clé commune, arrêt du détenteur du verrou |
| C4 | 24 injections corruption/absence L2/L3, échec de publication atomique, temporaires abandonnés, liens physiques et symboliques, jonction Windows, protection fichiers personnalisés |
| C5 | Cas paramétrés de pression et protection active, seuils haut/bas, pondération taille/ancienneté, isolation L2/L3 ; les 20 cas historiques ne représentent pas 20 comportements distincts, conformément à l'ajustement de couverture autorisé par John |
| C6 | 16 reconstructions après suppression intégrale et nouveau compositeur, comparaison SHA-256 dans chaque OS |
## Mesures CI finale
| Mesure | Linux | Windows |
|---|---:|---:|
| Empreintes (s) | 0.053 | 0.082 |
| Cache (s) | 3.951 | 5.891 |
| Suite native (s) | 47.874 | 75.946 |
| Tests réussis | 16 | 16 |
| Régénérations après suppression intégrale | 16 | 16 |
| Écritures après suppression intégrale | 32 | 32 |
| Erreurs après suppression intégrale | 0 | 0 |
Durées des suites, non durée totale CI. Les compteurs de reconstruction concernent le nouveau cache.
## Verdict par écart
| GAP | Preuve | Verdict POR04 |
|---|---|---|
| GAP18 | C1, D01–D20, D13 test_d13_exact_equipment_effect | PASS |
| GAP21 | C2/C4/C6, maîtres L2, intégrité, régénération | PASS |
| GAP22 | C2, variantes L3 et profils | PASS |
| GAP23 | C3, processus/threads, multiclés, verrou abandonné | PASS |
| GAP24 | C3/C4, atomicité et chemins, répertoire dédié | PASS |
| GAP27 | C5, seuils et budgets des entrées L2/L3, protection active ; L1 POR03 réutilisé | PASS |
## Limites de qualification et exploitation
Les clés D13 utilisent SHA-256 des pixels exacts des calques visibles, avec mémo de 256 entrées lié au manifeste. Équivalence conservatrice au niveau calque, pas une déduplication globale des portraits finaux. Aucune mutualisation perceptuelle. Les ressources et versions historiques ne sont pas substituées.
Budget disque initial de 10 Go pour les entrées régénérables, répartition L2/L3 50/50 retenue pour cette implémentation ; seuils 90/75 %. Métadonnées/verrous exclus du budget des entrées ; nettoyage différé si fichiers actifs. L1 réutilise la qualification POR03. Le cache suppose un répertoire runtime dédié, sous contrôle du service ; aucune garantie contre un acteur local hostile modifiant les chemins simultanément. Métriques locales au processus. La restauration est prouvée par OS, pas une identité binaire entre OS.
La dérogation POR03 CA24 (fond opaque natif autorisé) et CA39 (performance Windows du build qualifié) restent strictement limitées à leur périmètre. Aucun élargissement à la production, à l'API HTTP, Data Studio, aux catalogues féminins ou à l'homologation artistique WebP. Les objectifs de latence API relèvent des lots ultérieurs.
## Traçabilité
- matrice-decisions.md : 60/60 PASS.
- matrice-acceptation.md : 50/50 PASS.
- referentiel-fonctionnel.md : formulations originales inchangées.
- transmission-por05.md : qualification fonctionnelle John autorisée par la clôture du lot, pas d'implémentation POR05.
Historique des réserves et des corrections conservé dans Git. CI 49362742754 (utime Windows), 49363494982 (CRLF), 49378231423 (initialisation concurrente du verrou Windows) corrigées et requalifiées. D09/D16/D18 confirmées CI 49381436160 ; D13 confirmée CI finale. Aucun nouveau test lancé pour la clôture documentaire. Main, Jira, assets et algorithmes natifs non modifiés par cette clôture.
