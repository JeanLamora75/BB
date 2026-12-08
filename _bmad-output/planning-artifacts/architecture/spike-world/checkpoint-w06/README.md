# BB World Lab — W06 — cartes de contrôle numérotées

Candidat soumis à validation humaine. W05 validé par le porteur. Source GitHub : branche `spike/world-lab-w05`, commit `f656b5b3b8b1220fa26a265401fad28d0f9bc78d`, dossier `_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05`. Les quatre sources locales correspondent octet pour octet aux empreintes Git des fichiers relus à ce commit. Aucun changement de géométrie ou d'appartenance territoriale ; seul un calque de repères est ajouté au SVG de contrôle W05. Aucun nom de territoire, ville, relief ni décoration sur les cartes.

## Numérotation de contrôle

- Territoires : 01 à 54, tri lexical des codes stables (50 États et 4 autonomies). Repère unique sur la plus grande surface de chaque territoire. DC demeure au catalogue sans géométrie ni numéro cartographique.
- Surfaces : 001 à 222, tri lexical des identifiants historiques, suffixes compris. Le numéro de contrôle n'est pas l'identifiant historique : consulter le CSV. Les identifiants SVG et les appartenances restent inchangés.
- Les repères externes pointent à l'intérieur de la surface correspondante. Le placement déterministe utilise polylabel, puis un choix parmi des positions libres pour les petites surfaces. Les couleurs de W05 sont conservées ; elles sont des couleurs de contrôle, pas un design de jeu.

## Reproduction

Depuis un environnement avec Python, Shapely 2.1.2, CairoSVG 2.8.2, Pillow et la police DejaVu Sans (pour le rendu), exécuter :

```bash
python numeroter.py /chemin/checkpoint-w05 /chemin/sortie
python verifier.py /chemin/checkpoint-w05 /chemin/sortie
```

Les deux scripts ne modifient pas les sources. `audit.json` contient les empreintes Git et les contrôles du calcul ; `verification-export.json` contrôle indépendamment les SVG sérialisés et les CSV ; `reproductibilite.json` contient les SHA-256 des huit fichiers reproduits deux fois à l'identique dans le même environnement. Les PNG mesurent 4344 × 3258 pixels. Les cartes SVG sont zoomables. Les 147 repères externes de la carte des surfaces rendent cette carte dense à petite échelle ; privilégier le zoom et la table de correspondance. Aucun test de navigation interactive ni certification artistique, aucune publication GitHub W06.

Le ZIP est une livraison locale de validation ; aucune arborescence d'intégration définitive n'est présumée.
