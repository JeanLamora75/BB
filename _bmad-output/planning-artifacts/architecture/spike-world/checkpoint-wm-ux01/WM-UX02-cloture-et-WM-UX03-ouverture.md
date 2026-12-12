# WM-UX02 — Clôture et ouverture WM-UX03

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

**WM-UX02.5 validée avec réserves par le porteur ; WM-UX02 clôturée dans son périmètre exploratoire.** Le porteur autorise exclusivement WM-UX03 — Refonte des océans, littoraux et cours d'eau, en privilégiant les essais concrets.

Les quatre matières TER01-A-R2, TER02-A, TER03-A, TER04-A sont qualifiées et publiées ; transitions R2 validées de principe ; pilote R3 validé (73f7492a1aa69ab71e0e2a69a3239cce016422b0) ; revue des zooms db45eb41438443e892efdb3a6ea031bfb8dc1f7a acceptée avec ses réserves. Les rapports individuels sont conservés dans le checkpoint. Aucun statut de certification navigateur, performance, raccord invisible ou compatibilité runtime n'est attribué. Recomposition à haute densité et niveaux de détail à qualifier avant généralisation. Pas de modification main ni Jira.

## WM-UX03.1 — Premier traitement des eaux en situation

Moteur BB-GFX V2 cartographique exploratoire, sources immuables 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad, composition R3 e6305f2a225f8c7324a4ec0269fc3aadb7bd6429, quatre manifestes/catalogues de terrains et manifeste R3 inchangés. Nouveau manifeste scripts/world/v2/manifests/wm-ux03-water-r1.json.

Premier essai : remplacer uniquement le bleu provisoire par une eau picturale bleu-vert, à variations de profondeur visuelle, fins coups de pinceau et éclaircissement proche des rives. Les pixels terrestres R3 et le masque terrestre sont conservés à l'identique. Largeur maximale de l'effet de proximité 72 px (12 unités BB), approximation par dilatations, pas de bathymétrie. Palette et paramètres choisis par Sally à titre exploratoire. Le référentiel pilot.mjs contient territories, surfaces, regions et destinations, sans classification explicite des surfaces d'eau. Ne pas assimiler automatiquement les espaces hors terre à des fleuves ou inventer de cours d'eau. La distinction océan, lac, bras de mer et fleuve reste à étudier dans WM-UX03. Pas d'animation, de relief, de modification de la géométrie ni du runtime.

Recette : python -m scripts.world.v2.water_pilot --commit SHA_EXECUTION --output water-review. Le fond R3 est recomposé depuis les sources Git immuables puis contrôlé par ses empreintes avant application. Le workflow publie le rendu, une vue de détail, le masque et les preuves. Qualification et validation artistique encore attendues.
