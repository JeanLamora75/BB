# WM-UX04 — VEG01-B-R2 : validation artistique et préparation de la qualification

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur a validé l'illustration R2 puis demandé sa publication et qualification distante. L'accord porte sur l'illustration, les véritables assemblages R2 n'ayant pas été présentés auparavant. Trois compositions locales sont produites dans la présente étape. Source originale RGBA 1254×1254 SHA-256 9756a18331e8f97146bb89e644fe97b1fcc464183803d5e483bf864e6110ee76 ; alpha maximal 254 ramené à 255, seuil 8, recadrage proportionnel Lanczos 984 px, centrage RGBA 1024×1024, RGB transparent remis à zéro. TER02-A vérifiée par empreinte 486bc15207b48f3a3f18367e28280cadfd5366c52d9b6a8486c891d8ed344cd0, référence visuelle uniquement ; aucune correction chromatique supplémentaire. R1 est présente sur le dépôt au commit 5c75401a9b320db4ce735e6155ea9478b9e8b4c3 et préservée. Aucun verdict technique R1 déduit de sa publication. A-R2 reste qualifiée.

BB-GFX V2 cartographique exploratoire, référence 5c75401a9b320db4ce735e6155ea9478b9e8b4c3. Recette R1 adaptée uniquement aux identifiants R2. Fond B exact ff981fc6cdaee6da9a77a0eb28d3f953b505e6e80c0a82d3cf5c813dba680e83, masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755, calques REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33, REL02 df2168c7b5f347bcc00697cd2393aed1382b8c7aa3ca335464f9b5fe00aaf7b4 vérifiés par empreintes. Trois essais locaux : 140 et 200 px au centre (310,846), groupe (565,358) 140 px, (305,770) 140 px, (310,846) 200 px. Positions illustratives ajustées sous contraintes. Recomposition indépendante forêt/ombre identique pixel par pixel ; aucun support alpha sur eau, 35 réserves de destinations de 12 px, cœurs REL01/REL02 alpha >100, aucun changement hors support alpha. Les ombres faibles des reliefs peuvent se superposer. 14676, 28742 et 51334 pixels terrestres modifiés. Rendus SHA-256 223e00b763bb38adcf0c28fa8d98d7fcfc423305c7628213a7878e7da9d94313, b041d47716525bbd3c1d35620d7d0411ecd082f30a06a8e66bf60c77d4dd0773, 962898ae22788caac74c44571ba712a87ceca9a3f23e8c624d41edd7628793df. Comparatif à cadrage constant : A-R2 et B-R2 au centre (310,846), B-R1 décalée de (-4,-8) px pour préserver les protections ; pas de remplacement des preuves antérieures.

Paquet BB-VEG01-B-R2-arborescence.zip SHA-256 93fa1a39cc74943c5b90f062c2fe95632d8ec037b9d41e40c23047dc5df16f25 ; archive de revue BB-VEG01-B-R2-revue.zip SHA-256 9a3e111b023e9d58a77cbdd6946a37bda47504f34d3923d4c564449d9c1eb25f ; ZIP intègres. Fichiers attendus :
- assets/world/vegetation/VEG01-B-R2.png : d7888c8eca2967ff9e6da79e8d4a6694df7c816f7067efad5c98c7bb6ae1203c
- scripts/world/v2/catalogues/veg01-b-r2.json : 48986fd665e54e6dbc5ee366726968a357b81209a7b18fc0117162d4cdb09be5
- scripts/world/v2/compose_veg01_b_r2.py : 8edbeec2947593e61d5211a8315e76bb8603b7e992459ad9339ff616af4e3a15
- scripts/world/v2/manifests/veg01-b-r2.json : 990b5b2160999ed1d8969506c5c5686975dfcefb3ed73986fe2bb2aadf52c1d8

Le script, le manifeste et le catalogue sont publiés à l'identique du paquet (SHA Git des blobs contrôlés) avec le workflow .github/workflows/world-veg01-b-r2.yml. Le connecteur ne permet pas le transfert direct du PNG local par référence de fichier ; seule sa publication binaire reste à effectuer par le porteur. Le workflow déclenche la CI sur publication du PNG, ou lancement manuel sur branche dédiée après publication, pour éviter un échec prématuré. Les dix PNG attendus :
- land-mask.png : 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755
- overlay-140.png : 13f420e827260b6b0636ad8db6554a6b77ecd1d71a812e117366d46b56cc2dc6
- overlay-200.png : 5bab8b28bce8a918f1e823aa88d0cf563441ca420cfd6d04992e46092db32306
- overlay-groupe.png : d7bf809d44a8fe53b2e3ef236acb0e1a23bdf8d9386af2f68c753b62717be31d
- forest-140.png : 59c655d2c0cb2b31ead22736de9370cb4287ef803369964a89e1bc8b1ebc84b7
- forest-200.png : 2a3a9e03740c6d43ac3a17fd822d6223c911c1860cf8ca8c403b67266bfcbdb1
- forest-groupe.png : 56e769409db42f607b66a46f9bbf7c008a9d6ea7843ccbff8eaefb6562ff03ea
- shadow-140.png : 54dbb8367f5b6644f06155fca103df9c23b344643769437866405d8db7942ea4
- shadow-200.png : b8d4265779d5a5f0073e1257d43690bd508e47a07590863560809c0028d63fda
- shadow-groupe.png : cdd525bbbaf0d5bd193629b9acc2fa830b5be6bd8cf9f2dce1b7c76e20fad88a

Statuts : illustration APPROVED, assemblages PENDING_HUMAN_REVIEW, technique PENDING_PNG_AND_CI. Aucune CI spécifique R2 exécutée à ce stade. Fond WM-UX03 encore qualifié localement ; composition complète à vérifier localement depuis les calques CI. Routes, runtime, autres tailles, zoom et performances non qualifiés. Aucun changement de main, Jira ou géométrie, aucun passage à un autre composant.
