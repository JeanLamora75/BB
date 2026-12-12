# WM-UX04 — VEG01 : forêt A-B-C R2, qualification et clôture exploratoire du composite

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement le véritable assemblage forestier A-B-C R2. Validation et recette distante publiées au commit 7807be3fb016de0972618be166aa77cf0c24c360. Sources immuables au commit 93030675f868182639c27fd574368a8b53e14ce4. CI spécifique 49012980169 et non-régression World TER01 49012980068 completed/success. Résolution V2, recomposition des reliefs REL01 et REL02, contrôle des quatre calques et du masque, protection des sources antérieures réussis.

Recette locale originale réexécutée indépendamment depuis BB-VEG01-foret-ABC-R2-revue.zip : les cinq PNG reproduits sont identiques octet pour octet aux fichiers de revue. Artefact CI 16633447564 veg01-forest-abc-r2-v2-review téléchargé, ZIP intègre, SHA-256 da147d06362b3d28fdb5019b9b2570c1e6d6188b4437ff9b50a0febd5ae0fcab. Les quatre calques et le masque CI correspondent octet pour octet aux références locales et à leurs empreintes JSON :
- shadow.png : 520f6865be777692f9623b81081f21e52083ca379eb3c88d1d8937b4bbc20834
- understory.png : 32bbc007fffa5a93dcd36cd8c04cf0267169adfdfd051d05a1b9e2725ba498a2
- forest.png : 07db3c89c7f6e3f6a1d56aa198be5dc19bd6ae8cf591833815e9e4c4300d2fec
- overlay.png : d374c53429555e863c1d2370c8d62f779a9ccb5708845ccf78013b2cd63771d3
- land-mask.png : 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755

Recomposition indépendante locale Pillow depuis les calques CI : identité RGBA pixel par pixel avec overlay.png. Recomposition sur le fond B approuvé ff981fc6cdaee6da9a77a0eb28d3f953b505e6e80c0a82d3cf5c813dba680e83 : identité RGBA pixel par pixel et SHA-256 du PNG identique au rendu approuvé 1fea8f79cc88127b9e394b29aefc319b6d472bf9156e87b1c98835a1f5ba656d. 359092 pixels terrestres modifiés. Zéro support alpha sur eau, 35 réserves de destinations de 12 px et cœurs REL01/REL02 alpha >100, zéro changement hors support alpha. Géométrie SHA-256 0561d03b71b1e15e033c6681d7b81a734366f739023a37286a6ed3bd2d0698cf. 40 placements (10 A,11 B,19 C) ; cible B (520,376,125) rejetée sous contraintes. Positions, tailles et densités illustratives, ombres faibles des reliefs potentiellement superposables.

Verdict : assemblage R2 APPROVED, calque composite qualifié V2 à distance sur le secteur pilote. Les trois ressources individuelles et le composite sont qualifiés dans le périmètre exploratoire. La clôture générale VEG01 et ouverture de VEG02 sont soumises à l'accord du porteur. Fond WM-UX03 qualifié localement ; carte complète recomposée localement depuis les calques CI et non produite intégralement à distance. Routes, runtime, autres zooms et performances restent à qualifier. Aucune modification main, Jira ou géométrie. Aucun passage à VEG02 sans autorisation.
