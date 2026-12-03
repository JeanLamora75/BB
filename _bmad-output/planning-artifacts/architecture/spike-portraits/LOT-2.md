# Lot 2 — visage maître féminin
Statut : candidat artistique, validation utilisateur requise.
Deux nouveaux SVG natifs 512×512 : visage et cou/torse. Oreilles réutilisées à l'identique depuis le lot 1 (contour identique), sans duplication. L'identifiant historique human-male-ears-0001 reste stable; la compatibilité féminine est candidate, à déclarer dans le futur catalogue. Le déplacement éventuel vers human/shared sera une migration explicite de chemin, jamais un changement d'ID silencieux. Contours exacts V2, ancrages inchangés. Éclairage haut gauche, aplats, encrage 3/1,5 px. Pas de traits interchangeables, cheveux, barbe ni armure. Les clips du cou et torse limitent les aplats. La preuve contient les trois couches réelles. Aucun moteur de rendu navigateur ni CI ni QA indépendante. Le catalogue n'est pas activé. Aucun uv ni Jira. La différenciation artistique demeure à valider.

Contrôles structurels exécutés :
```json
{
  "dimensions": true,
  "allContoursPresent": true,
  "sameEarContour": true,
  "noRasterOrScript": true,
  "uniqueIds": true
}
```

Métadonnées candidates :
```json
[
  {
    "id": "human-female-face-base-0001",
    "slot": "face-base",
    "path": "species/human/female/base/human-female-face-base-0001.svg",
    "revision": 1,
    "compatibleTemplates": [
      "human-female-v2"
    ],
    "status": "candidate",
    "colorRoles": [
      "skin-base",
      "skin-shadow",
      "skin-highlight",
      "ink"
    ]
  },
  {
    "id": "human-female-neck-0001",
    "slot": "neck",
    "path": "species/human/female/base/human-female-neck-0001.svg",
    "revision": 1,
    "compatibleTemplates": [
      "human-female-v2"
    ],
    "status": "candidate",
    "colorRoles": [
      "skin-base",
      "skin-shadow",
      "skin-highlight",
      "ink"
    ]
  },
  {
    "id": "human-male-ears-0001",
    "slot": "ears",
    "path": "species/human/male/base/human-male-ears-0001.svg",
    "revision": 1,
    "compatibleTemplates": [
      "human-male-v2",
      "human-female-v2"
    ],
    "status": "candidate",
    "colorRoles": [
      "skin-base",
      "skin-shadow",
      "skin-highlight",
      "ink"
    ]
  }
]
```
