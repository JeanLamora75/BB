# WM-UX04 — VEG01 : forêt A-B-C R2, validation artistique et qualification V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement le véritable assemblage forestier A-B-C R2 et demande sa qualification distante. Référence WM-UX04-VEG01-foret-ABC-R2-revue.md (abeae3460c6fc17035a5c474ae43fdfa193e70bf). Illustration conceptuelle précédente exclue. Archive locale SHA-256 fd147b4a92707591992da7a091619eb0f51d536f1d6a982c4e3da27affbc90ba vérifiée, ZIP intègre. Recette originale c5ae0bc3f5df46b575f6483de68888ceaf169a74cb11147dcf1f1211ae2e08b0. Recomposition indépendante des trois calques et sur le fond exact : identité RGBA pixel par pixel, 359092 pixels modifiés, zéro support sur eau, 35 réserves de destinations et cœurs REL01/REL02 alpha >100, zéro changement hors support. 40 placements (10 A, 11 B, 19 C), cible B (520,376,125) écartée. Choix de tailles et positions illustratifs, faibles ombres REL01/REL02 potentiellement superposables.

Adaptation distante scripts/world/v2/compose_veg01_forest_abc_r2.py, manifeste scripts/world/v2/manifests/veg01-forest-abc-r2.json, sources immuables 93030675f868182639c27fd574368a8b53e14ce4. Algorithme de placement, tailles, alpha et composition repris de la recette locale ; adaptation des entrées au résolveur V2, sortie du calque composite et des trois calques constitutifs sans fond de substitution. Géométrie, REL01 et REL02 recomposés, empreintes vérifiées. La CI .github/workflows/world-veg01-forest-abc-r2.yml vérifie les quatre PNG exacts et le masque. Empreintes attendues :
- shadow.png : 520f6865be777692f9623b81081f21e52083ca379eb3c88d1d8937b4bbc20834
- understory.png : 32bbc007fffa5a93dcd36cd8c04cf0267169adfdfd051d05a1b9e2725ba498a2
- forest.png : 07db3c89c7f6e3f6a1d56aa198be5dc19bd6ae8cf591833815e9e4c4300d2fec
- overlay.png : d374c53429555e863c1d2370c8d62f779a9ccb5708845ccf78013b2cd63771d3

Rendu local approuvé 1fea8f79cc88127b9e394b29aefc319b6d472bf9156e87b1c98835a1f5ba656d. Le fond WM-UX03 reste local ; la composition complète devra être recomposée localement depuis les calques CI. Aucune nouvelle ressource graphique, aucun transfert binaire requis. Statuts artistique APPROVED, technique PENDING_CI. Routes, runtime, autres zooms et performances non qualifiés. Aucun changement de main, Jira ou géométrie, aucun passage à VEG02.
