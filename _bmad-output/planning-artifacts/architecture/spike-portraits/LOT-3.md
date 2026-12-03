# Lot 3 — Carnations humaines
Statut : candidat artistique, validation utilisateur requise.
15 palettes communes aux deux genres, identifiants hum-01 à hum-15, trois rôles de couleur par palette. Valeurs de base reprises des propositions précédentes, ombres/reflets choisis artistiquement; sous-tons indicatifs, non liés à une origine, sans pondération démographique. Défaut technique hum-07, à valider; aucune incidence gameplay. Le fichier unique species/human/palettes.json constitue la source de vérité. Les autres espèces auront leur propre palette, réutilisant le même contrat. Les couleurs d'équipe restent séparées.
Preuve : 30 compositions obtenues à partir des deux SVG masters GitHub, remplacement des variables par leurs valeurs, préfixage des IDs de masques, sans modification des chemins géométriques. Le redimensionnement de la planche est uniquement pour la présentation; chaque master reste en 512x512. Pas de rendu navigateur/pixel, pas de CI ni de revue indépendante. Pas de moteur runtime, aucun uv, aucun Jira.

Contrôles exécutés :
```json
{
  "count": 15,
  "uniqueIds": true,
  "uniqueBase": true,
  "validHex": true,
  "orderedShades": true,
  "defaultExists": true,
  "compositions": 30,
  "replacements": 630,
  "geometryUnchanged": true,
  "uniqueSvgIds": true,
  "localReferences": true,
  "noUnresolvedVariables": true
}
```
