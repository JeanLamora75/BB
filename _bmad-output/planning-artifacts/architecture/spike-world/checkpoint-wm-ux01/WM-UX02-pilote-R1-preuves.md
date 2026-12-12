# WM-UX02.4 — Premier fond géographique pilote : preuves et revue

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

WM-UX02.3 clôturée sur validation de principe R2 ; WM-UX02.4 engagée, non clôturée. Candidat de composition des sols uniquement.

## Provenance et qualification

- BB-GFX V2 cartographique exploratoire, Pillow 11.3.0, NumPy 2.2.6. Source immuable 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad ; exécution 2ff0d8961ef206acb4e701fef272cb5d88d9ee1f ; manifeste scripts/world/v2/manifests/wm-ux02-pilot.json, quatre manifestes/catalogues de matières qualifiées résolus par V2. Géométrie pilot.mjs SHA-256 0561d03b71b1e15e033c6681d7b81a734366f739023a37286a6ed3bd2d0698cf.
- CI production 48965376473 et non-régression 48965376432 completed/success. Contrôle de préservation de lab/world, textures, catalogues et portraits réussi.
- Artefact wm-ux02-pilot-review ID 16613027947 téléchargé et contrôlé : ZIP intègre, trois empreintes PNG conformes au JSON, 1860×1800 pour les trois sorties, RGBA opaque pour les deux vues, masque L.
- SHA-256 pilot-terrain.png 98e474e83abb603f2f26c1c06bb0d15a01ded2af1b0571a0bc09f0f7f811697d ; pilot-repere.png 21adba9d31137bd97bfc135b3655974dd86a2825e3356d8ef7a7b003064f8f91 ; pilot-land-mask.png 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755.
- Emprise [80,145,390,445], 6 px/unité mondiale, 2 404 226 pixels de terre, territoires visibles AZ CA CO ID MT NV OR UT WA. Dominances avant adoucissement : prairie 445381, forêt 277632, roche 916331, aride 764882 pixels.

## Revue artistique Sally

La continuité interrégionale est démontrée dans ce cadrage : les matières franchissent les frontières administratives, les territoires voisins restent visibles. Le rendu est encore un assemblage de matières, pas un paysage abouti. Les grands blocs minéraux et les bandes de biomes demeurent trop reconnaissables ; certains raccords entre motifs et la taille relative des détails devront être améliorés. Les contrôles de biomes sont placés manuellement à titre d'essai, pas des données géographiques validées. Le fond bleu représente la zone non couverte par les surfaces terrestres du référentiel ; il ne constitue pas un diagnostic hydrologique ni un rendu final des eaux. La seconde image est une vue de repérage avec contours et ancres de destinations issus du référentiel, non une proposition UX de libellés, routes ou villes.

Proposition : une itération ciblée sur la distribution des matières (moins de roche continue, poches végétales et transitions réparties), la répétition et la cohérence d'échelle, après revue humaine. Pas de nouvelle matière, pas d'ajout de relief, végétation haute, hydrographie ou réseau routier pendant cette étape. Reproduction : python -m scripts.world.v2.terrain_pilot --commit 2ff0d8961ef206acb4e701fef272cb5d88d9ee1f --output pilot-review. Recette et preuves conservées sur GitHub ; les PNG du rendu sont dans l'artefact CI, susceptible d'expirer, et ne sont pas publiés comme assets runtime.

Aucune modification de main ou Jira. Validation artistique PENDING_HUMAN, compatibilité PENDING, qualification en situation et au zoom à venir.
