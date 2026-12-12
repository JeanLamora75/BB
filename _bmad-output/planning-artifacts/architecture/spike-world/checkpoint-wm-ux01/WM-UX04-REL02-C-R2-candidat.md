# WM-UX04 — REL02-C-R2 : collines basses et ondulantes

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur demande REL02-C puis une seconde passe améliorant le rendu et l'intégration. A-R2 et B-R2 restent qualifiées et inchangées. Les vues cartographiques générées par IA lors de la première présentation ne constituent pas des assemblages. La présente revue utilise exclusivement les illustrations isolées dans de véritables compositions Pillow. Source R1 RGBA SHA-256 feafdce3ddb9bf8d5f0ecea03d099c7b49a5aca76ff2d608d58102a90cacd78f ; source R2 RGBA SHA-256 f11a9583f88e1c92c76deea6bac0ca8b7c8e8dfd28d4ec2721623ae4a14c3113. Normalisation alpha, seuil 8, recadrage proportionnel Lanczos 984 px, centrage sur 1024×1024 RGBA, extrema alpha 0/255. R2 harmonisée en HSV avec la prairie TER01-A-R2 vérifiée (SHA-256 7e71bb22a984f2e66ff87893a981a0ba27cd216ffb0e34275083ef3ddf159485 ; médiane herbe HSV 51,145,136), adoucissement périphérique renforcé en bas de pente. R1 préservée. R2 moins dorée, vallons plus subtils et contours mieux intégrés ; relief moins contrasté volontairement pour les transitions vers les plaines.

## Revue locale effective

BB-GFX V2 cartographique exploratoire : recette dérivée de REL02-B-R2 qualifiée (SHA-256 2675e092e2f44c24b26d440def5079835e4b6271022e1ea6d9358bfd0513becf), résolution distante prévue après publication. Sources A et B contrôlées contre leurs empreintes qualifiées. Fond chain-final.png exact (SHA-256 c4722e696d891ccb7e6e88d54ea65081c9fc8ee3a89112d4e2b051fad8af3ce2), masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; chaîne REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33. Pillow 12.3.0/NumPy 2.3.5. Huit essais A-R2, B-R2, C-R1, C-R2 à 240 et 320 px, centre commun (867,1124) identique à B. A recomposée au centre B pour comparaison uniquement ; preuves qualifiées A conservées. Recomposition indépendante pixel par pixel conforme, zéro pixel aquatique, hors support alpha, dans les 35 réserves de destinations de 12 px ou dans les zones du calque montagne alpha >100 modifié. Contrôles sur le support alpha également conformes. Les ombres faibles de REL01 ne sont pas totalement exclues.

| Taille | Pixels terrestres modifiés C-R2 | SHA-256 calque | SHA-256 rendu |
|---|---:|---|---|
| 240 | 16651 | 818ee6c553e33c66c693ea11d4e65399bd1d7381c3dee131cf538622e507e851 | 59e1f55396a5914a938e259ff937d0b5e46a3bc9d5181fd59e220d240b7c65df |
| 320 | 28066 | 613e628c8dfa8beda452bf35407ccbaaff27d6484bea5046aa36f2a918c58bd7 | 5514160db998a938bbff3fce4e117db8aa8f2803d23fe13bd5f725d2462607f6 |

R2 recommandée pour les reliefs bas ; largeur 320 px pour un groupe vallonné et 240 px pour un passage plus discret. Choix artistiques expérimentaux, non données altimétriques. Validation humaine attendue.

## Publication

Paquet BB-REL02-C-R2-arborescence.zip SHA-256 80f6d3da83e16c4b523773e447de7c9aebba9d1ccb044a3b53a68cd602cc9eeb :
- assets/world/hills/REL02-C-R2.png : 0447ccd2ed565e899aac47a9981a13869e4b243a885250ee90fcf2adea59ebd2
- scripts/world/v2/compose_rel02_c_r2.py : 304deb25fba87fb2f056efcfdabd7452ec78df09319d5d5cb3dfc48c19066281
- scripts/world/v2/manifests/rel02-c-r2.json : e3e2747fde8ccf1138d3f8294cf9a94a26676f4109b7c4cddbf6de893b71efdf
- scripts/world/v2/catalogues/rel02-c-r2.json : 746d5c1e25e4300afcbf110439a0df3091d85ef56af6c66f093e0ae549e436dd

Archive BB-REL02-C-R2-revue.zip SHA-256 69267b20080ed1648062a7ae6f9a628995b194d9649200c31b5fa50153b7eaf4, sources, huit assemblages, calques, script de préparation et preuves. Deux ZIP intègres. Recette locale : python -m scripts.world.v2.compose_rel02_c_r2 --archive BB-REL01-chain-finale-revue.zip --output rel02-c-r2-review ; qualification distante prévue : python -m scripts.world.v2.compose_rel02_c_r2 --commit SHA --output rel02-c-r2-review. Aucun transfert binaire ni CI C exécutée. Seul ce rapport publié. Fond WM-UX03 encore qualifié localement. Pas de test des groupes de collines, routes, runtime, zooms ou performances. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Aucune modification main, Jira ou géométrie. Aucun passage à REL02.3 sans validation.
