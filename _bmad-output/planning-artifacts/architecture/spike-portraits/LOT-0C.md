# Lot 0C — Gabarits humains géométriques
Statut : livré pour validation 0D, non homologué pour production.
Deux SVG guides et deux JSON de géométrie sous assets/portraits/species/human, registre central dans schemas. Guides hors catalogue runtime, transparents hors annotations techniques. Les contours et zones sont des propositions : pas d'illustrations comics finales. Points secondaires choisis par Winston pour maximiser la mutualisation; mâchoire, joues, cou, épaules, clavicules et badges différenciés. Les deux genres partagent 39 points applicables; la compatibilité des composants reste à tester, pas déduite des coordonnées seules. Les 10 repères fantastiques non applicables sont null. Contrôle programmatique à la génération (JavaScript):
```json
[
  {
    "id": "human-male-v1",
    "registered": true,
    "applicable": 51,
    "notApplicable": 10,
    "allInSafe": true,
    "symmetry": true,
    "svgPointsMatch": true,
    "svgDimensions": true
  },
  {
    "id": "human-female-v1",
    "registered": true,
    "applicable": 51,
    "notApplicable": 10,
    "allInSafe": true,
    "symmetry": true,
    "svgPointsMatch": true,
    "svgDimensions": true
  }
]
```
Pas de contrôle navigateur ni CI ni revue indépendante; contrôle des contours, zones, masques et rendu réel prévu au lot 0D. Aucun uv. Aucun Jira. Aucune ressource finale de visage. Les masques sont des références aux contours, pas des clipPaths runtime. Les guides sont volontairement hors catalogue.
