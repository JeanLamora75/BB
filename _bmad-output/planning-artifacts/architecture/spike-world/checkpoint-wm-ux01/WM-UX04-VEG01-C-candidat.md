# WM-UX04 — VEG01-C : petits bosquets de conifères

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur demande exclusivement VEG01-C, petits bosquets irréguliers pour les transitions entre grandes forêts et prairies. Illustration isolée générée RGBA 1254×1254, source SHA-256 cdb56615146be7c5b64b4d18d4ab11f968dcc5a0781e697081dee16c1b3d9d9a. Normalisation Pillow : seuil alpha 8, recadrage proportionnel Lanczos max 984 px, centrage RGBA 1024×1024, extrema alpha 0/255, RGB transparent remis à zéro. Aucun paysage de substitution généré. TER02-A vérifiée SHA-256 486bc15207b48f3a3f18367e28280cadfd5366c52d9b6a8486c891d8ed344cd0, référence visuelle uniquement.

BB-GFX V2 cartographique exploratoire, référence 7ba1ae9216691ab18c735cb6973aa52adf2d3163. BB-GFX-V2-REFERENCE.md consultée. Recette VEG01-B-R2 qualifiée vérifiée SHA-256 8edbeec2947593e61d5211a8315e76bb8603b7e992459ad9339ff616af4e3a15, adaptée aux identifiants C. Pillow 12.3.0/NumPy 2.3.5. Fond B exact ff981fc6cdaee6da9a77a0eb28d3f953b505e6e80c0a82d3cf5c813dba680e83 ; masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; calques REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33 et REL02 df2168c7b5f347bcc00697cd2393aed1382b8c7aa3ca335464f9b5fe00aaf7b4. Empreintes contrôlées avant composition. Deux calques forêt/ombre, recomposition indépendante identique RGBA pixel par pixel pour chaque calque composite. Zéro support alpha sur eau, 35 réserves de destinations de 12 px et cœurs REL01/REL02 alpha >100, aucun changement hors support alpha. Les ombres faibles peuvent se superposer. Centre effectif commun (350,870) pour C, A-R2 et B-R2 aux nouvelles tailles expérimentales 100 et 140 px ; les qualifications précédentes restent inchangées. Comparatif même centre et cadrage, détails agrandis 1,5×. Groupe C effectif (577,338) 120 px, (558,384) 100 px, (305,770) 100 px, (350,870) 140 px, (792,1430) 90 px. Positions et tailles illustratives, ajustement de centres sous contraintes.

| Essai | Pixels modifiés | SHA-256 calque composite | SHA-256 rendu |
|---|---:|---|---|
| 100 | 6931 | 421cb1fedd6afdde783720163f7b938119d493934143726b8d5e76fdce165748 | 70d151290e14bd92aa1bfddb4d9f49bbd034fc9b8a975283297cf5b8d05e9da1 |
| 140 | 12364 | 06a709305dcc3ecf3ae7f3db562c1d6711b073befcb417206f4a6ae9a8fc4b0b | d99ded0c5a0891d75cc808797c37f44c47e48245969f024d25fa2d0e0fab19ba |
| groupe | 40206 | 2f2ccca5f547d1e8f41863789ec3b1ba5d05d4f81097ed07e8dc027b8e2d5464 | d59baae7a5849dbd828e1c7e0fab0231ed71bd15e2f8900de4c255ac6e54d1bd |

C apporte des groupes disjoints et une transition vers les prairies. Les grands arbres sont proportionnellement plus imposants qu'en A/B aux mêmes largeurs ; nuances dorées encore visibles. R2 ou réduction supplémentaire des tailles recommandée. Aucun test de groupe mixte A/B/C, routes, runtime, autres zooms et performances. 

Paquet BB-VEG01-C-arborescence.zip SHA-256 23bb13b48155cbb9822fce90dd277a30bca85cda773f0bc1fdca2e9326b59b91 :
- assets/world/vegetation/VEG01-C.png : 6e96e6d3383386fc0150c15e344b60f363c0720071001ee03fa16a8150c053d7
- scripts/world/v2/compose_veg01_c.py : 157610dac5827c1e7dd41485967f0aee3630798c80ed47e2f627530009c1cc8c
- scripts/world/v2/manifests/veg01-c.json : a9c5676b9f56328cb16baa21eaf994943343bb9114f6a69c8069348c849a0f80
- scripts/world/v2/catalogues/veg01-c.json : 68791b21cf59ce15c7d8401244f58f996e63af4ff1c1e9663038e763f7f1646e

Archive BB-VEG01-C-revue.zip SHA-256 6d4bc8f075736ecdd8fedcee520c97eda2003b58b300a8fbae3cd9bf2632aaee ; deux ZIP intègres. Recette locale exécutée, mode distant prévu : python -m scripts.world.v2.compose_veg01_c --commit SHA --output veg01-c-review. Résolution distante V2 non exécutée, aucun transfert binaire, seul ce rapport publié. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Fond WM-UX03 toujours qualifié localement. Aucune modification main, Jira ou géométrie, aucun passage à VEG02.
