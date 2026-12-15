# GEN06.5 — récupération de la clôture originale (15 décembre 2026)

Source : archive utilisateur GEN06-5-cloture-definitive(1).zip, 16654165 octets, SHA256 141c57b7dd7eba450e2dac0d365459054cd7a21c2eea7b477ade1d78cccfa407. Contrôle effectué sur les octets locaux : CRC ZIP conforme, 43/43 SHA256 du manifeste conformes. Aucun rejeu de simulation. Le ZIP lui-même et ses grands JSON ne sont pas encore publiés sur GitHub : ce document est un index de récupération vérifié, pas une sauvegarde binaire.

## Références exactes dans le ZIP
| Fichier | SHA256 |
|---|---|
| GEN06-5-F/P2-reference.json | 8c218d95ecc9505cc90d669e3215ccc94f91263ea6734063f7c08fb0227688fc |
| GEN06-5-F/T2-overlay.json | 15667892c96f8c09ec752c989f657f2532f38c8ce4aeeae156f6bfa1bdda99ec |
| GEN06-5-F/T2-vue-active.json | 13965bb67636769e9fe5ada4323920f6b2492193efd1f77b2178f45156af502a |
| GEN06-5-cloture/arbitrages.json | 1de6262a6b340892cb63715a95a570d2e2cbe54912c352cd0f6a65945b951940 |
| GEN06-5-cloture/criteres.json | 3222adf90f199dcbd141aab3f7e71e8c28b1be6061c4fcc3529c544653cafcda |
| GEN06-5-cloture/reserves.json | 069d3ed544dc03b906ae33dcf172643b120a939e8e297d7263f9989ad9e6f1a5 |
| GEN06-5-cloture/cloture.json | 4f33ce32b5ac4e6fd1b2d893389f25016fecf7f46ca61df4de23e39e9ea2006e |
| GEN06-5-cloture/TRANSMISSION.md | 328a30a681aa04b77aabd9866ef4bbc6dc3a233156122b13e93ba22554657f99 |

P2 : 622 nœuds, 672 arêtes; T2 : 617 nœuds, 667 arêtes; 674 identités historiques (distinctes des arêtes actives), 340 destinations. T2 overlay désactive GEN02-E00091, GEN02-E00099, GEN02-E00104, GEN02-E00110, GEN02-E00111 et rend inactifs G210626, G213520, G307605, G462379, G465483. C30 externe. Rollback : empty disabled_edge_ids; original P2 bytes unchanged. Statut experimental_not_for_runtime.

## Registre
187 = 104 GEN06.4 (76 formulations disponibles, 28 originales indisponibles) + 83 GEN06.5 (73 synthèses non verbatim, 10 formulations F ajoutées). Le cumul officiel 216 inclut les 29 GEN07. Ne pas transformer synthèses en verbatim, ne pas inventer les 28 textes. Le fichier intégral est dans le ZIP, non publié ici.

## 12 critères (champs critere_synthese / statut / preuve, reproduits du JSON)
| ID | Critère | Statut | Preuve |
|---|---|---|---|
| CA01 | 98 corridors rapprochés | acquis structurel | A |
| CA02 | 5 corridors prioritaires qualifiés | acquis expérimental | B |
| CA03 | 7 suppressions motivées | acquis expérimental | C |
| CA04 | Arbitrage X14 | acquis expérimental | D |
| CA05 | 434 infrastructures critiques préservées fonctionnellement | préservation propre à T2, pas de certification générale | A/E |
| CA06 | 208 infrastructures sensibles aux détours | aucun impact propre à T2, preuve structurelle | A/E |
| CA07 | 340 destinations et 115260 couples | acquis expérimental | E |
| CA08 | C30 respecté dans simulations | acquis expérimental, RES06 | E |
| CA09 | Effets combinés | acquis pour T2 | E |
| CA10 | Distinction redondance physique/logique | acquis expérimental | B/D |
| CA11 | Écarts explicitement arbitrés | acquis E01–E10 | E |
| CA12 | Dossier reproductible | acquis expérimentalement, validation F07/F10 et archive vérifiée | F |

## Réserves originales (toutes ouvertes)
| ID | Réserve | Traitement |
|---|---|---|
| RES01 | PNG originaux non vérifiés, G07 et G13 ; métriques UHD natives non certifiées | Qualification cartographique définitive |
| RES02 | Archive GEN05-R5.3 originale absente ; reconstruction non équivalente aux octets originaux | Vérification de la référence historique |
| RES03 | Non-régression exhaustive des 649 pannes non démontrée | Qualification complète de résilience |
| RES04 | Criticité physique héritée X03 : 57 792 couples perdus | Optimisation future |
| RES05 | Confirmation des carrefours au même niveau et autorisations conditionnelles | Qualification fonctionnelle définitive |
| RES06 | Implémentation C30 et comportement runtime TM non qualifiés ; X14 exclu | Qualification technique ultérieure |

RES01 est le libellé historique : la récupération ultérieure des PNG est documentée séparément dans GEN07-A, sans lever cette réserve.

## Résultats de clôture historiques (non recalculés)
Normal : 115260 couples égaux, zéro perte/gain/détour additionnel. Longueur désactivée 3.2018436895727103 BB.
| Scénario | Couples perdus P2 | Couples dégradés P2 | Couples égaux T2/P2 en panne | Pertes additionnelles T2 | Dégradations additionnelles T2 |
|---|---:|---:|---:|---:|---:|
| P2-C01 | 0 | 15556 | 115260 | 0 | 0 |
| P2-C02 | 0 | 10720 | 115260 | 0 | 0 |
| P2-C03 | 57792 | 0 | 57468 | 0 | 0 |
| X14_RS | 0 | 2688 | 115260 | 0 | 0 |
| X14_both | 2688 | 0 | 112572 | 0 | 0 |
Limites : poids positifs fixes, 8 restrictions C30, autres mouvements conditionnels; cinq scénarios ciblés, pas de preuve exhaustive runtime. Pas de suppression physique. Préserver H0, X0, GEN02-E00022, X07 et criticité X03. Les WebP inclus ne remplacent pas les PNG originaux.
