# WM-UX04 — VEG01-C-R2 : validation artistique et préparation qualification V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement VEG01-C-R2 et ses trois assemblages Pillow (90 px, 120 px, groupe de cinq placements) et demande de sauvegarder cette validation et préparer sa qualification distante. Référence WM-UX04-VEG01-C-R2-candidat.md (358b7810121b21cb401ee2912835c39163c538d3). Illustration et trois assemblages APPROVED.

Contrôles indépendants des ZIP BB-VEG01-C-R2-arborescence.zip (SHA-256 3d0885ea52095a377c50a1b7d791941dfbe1e3830578a9d7eaef0b428dd46a2d) et BB-VEG01-C-R2-revue.zip (88144c5c4ae8511d64bc3de2b8aa9d174856ee1c54470be83e3941f6d82ecba2) : intégrité ZIP et empreintes conformes. Les treize PNG locaux correspondent octet pour octet à ceux du ZIP de revue et aux empreintes JSON. Source RGBA, alpha extrema 0/255. Fond B exact ff981fc6cdaee6da9a77a0eb28d3f953b505e6e80c0a82d3cf5c813dba680e83, masque, calques REL01 et REL02 contrôlés contre le manifeste. Recomposition indépendante forêt sur ombre, puis sur fond : identité RGBA pixel par pixel avec les trois rendus approuvés. 5741, 9266 et 34474 pixels terrestres modifiés respectivement ; zéro support alpha sur eau, 35 réserves de destinations de 12 px et cœurs REL01/REL02 alpha >100, zéro changement hors support alpha. Les ombres faibles peuvent se superposer. Centre commun (350,870) ; groupe (621,230) 100 px, (554,388) 90 px, (305,770) 90 px, (350,870) 120 px, (788,1414) 80 px. Positions et tailles illustratives.

Rendus approuvés SHA-256 :
- 90 px : 2b9e598c04a1e2e34f0cb367b246e076b8f8b99e6b7df12d1162c91cc77684c2
- 120 px : 2226ab1ad29a25bb952b30f9101951bb7c3ec88a2cdbd322589667a2dd11ea20
- groupe : da482eb9af3087746796ac7f5da3c416b7f326f7be9d2eecaeb1d19d7ed67536

## Qualification préparée

Au HEAD 358b7810121b21cb401ee2912835c39163c538d3, le PNG C-R2 est absent du répertoire distant vegetation. A-R2, B-R2 et B-R1 présents. Publication du paquet exact requise. Quatre fichiers attendus :
- assets/world/vegetation/VEG01-C-R2.png : f4600d530681f4d91114e101745f08af57b319940c1279594510dfa885c31a0c
- scripts/world/v2/compose_veg01_c_r2.py : 48ef82710e1954e935ce755c449a0d88811a305744d98fc5baacbd5b80de0849
- scripts/world/v2/manifests/veg01-c-r2.json : 6f3a8065ccd6354bf3ffe8652af712d05fdd875e676039dc3eb4f4de6480540c
- scripts/world/v2/catalogues/veg01-c-r2.json : 076a6fccfd604a13cb757dee063ab1b407308f2b23810c6fd8228be78b714369

Workflow .github/workflows/world-veg01-c-r2.yml, dérivé de la qualification B-R2 réussie. Déclenchement automatique sur push des quatre fichiers, ou dispatch manuel après publication, uniquement sur spike/world-map-ux. Pas de déclenchement sur création seule du workflow. Contrôle du paquet exact, résolution V2, recomposition REL01 et REL02, préservation des sources antérieures et contrôle des dix PNG attendus :
- land-mask.png : 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755
- overlay-90.png : 82d5cf9e713373e24ab7613efc9afcfce297827693600c004d1217f282b7bead
- overlay-120.png : 18d2cf95969023f158d05ca52712dc7299f1d0ade3e3cd37448aaaa19be87757
- overlay-groupe.png : fff30bc8e866214698430c553cdf8931ce0cc97afaae910db2671dfc2a18fd4c
- forest-90.png : 4d9e15e286d7bf960bdc50163689305b43a7297c253541d74a1138547f606e90
- forest-120.png : 12caba470f2e70957ef2bde28c37cc83bff1dedb3e9dee8514b13baa99abecf3
- forest-groupe.png : 92d6a1695c6e00f9ba28bdd8de928065f0cf65de42b168f990076ad5e24b385c
- shadow-90.png : 6ef409bce79a7051adac1d50bdae4d969765f2c0e57a787a08e693a3b78c13bb
- shadow-120.png : 8ff24ee8943119b5874c73b71424d94440d81e4ada99c923fb1f888b19e27788
- shadow-groupe.png : 322a4882738111d6425ad736ba5c7f8d78512a49a8ac86cbbc7e4a9efb063cee

Statuts : artistique APPROVED, technique PENDING_PUBLICATION_AND_CI. Aucune CI distante spécifique exécutée, seul workflow et rapport publiés. Le fond WM-UX03 reste qualifié localement ; composition finale à recomposer localement depuis calques CI. Groupes mixtes, routes, runtime, autres tailles, zoom et performances non qualifiés. Aucun changement de main, Jira ou géométrie, aucun passage à un autre composant.
