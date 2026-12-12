# WM-UX04 — REL01-B : validation artistique et préparation CI V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement REL01-B et son assemblage Pillow. Validation artistique enregistrée pour le massif et son essai individuel à 360 px, sans déduire une homologation de la chaîne mixte. Référence : WM-UX04-REL01-B-candidat.md (61f5e834405d6fbcef9d4e2d5048c79734a57675). Assemblage approuvé SHA-256 0e0f495ee41244d42bfe7a5dce4180a042888c501af3294007caa7d20e8270e8 ; calque 1202d7bb4fc51c89722cd51f5852565c3c869cf74d14557dd5e2934103acb22c. Recomposition indépendante locale depuis les archives originales : identité pixel par pixel, 48424 pixels terrestres modifiés, zéro pixel aquatique ou hors support alpha modifié, 35 zones d'ancrage préservées. PNG RGBA 1024×1024, extrema alpha (0,255).

Contrôle de provenance : le manifeste original du paquet contenait sourceOriginalSha256 de REL01-A-R2, erreur documentaire corrigée par Sally avec l'empreinte de source-originale.png extraite du ZIP de revue : 456e2b2f54d3ebac6f85deca7395b0bc6ea05a68c1dfdbf090ac29f67210bcba. Ancien ZIP conservé ; seul le champ sourceOriginalSha256 est changé dans le manifeste de publication. Aucun pixel, paramètre de placement, catalogue ou script modifié. Nouveau paquet BB-REL01-B-publication-V2.zip, intégrité ZIP vérifiée, SHA-256 d7b358cc93c11495529f5699a303e62db593db6e5c3e64c50b8fa5a4909ca3c2. Ce paquet remplace BB-REL01-B-arborescence.zip pour la publication.

Empreintes des quatre fichiers attendus :
- assets/world/mountains/REL01-B.png: b7aa6c700e864c685f9829cebfcc46f9a78646087ef0efa67303f3d831fe6cef
- scripts/world/v2/compose_rel01_b.py: f3c1c4601344d1a9223e81021b3e1309dd597c3d46b6f95ed2f5f179e670bd3f
- scripts/world/v2/manifests/rel01-b.json: 3de73f65316fd210f8574675526e49ad69a6b2912130916ec91f2ed6c2c19286
- scripts/world/v2/catalogues/rel01-b.json: 73fc15550af6e3d2d4924964c8cdc61f963078b395dc625ec94458072f3991ba

Au HEAD 61f5e834405d6fbcef9d4e2d5048c79734a57675, les quatre fichiers B sont absents de la branche spike/world-map-ux. A et A-R2 restent présents. Le workflow .github/workflows/world-rel01-b.yml déclenche la qualification lors du push des quatre fichiers (ou dispatch autorisé limité à cette branche) et vérifie leurs SHA-256, la résolution au commit exact, la composition à 360 px, les empreintes du calque et du masque, et l'intégrité de la géométrie, des anciennes références et des portraits. Une éventuelle divergence d'encodage PNG devra être analysée avant tout verdict, pas contournée. Aucun run de production B déclenché à ce stade. Le fond WM-UX03 eaux intérieures R2 reste local ; la CI du calque ne qualifie ni ce fond, ni la chaîne mixte, ni le runtime. Statuts artistique APPROVED, technique PENDING_PUBLICATION_AND_CI, compatibilité PENDING. Aucun changement de main, Jira ou géométrie.
