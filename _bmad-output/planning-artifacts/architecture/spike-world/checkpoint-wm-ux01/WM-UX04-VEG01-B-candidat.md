# WM-UX04 — VEG01-B : forêt de conifères clairsemée

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur demande exclusivement VEG01-B, plus clairsemée que VEG01-A-R2. Source isolée RGBA 1254×1254, SHA-256 edd1dcf2abed11c6205cfa67517d5ee546421d99655253509df0e6d05f6648ef. Normalisation alpha seuil 8, recadrage proportionnel, Lanczos max 984 px, centrage RGBA 1024×1024, extrema alpha 0/255, RGB transparent remis à zéro. Aucun paysage IA. TER02-A contrôlée SHA-256 486bc15207b48f3a3f18367e28280cadfd5366c52d9b6a8486c891d8ed344cd0, référence visuelle uniquement, pas de correction chromatique supplémentaire.

BB-GFX V2 cartographique exploratoire, référence 82d729e50f786442fa9c78d1a285a7895e06a728. Recette VEG01-A-R2 qualifiée vérifiée SHA-256 b514099e1604bece61856f21c13be96a3a1885c962e22654245223a85268dfc7, adaptée aux identifiants B. Pillow 12.3.0/NumPy 2.3.5. Fond B exact ff981fc6cdaee6da9a77a0eb28d3f953b505e6e80c0a82d3cf5c813dba680e83 ; masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; calques REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33 et REL02 df2168c7b5f347bcc00697cd2393aed1382b8c7aa3ca335464f9b5fe00aaf7b4. Empreintes contrôlées avant composition. Deux calques forêt/ombre, recomposition indépendante identique RGBA pixel par pixel pour chaque calque composite. Zéro support alpha sur eau, 35 réserves de destinations de 12 px et cœurs REL01/REL02 alpha >100, aucun changement hors support alpha. Les ombres faibles peuvent se superposer. Centre effectif commun (382,890), A-R2 recomposée à ce même centre pour comparatif uniquement. Groupe nord initial 180 px rejeté faute de placement sûr ; réduit à 140 px. Groupe effectif (565,354) 140 px, (305,770) 140 px, (382,890) 200 px. Positions et tailles illustratives.

| Essai | Pixels modifiés | SHA-256 calque composite | SHA-256 rendu |
|---|---:|---|---|
| 140 | 13946 | dd052cae9fbdfc6c85f5d9798050ba46183b7a6fd690de5f43c98dfc155f81f9 | d071d12ed310ba24e937346a7e0da8d9b88f7b5f9b507ab7795a38fa145239a9 |
| 200 | 26625 | db05c7ca7b16f7251c701a74877504771af0b3323f6d3015faa30143d2c482ed | 4c3f99fb08e16b4132e45ad60e484f3978104c72e50e4768f52f05bdf73919cc |
| groupe | 54978 | 25aff8b531e30f9e8be3547f27d4fd9cf7129a9b00f087d9ed1f3f7535a9dfc4 | 35866eadc6940e4bb504bd4ae61eb27563f8c90658befa0ebfe3c8889280a5da |

Clairières plus étendues et arbres individualisés, contraste de sol encore trop lumineux par rapport au sous-bois. R2 recommandée. A-R2 inchangée, pas de test de groupe mixte A/B ni de routes. 

Paquet BB-VEG01-B-arborescence.zip SHA-256 514727581e42c965f16a099d15d81eb44de8e0af8b6b90b3325bb3b23f40161b :
- assets/world/vegetation/VEG01-B.png : 390f23ed6031aed4e3347cdf2265875d64c685bb8304dae14bee7e5d94fccb0b
- scripts/world/v2/compose_veg01_b.py : 9137416a3bc9e94d7efa86523068f0c7dc7f23b9d58a86be9173a21593f22f3b
- scripts/world/v2/manifests/veg01-b.json : 0552ec7ff3b087dddcb7a7d24d2378552511e4f65f181da52e583dc778f276e6
- scripts/world/v2/catalogues/veg01-b.json : 4e6656514da75f5c1ff402adae310429301d6def9dc891e6d6970cb92e8e228c

Archive BB-VEG01-B-revue.zip SHA-256 08ee2ea92d7ea1dfa51f41c047752da4e09f956bf8cbfd003bb83eac0a6b2832 ; deux ZIP intègres. Recette locale exécutée, mode distant prévu : python -m scripts.world.v2.compose_veg01_b --commit SHA --output veg01-b-review. Résolution distante V2 non exécutée, aucun transfert binaire, seul ce rapport publié. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Fond WM-UX03 toujours qualifié localement. Pas de test runtime, zoom ou performances. Aucune modification main, Jira ou géométrie, aucun passage à VEG01-C ou VEG02.
