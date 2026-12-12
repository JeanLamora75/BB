# WM-UX04 — VEG01-C-R2 : petits bosquets harmonisés

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur demande une deuxième passe exclusivement VEG01-C, arbres mieux proportionnés, lisières plus naturelles, harmonie TER02-A, A-R2 et B-R2. R1 préservée localement. Référence BB-GFX V2 consultée au commit a1b36e90e20a186f1a19fce21ced7ff62870c317. Nouvelle illustration isolée RGBA 1254×1254 SHA-256 0b34988f5fbe5eb4b511be1a746f227551cbf351687c4942ac31913b52bf86ac. Normalisation Pillow : seuil alpha 8, recadrage proportionnel Lanczos max 984 px, centrage RGBA 1024×1024, extrema alpha 0/255, RGB transparent remis à zéro. Trois groupes disjoints. Aucun paysage de substitution généré.

Harmonisation heuristique HSV avec références locales vérifiées : TER02-A 486bc15207b48f3a3f18367e28280cadfd5366c52d9b6a8486c891d8ed344cd0, A-R2 f332bc1ecba05f7c771d8c86b883745794447dc802e454a1dc2dc131b280b360, B-R2 d7888c8eca2967ff9e6da79e8d4a6694df7c816f7067efad5c98c7bb6ae1203c, C-R1 6e96e6d3383386fc0150c15e344b60f363c0720071001ee03fa16a8150c053d7. Médianes HSV sur pixels alpha >230 et teinte/saturation sélectionnées, échelle 0–255 : A (46,122,57), B (40,135,70), TER02-A (30,188,64), C-R1 (44,175,71), R2 avant (43,167,82), R2 après (44,132,68). Réduction sélective de saturation/luminosité des feuillages et rapprochement de la teinte chaude du sol vers TER02-A ; masques colorimétriques approximatifs, non segmentation sémantique. Périphérie chaude adoucie via érosion et flou alpha sans extension de support. Paramètres artistiques exploratoires.

## Assemblages effectifs
Extension cartographique exploratoire BB-GFX V2, recette C-R1 adaptée aux identifiants R2, dérivée de B-R2 qualifiée. Pillow 12.3.0/NumPy 2.3.5. Fond B exact ff981fc6cdaee6da9a77a0eb28d3f953b505e6e80c0a82d3cf5c813dba680e83 ; masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; calques REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33 et REL02 df2168c7b5f347bcc00697cd2393aed1382b8c7aa3ca335464f9b5fe00aaf7b4. Empreintes contrôlées avant composition. Deux calques forêt/ombre, recomposition indépendante identique RGBA pixel par pixel pour les trois calques composites. Zéro support alpha sur eau, 35 réserves de destinations de 12 px et cœurs REL01/REL02 alpha >100, aucun changement hors support alpha. Les ombres faibles peuvent se superposer. Huit comparaisons A-R2, B-R2, C-R1, C-R2 au même centre (350,870) et tailles 90/120 px, détails agrandis 1,5× ; preuves qualifiées A/B inchangées. Échelles réduites par Sally pour mieux proportionner les arbres. Groupe R2 : (621,230) 100 px, (554,388) 90 px, (305,770) 90 px, (350,870) 120 px, (788,1414) 80 px. Positions ajustées sous contraintes, illustratives.

| Essai | Pixels modifiés | SHA-256 calque composite | SHA-256 rendu |
|---|---:|---|---|
| 90 | 5741 | 82d5cf9e713373e24ab7613efc9afcfce297827693600c004d1217f282b7bead | 2b9e598c04a1e2e34f0cb367b246e076b8f8b99e6b7df12d1162c91cc77684c2 |
| 120 | 9266 | 18d2cf95969023f158d05ca52712dc7299f1d0ade3e3cd37448aaaa19be87757 | 2226ab1ad29a25bb952b30f9101951bb7c3ec88a2cdbd322589667a2dd11ea20 |
| groupe | 34474 | fff30bc8e866214698430c553cdf8931ce0cc97afaae910db2671dfc2a18fd4c | da482eb9af3087746796ac7f5da3c416b7f326f7be9d2eecaeb1d19d7ed67536 |

R2 recommandée pour la transition forêt/prairie. Les bosquets sont moins dominants mais très discrets à l'échelle globale. Aucun test de groupe mixte A/B/C, routes, runtime, autres zooms et performances.

## Publication
Paquet BB-VEG01-C-R2-arborescence.zip SHA-256 3d0885ea52095a377c50a1b7d791941dfbe1e3830578a9d7eaef0b428dd46a2d :
- assets/world/vegetation/VEG01-C-R2.png : f4600d530681f4d91114e101745f08af57b319940c1279594510dfa885c31a0c
- scripts/world/v2/compose_veg01_c_r2.py : 48ef82710e1954e935ce755c449a0d88811a305744d98fc5baacbd5b80de0849
- scripts/world/v2/manifests/veg01-c-r2.json : 6f3a8065ccd6354bf3ffe8652af712d05fdd875e676039dc3eb4f4de6480540c
- scripts/world/v2/catalogues/veg01-c-r2.json : 076a6fccfd604a13cb757dee063ab1b407308f2b23810c6fd8228be78b714369

Archive BB-VEG01-C-R2-revue.zip SHA-256 88144c5c4ae8511d64bc3de2b8aa9d174856ee1c54470be83e3941f6d82ecba2 ; ZIP intègres. Script de préparation et comparatifs inclus. Recette locale exécutée, mode distant prévu : python -m scripts.world.v2.compose_veg01_c_r2 --commit SHA --output veg01-c-r2-review. Résolution distante V2 non exécutée, aucun transfert binaire, seul ce rapport publié. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Fond WM-UX03 toujours qualifié localement. Aucune modification main, Jira ou géométrie, aucun passage à VEG02.
