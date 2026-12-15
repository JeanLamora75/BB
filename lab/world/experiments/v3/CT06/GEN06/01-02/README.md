# GEN06.1–2 — Qualification et arbitrages validés
Sally, UX BMAD. BB valide GEN06-A01 à A14. Référence immuable GEN05-R5.3 (commit 3cd27c6aec8fda98459989444c8b3eb5eb081a00), 649 arêtes, 612 nœuds, 340 destinations dans une SCC, 115260 couples accessibles.
Archive GEN06-1-2-preuves.zip SHA256 c661ec45a0631e32747d782c090308f6acb7fd74e66709099f2e43f5d8a80783. CRC, 16 empreintes internes et 14 JPEG vérifiés lors de la consolidation. Archive source GEN05 SHA256 d2dba525ee7978d9a4c87432b5135e95652823e3ff685deb05c5b379ecb97ca9, 9 hashes conformes. Graphe SHA256 b7d716dca057c2581623eb14b084639275f1818f74f3cdffbf660eed0a2b8af1. Audit intersection-audit.json SHA256 ca6a722da1fc9342a78f94a6e044f6e55cfe071cbe3e912ae12541b1c7261a4e. Script audit.py SHA256 7aa7238fccd2a798d6d1a49151f239c1bf0aa21efe4fad2b362339c530e90a85. Archive binaire conservée localement, pas de publication binaire.
14 entrées, 15 points, 8 croisements intérieurs, 4 proches de nœuds, 1 T, 1 faux positif (deux extrémités communes X14). Voisinages 3x3 sur terre selon audit; pas de requalification globale.
| Arbitrage | Intersection | Décision validée |
|---|---|---|
| A01 | X01 | Jonction explicite |
| A02 | X02 | Réutiliser le nœud proche si admissible |
| A03 | X03 | Jonction en T sur le nœud existant |
| A04 | X04 | Raccordement au nœud proche |
| A05 | X05 | Étudier un tronc commun |
| A06 | X06 | Mutualiser avec les corrections X04/X05 |
| A07 | X07 | Qualifier une jonction RP/RP |
| A08 | X08 | Jonction explicite |
| A09 | X09 | Jonction explicite |
| A10 | X10 | Jonction explicite |
| A11 | X11 | Qualification conjointe avec X10 |
| A12 | X12 | Jonction interrégionale |
| A13 | X13 | Jonction explicite |
| A14 | X14 | Reclasser en redondance potentielle |
Ces décisions autorisent l'étude, pas une mutation automatique. Vérifier provenance, protections et exclusions; absence de preuve de séparation de niveaux. GEN06.3 diagnostic uniquement: corridors proches, doublons, alternatives et troncs communs, mesurer effets de suppression hypothétique sur distances et résilience; aucune modification des 649 arêtes/612 nœuds. GEN06.4 non autorisé dans cette étape. Aucun changement main/Jira/natif.