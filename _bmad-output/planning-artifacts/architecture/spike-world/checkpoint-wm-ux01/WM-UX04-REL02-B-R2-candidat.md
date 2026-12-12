# WM-UX04 — REL02.2 : REL02-B-R2, collines allongées et asymétriques

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur demande REL02-B puis une deuxième passe artistique. REL02-A-R2 reste qualifiée aux tailles 240 et 320 px (808b343d81503ba44c6bf35ca725a8f1f12c77e2). Les vues cartographiques IA de la première présentation ne sont pas des preuves d'assemblage. Seules les illustrations isolées sont utilisées dans les compositions suivantes. R1 source RGBA 1254×1254 SHA-256 0b610b034ce5accbfabf89172d0156ee0e845dd4483b76c65ac41aaab9825474 ; R2 nouvelle illustration isolée RGBA 1254×1254 SHA-256 f5dfcb926a5f3fe74d00c9b694e5014a1a58bbf993ef4cc299c8f0c3c954abf3. Normalisation Pillow : suppression alpha <=8, recadrage proportionnel Lanczos max 984 px, centrage RGBA 1024×1024, extrema alpha 0/255. R2 harmonisée en HSV avec la palette de TER01-A-R2 vérifiée (SHA-256 7e71bb22a984f2e66ff87893a981a0ba27cd216ffb0e34275083ef3ddf159485) et adoucissement de la périphérie des basses pentes. R1 préservée dans l'archive de revue. Les crêtes plus marquées, vallons et roches de R2 sont des choix artistiques, pas des données altimétriques.

## Assemblages effectifs

Extension cartographique exploratoire BB-GFX V2 : recette REL02-A-R2 qualifiée (SHA-256 73b85ca53dc5b1abcd5100061b43d4342eaaca5ee6aca336fc2a7412377061d6), adaptée aux identifiants de B, même contrôle de géométrie, sources et protection. Résolution distante prévue après publication. Revue locale Pillow 12.3.0/NumPy 2.3.5 sur chain-final.png exact (SHA-256 c4722e696d891ccb7e6e88d54ea65081c9fc8ee3a89112d4e2b051fad8af3ce2), masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755, chaîne REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33. Six essais A-R2, B-R1, B-R2 à 240 et 320 px. Centre commun (867,1124) choisi par recherche sous contraintes : l'ancien centre (870,1100) recouvrait des reliefs protégés pour B. Déplacement de comparaison uniquement, aucune coordonnée géographique changée. A-R2 est recomposée à ce même centre pour le comparatif, sans remplacer ses preuves qualifiées antérieures. Zéro pixel aquatique, hors support alpha, dans les 35 réserves de destination ou dans les zones du calque montagne alpha >100 modifié. Contrôles sur support alpha également conformes. Les ombres de contact faibles de REL01 ne sont pas totalement exclues.

| Taille | Pixels terrestres modifiés B-R2 | SHA-256 calque | SHA-256 rendu |
|---|---:|---|---|
| 240 | 18218 | 75b5b9964abeed3b8e16e89d026ebf0cf1e3d63092bfbbd7fdc1aed5d001ea9e | 1845e96418be64d58a5ebdf68074bf47096bfec8ec3057049f11256312781e4f |
| 320 | 30483 | 39eae5b014444d42b0ebb0c653d3ec8a7832963867d08f70d4d1c0487144a330 | 378f15cfccc9832b16d8330b1671f8715f7a6b22338d231e59d6687ab19706f3 |

Revue à cadrage constant : R2 plus contrastée et irrégulière, complémentaire de la colline majeure A. Quelques crêtes très lumineuses et différences de matière demeurent visibles ; préférence exploratoire 320 px pour dorsale vallonnée, 240 px pour relief secondaire. Validation humaine attendue.

## Publication

Paquet BB-REL02-B-R2-arborescence.zip SHA-256 3bdd4e029fd57979fe950d1ece73861d4e66ecdfba9f95a7626c71d629326501 :
- assets/world/hills/REL02-B-R2.png : 71f21f785683bb913edb57bd4eb6db2ef8323ffe1b70d9e48b0b7cfff347e5bb
- scripts/world/v2/compose_rel02_b_r2.py : 2675e092e2f44c24b26d440def5079835e4b6271022e1ea6d9358bfd0513becf
- scripts/world/v2/manifests/rel02-b-r2.json : 9754dc26789e7b65e34debde647a6223b9e30c27a18199f2f6148c13f6b0671f
- scripts/world/v2/catalogues/rel02-b-r2.json : 0a12d5f763aa8d4344c6507272682d1921e944e5d2ab3b79057d7a4867328f45

Archive BB-REL02-B-R2-revue.zip SHA-256 c3f13119ce87a68e7aa48ea80eac4ffa51ea0023297a82cc8356dbb24478e404, sources, variantes, six compositions, script de préparation, calques et preuves JSON. Deux ZIP intègres. Recette locale : python -m scripts.world.v2.compose_rel02_b_r2 --archive BB-REL01-chain-finale-revue.zip --output rel02-b-r2-review ; qualification distante prévue : python -m scripts.world.v2.compose_rel02_b_r2 --commit SHA --output rel02-b-r2-review. Aucune publication binaire ni CI B exécutée. Seul ce rapport est publié. Pas de test des groupes de collines, des routes, du runtime, des zooms ou des performances ; fond WM-UX03 encore qualifié localement. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Aucune modification main, Jira ou géométrie. Aucun passage à REL02.3 sans validation.
