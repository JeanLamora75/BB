# WM-UX04 — REL02-A-R2 : harmonisation chromatique

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur demande d'améliorer REL02-A, exclusivement REL02.1. R1 préservée. Référence : WM-UX04-REL01-cloture-et-REL02-A-candidat.md (36c031c60ca6a8523888d3cd3034ceb661bdaf56). R2 obtenue par correction chromatique Pillow/NumPy, sans nouvelle génération ni redessin. Source R1 SHA-256 9fd03b67f358e3565692c9adf7470a454964024697fbd51e56d584ca19aaa77d ; référence prairie TER01-A-R2 vérifiée SHA-256 7e71bb22a984f2e66ff87893a981a0ba27cd216ffb0e34275083ef3ddf159485. Ajustement HSV pondéré des verts, teinte médiane de référence 51/255 contre 42/255 dans l'herbe R1, saturation cible 145/255, compression modérée des contrastes, périphérie alpha adoucie sans extension du support, ombre de contact réduite de 14 à 10 %. Paramètres artistiques exploratoires choisis par Sally. PNG RGBA 1024×1024, extrema alpha 0/255, SHA-256 d1f9993b40c70d2603fb60a3225fe46a488c3d328847d15a9b26a16f933e79e0.

## Assemblages locaux

Extension cartographique exploratoire BB-GFX V2, recette dérivée de REL02-A, résolution V2 distante prévue après publication. Pillow 12.3.0/NumPy 2.3.5. Fond exact chain-final.png SHA-256 c4722e696d891ccb7e6e88d54ea65081c9fc8ee3a89112d4e2b051fad8af3ce2, masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755, chaîne REL01 calque 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33. Centre (870,1100), tailles 240 et 320 px inchangées. Recomposition indépendante des PNG identique pixel par pixel ; zéro pixel aquatique, hors support alpha, dans les 35 réserves de destination ou dans les zones du calque montagne alpha >100 modifié.

| Largeur | Pixels terrestres modifiés | SHA-256 calque | SHA-256 rendu |
|---|---:|---|---|
| 240 | 17424 | cd266b3105e74ef24112a2d1e01675b46497a61b4118b1659abdae5cef4a3a74 | fee6b156cd8c7701db4666bb432173139a379abdc97e671d5acf1c8b89e8c83e |
| 320 | 29211 | a6216925867dd85682603a1f491c4d8bb7f4bd0764ade637548cd52462f69543 | 32081b695de58ae383423ae5b453d13f5787aa1de19cf05ec76d21e9b0cbba81 |

Revue comparative à cadrage constant : herbe moins dorée, contour plus progressif, ombre plus discrète, relief encore lisible. R2 recommandée ; validation humaine attendue.

## Publication

Paquet BB-REL02-A-R2-arborescence.zip SHA-256 d9483140b6181f2ee18a3791e614444b94f809e383d84a11c813695658ed41b8, quatre fichiers :
- assets/world/hills/REL02-A-R2.png : d1f9993b40c70d2603fb60a3225fe46a488c3d328847d15a9b26a16f933e79e0
- scripts/world/v2/compose_rel02_a_r2.py : 73b85ca53dc5b1abcd5100061b43d4342eaaca5ee6aca336fc2a7412377061d6
- scripts/world/v2/manifests/rel02-a-r2.json : 1cd95ad89cabee8833ae5e6200ddabdc4bf2804cd8dfacce7cbbff5939a9530a
- scripts/world/v2/catalogues/rel02-a-r2.json : c19545c0ec19784e73a544cfdc954402480f7c91129f28a5965f1a464f375690

Archive BB-REL02-A-R2-revue.zip SHA-256 1a6422f77b441ed16a8ebbb3102457ef746fdc710ba4bd92cd8c5d813c53c0f7. Deux ZIP contrôlés. Script harmonisation.py dans l'archive de revue, R1 préservée. Recette locale : python -m scripts.world.v2.compose_rel02_a_r2 --archive BB-REL01-chain-finale-revue.zip --output rel02-a-r2-review. Recette distante prévue après publication : python -m scripts.world.v2.compose_rel02_a_r2 --commit SHA --output rel02-a-r2-review, avec recomposition et contrôle du calque de chaîne REL01. Aucun transfert binaire, aucune CI distante exécutée. Le fond WM-UX03 reste local. Pas de test des tracés de routes, du runtime ni des zooms. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Seul ce rapport est publié. Aucune modification main, Jira ou géométrie.
