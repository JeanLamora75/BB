# Lot 0E — consolidation
Statut : candidat V2, homologation utilisateur en attente.
Tête élargie de 160 à 200 px, hauteur accrue, marge haute conservée; mâchoire, cou et épaules distincts. Zones oreilles et cou ajoutées. Style proposé : contour 3 px, détail 1,5 px, lumière haut gauche, aplats. Essai SVG commun de coiffure arrière/avant, yeux, armures adaptées et deux couleurs; clipPath visage et cou réellement présents dans la preuve. Pas de rendu navigateur/pixel ni CI; les limites réelles des tracés, la compatibilité des pièces définitives et la différenciation artistique restent à valider. Les couleurs de la preuve sont littérales et ne constituent pas un moteur de palettes. Les V1 historiques sont conservées sous guides. Aucun uv ni Jira.

Contrôles de génération :
```json
[
  {
    "id": "human-male-v2",
    "allAnchorsInSafe": true,
    "allZonesInSafe": true,
    "faceWidth": 200,
    "oldFaceWidth": 160,
    "guideMatches": true
  },
  {
    "id": "human-female-v2",
    "allAnchorsInSafe": true,
    "allZonesInSafe": true,
    "faceWidth": 200,
    "oldFaceWidth": 160,
    "guideMatches": true
  }
]
```

Contrôle complémentaire : correction des écarts d'arrondi de 1 px à droite, symétrie exacte des repères et correspondance guides/JSON vérifiées. La preuve SVG a été synchronisée. La compatibilité barbe et occultation complète reste à vérifier. Les zones de bijoux et marques sont déclaratives, pas encore validées en rendu.
