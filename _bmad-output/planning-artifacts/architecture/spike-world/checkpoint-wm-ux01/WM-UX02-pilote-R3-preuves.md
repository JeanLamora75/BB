# WM-UX02.4 — R3 du fond géographique pilote : preuves

Sally — UX Designer BMAD | Spike

Candidat R3 à validation humaine, non clôturé. R1 préservée ; R2 locale non certifiée par CI. Moteur BB-GFX V2 cartographique exploratoire. Source immuable 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad, exécution e6305f2a225f8c7324a4ec0269fc3aadb7bd6429, manifeste scripts/world/v2/manifests/wm-ux02-pilot-r3.json. Les quatre sources sont résolues par leurs manifestes et catalogues V2, empreintes conformes aux matières qualifiées.

- CI production 48966762664 et non-régression 48966762642 : completed/success.
- Artefact wm-ux02-pilot-r3-review ID 16613905642 : ZIP récupéré et vérifié, trois SHA-256 concordants avec composition-evidence.json. Pillow 11.3.0, NumPy 2.2.6. Deux vues RGBA opaques 1860×1800, masque L 1860×1800.
- SHA-256 pilot-terrain.png fa33bd89ca6224f18c1bd95449ffd3d8367451a1918a736b1326cb70047e3381 ; pilot-repere.png fce5a091097bb882d6f8314a0fd742b1b4501712cb13fd82c8ef8889f4805fef ; pilot-land-mask.png 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755. Masque terrestre identique pixel par pixel à R1. Géométrie SHA-256 0561d03b71b1e15e033c6681d7b81a734366f739023a37286a6ed3bd2d0698cf. Emprise et densité inchangées ; 2 404 226 pixels terrestres.
- Dominances R3 : prairie 997182 (41,5 %), forêt 433855 (18,0 %), roche 264483 (11,0 %), aride 708706 (29,5 %). La roche passe de 38,1 % en R1 à 11,0 % en R3, réduction relative d'environ 71 %. Ce sont des classes dominantes avant mélange, pas des proportions climatiques.
- Vue inspectée : des poches rocheuses et forestières dispersées remplacent les grandes bandes, les transitions sont plus variées, les détails plus petits. La réduction d'échelle (512 px, roche 448 px) et les orientations de motifs sont des décisions artistiques exploratoires, non une calibration physique. Les ensembles de matière restent perceptibles ; la répétition et la qualité au zoom doivent encore être examinées. Fond bleu uni provisoire, aucune montagne, arbre haut, bâtiment ou route ajouté. Aucun changement de main, Jira, portraits, géométrie ou textures sources.

Recette : python -m scripts.world.v2.terrain_pilot_r3 --commit e6305f2a225f8c7324a4ec0269fc3aadb7bd6429 --output pilot-r3-review. Les PNG sont dans l'artefact CI, susceptible d'expirer ; les contrats, code et preuves sont sauvegardés durablement sur GitHub. Aucun asset runtime publié. Validation artistique PENDING_HUMAN, compatibilité PENDING.
