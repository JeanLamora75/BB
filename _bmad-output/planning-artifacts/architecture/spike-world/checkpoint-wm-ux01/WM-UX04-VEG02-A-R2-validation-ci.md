# WM-UX04 — VEG02-A-R2 : validation artistique et préparation qualification V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide la nouvelle illustration R2 et demande la qualification distante. Les comparatifs et la carte précédemment générés par IA ne sont pas des preuves Pillow ; la validation porte sur l'illustration et l'intention. Trois véritables assemblages sont réalisés dans cette étape et restent soumis à appréciation artistique. Référence R1 : WM-UX04-VEG02-A-candidat.md (6ab28b44002aa3b99012c815bca7599bfaa57604). R1 conservée localement.

Source originale RGBA 1254×1254 SHA-256 6d50b401da8bf3d4a598466cd7c6531c522b34e138c22dd8fa51e6b905603508. Normalisation Pillow : seuil alpha 8, recadrage proportionnel Lanczos max 984 px, centrage RGBA 1024×1024, alpha maximal ramené à 255 après réduction, RGB transparent remis à zéro. Couleurs de l'illustration conservées hors rééchantillonnage. Recette VEG02-A reprise avec identifiants R2, aucun changement de placement volontaire. Pillow 12.3.0/NumPy 2.3.5. Fond VEG01 exact 1fea8f79cc88127b9e394b29aefc319b6d472bf9156e87b1c98835a1f5ba656d, masque et calques REL01/REL02/VEG01 vérifiés contre manifeste. Recomposition indépendante forêt sur ombre puis sur fond : identité RGBA pixel par pixel. Centre commun (1360,130), groupe (1360,130) 180 px, (1600,940) 140 px, (1048,1370) 80 px. Positions identiques à R1, illustratives. Zéro support sur eau, 35 réserves de destinations, cœurs REL01/REL02 alpha >100 et support alpha VEG01 entier, zéro changement hors support. Ombres faibles des reliefs potentiellement superposables. 

| Essai | Pixels modifiés | SHA-256 rendu |
|---|---:|---|
| 140 px | 17900 | 560d5b410c0d5c229aa3877afe669d6b1cca545a7eb2548baaeca3bdf2184855 |
| 180 px | 28141 | add8d39c42723f3141c8c9ded10e4b685b0909b82523ce7387feeb2a5383c20b |
| Groupe | 52945 | ff46bc04ea5f180bc912bbf89e2ab6d5f8297672ac4db6d0e81263b46dc116c8 |

Paquet BB-VEG02-A-R2-arborescence.zip SHA-256 4a9f4cc92c9a290dba34dcdaac235d36ed7ce54391b7af9b9b5a63c74e543fec ; archive BB-VEG02-A-R2-revue.zip SHA-256 2f9e46e960e3a51d3178850f1c7b9cbea7ba2c1333d7ef8232e7601061622829. ZIP intègres. Le PNG R2 est absent du dépôt au HEAD 6ab28b44002aa3b99012c815bca7599bfaa57604. Publication du paquet exact requise avant CI. Entrées attendues :
- assets/world/vegetation/VEG02-A-R2.png : 1e66e72299f51b5a3d45671bb85e5f556c58d5c907fa5f79a5ae209b3cb95de6
- scripts/world/v2/catalogues/veg02-a-r2.json : b235026932dbf5612a8ee82180937748ecdf1e5d77569e7a614bfb42e2a4cf1f
- scripts/world/v2/compose_veg02_a_r2.py : 50dfa100b3b94c9a08448e9871c33008259c70b0a131fdf99ac7826a40639cd9
- scripts/world/v2/manifests/veg02-a-r2.json : cda4a7998b6dabebf6ea5426f0b415e3117be31a58c55553ebdfe490081f8a24

Workflow .github/workflows/world-veg02-a-r2.yml préparé, déclenchement sur publication du paquet, pas sur sa seule création. Résolution V2 et recomposition REL01/REL02/VEG01, contrôle du masque et des dix PNG locaux :
- forest-180.png : 5978b07ed869409081d3101d423c27347d7364b727927cad3b8ade55b2bac704
- overlay-groupe.png : 3a6756a72f0f9b6228615e32c28790aa9bab738870edf411b29ba4a56e7d84be
- forest-140.png : c92eb6a8d074377426839adf657bb4a169d65c34d772926083a247633eef69af
- overlay-140.png : 95793e252498ffaa6ef0d4fd26d5433bdd97aca5507bc85b56faf4fcbfc722f2
- forest-groupe.png : 0c6c8810bdb0d4f125a038e8e1eddf5d51bd5a2de89e5cb09ed1af2d949046ae
- shadow-groupe.png : 9f0c783c02829fe774b36f35c562fe78d11e2c3282e9a31c31515d18ed58ae79
- shadow-180.png : 53e66a3bfc8ff6611d9e44211537d090643249bdbadb7bbb90885a9bf930be50
- land-mask.png : 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755
- overlay-180.png : 641885409be29bc15cd05784b485fb951a55460fe71ed4eb0f083088793f8ed7
- shadow-140.png : b3c0c23e34aca2f9551b95022ca138c36a70a2e0a43412108973ab4319212f0b

Statuts : illustration APPROVED, assemblages PENDING_HUMAN_REVIEW, technique PENDING_PUBLICATION_AND_CI. Aucune CI distante spécifique exécutée, seul workflow et rapport publiés. Fond WM-UX03 encore qualifié localement ; composition finale à recomposer localement depuis calques CI. Routes, runtime, autres zooms et performances non qualifiés. Aucun changement de main, Jira ou géométrie. Aucun passage à VEG02-B.
