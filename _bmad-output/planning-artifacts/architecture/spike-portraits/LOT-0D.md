# Lot 0D — revue géométrique
Statut : validation structurelle partielle, homologation artistique différée.
Sources : les deux template.json et guides SVG de la branche, relus depuis GitHub. Les deux preuves SVG sont générées avec les contours exacts du JSON; six fragments identiques superposés sans repositionnement, hors catalogue runtime. Le déplacement global de 512 px dans la planche sert uniquement à juxtaposer les portraits.
## Contrôles exécutés
```json
{
  "tests": [
    {
      "gender": "male",
      "registryExact": true,
      "contoursMatch": true,
      "anchorsMatch": true,
      "maskReferences": true,
      "zonesInSafe": true
    },
    {
      "gender": "female",
      "registryExact": true,
      "contoursMatch": true,
      "anchorsMatch": true,
      "maskReferences": true,
      "zonesInSafe": true
    }
  ],
  "trials": [
    {
      "part": "eyes",
      "anchorsIdentical": true,
      "boundsInZone": true
    },
    {
      "part": "eyebrows",
      "anchorsIdentical": true,
      "boundsInZone": true
    },
    {
      "part": "nose",
      "anchorsIdentical": true,
      "boundsInZone": true
    },
    {
      "part": "mouth",
      "anchorsIdentical": true,
      "boundsInZone": true
    },
    {
      "part": "headband",
      "anchorsIdentical": true,
      "boundsInZone": true
    },
    {
      "part": "earrings",
      "anchorsIdentical": true,
      "boundsInZone": true
    }
  ]
}
```
Les emprises des fragments sont estimées analytiquement, pas mesurées par un moteur de rendu. Aucun test de rendu navigateur ni validation pixel ni CI exécutés.
## Écarts
- Zone markings exclut le cou, pourtant prévu par le contrat; distinguer marques faciales et cervicales.
- Zone dédiée aux bijoux d'oreille absente; emprise seulement testée contre la zone globale.
- Contours et masques déclaratifs, occultation non testée.
- Proportions et rendu comics final non validés. Les six fragments sont des témoins géométriques, pas des assets définitifs.
## Décision
Ne pas figer la géométrie V1 avant revue visuelle utilisateur et correction des zones. Les points communs peuvent servir de base de travail; les composants dépendants du contour (barbe, armure, coiffure longue) restent à éprouver. Aucun uv, aucun Jira.
