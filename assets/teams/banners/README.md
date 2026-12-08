# BB — Bannières d’équipe, livraison H04 (spike)

Production artistique approuvée par le porteur : R02 / C02 / D02 / N02 / R03 / H03 / H04. Catalogue V6 local, prêt pour intégration technique, non publié. Le catalogue V5 historique reste consultable au commit `602ee7ae04a1a37d3d7bd18dc49715591f3bcd21`. V6 reconstruit les entrées de production à partir de V5 et des manifestes et rapports validés ; il ne constitue pas une copie exhaustive des anciennes métadonnées de conception.

## Arborescence

```text
assets/teams/banners/
  README.md
  catalogue.json
  emblem-placement-h03.json
  shapes/b01/ ... b08/
    source.png, cutout.png, harmonized.png, neutralized.png
    base.png, fabric-mask.png, trim-mask.png, lighting.png, hardware.png, wear-mask.png
  motifs/m01.json ... m10.json
  emblems/e001/ ... e088/
  emblems/e049v/ ... e058v/
    source.png, cutout.png, emblem.png, emblem-neutral.png
    mask-primary.png, mask-secondary.png, mask-protected.png, meta.json
scripts/teams/banners/
  __init__.py, renderer.py, catalogue.py, test_banners.py
  motifs.py, placement_h03.py, recolor_emblems_r03.py
_bmad-output/test-artifacts/teams/banners/
  références, rapports, contrôles et sauvegardes historiques
```

Les variantes sont maintenant disponibles en production sous `emblems/e049v` à `e058v` avec identifiants `E049v` à `E058v` (recherche insensible à la casse). Leurs fichiers d'origine restent en preuves de test. `emblem.png` est l'alias octet pour octet de `emblem-neutral.png` pour conserver le chemin prévu au contrat. Les trois masques relatifs R03 remplacent le masque unique `tint-mask.png` du prototype EP02 : ils totalisent 255 pour chaque pixel dont l'alpha est non nul, 0 ailleurs. L'alpha du dessin est appliqué une fois. Les `meta.json` issus de R03 sont des preuves de fabrication ; le statut faisant foi est le catalogue V6. Le script `emblems.py` historique est conservé pour archivage EP02 ; ne pas le brancher à Portrait Lab. Les scripts de reproduction des étapes historiques peuvent requérir les archives intermédiaires originales ; le moteur de production n'en dépend pas.

## Contrat graphique et moteur

Huit silhouettes universelles sans style par espèce, usure éprouvée fixe U03, dix motifs C02, 88 sujets + 10 variantes, deux couleurs d'équipe HEX. R02 : `base.png` est textile seulement, son alpha égale `fabric-mask.png` ; le calque `hardware.png` apporte l'alpha et les matières non textiles, leur somme forme l'alpha du rendu. Les six calques de chaque forme sont alignés à 1024 × 1024. Les sources/intermédiaires peuvent être rectangulaires. H03 calcule la taille et la position sans déformation. H04 applique un contour neutre conditionnel au rendu, suit relief et usure, sans troisième couleur personnalisable. Les rôles de peinture sont inversés par rapport aux couleurs du textile (comportement du pilote R03 validé). Les motifs monochromes peuvent avoir un masque secondaire vide. Les palettes identiques peuvent encore effacer des détails internes. Les références satiriques et leur calligraphie/droits restent à vérifier avant diffusion commerciale.

## Exécution locale

Dépendances Python : Pillow, NumPy et SciPy. Depuis la racine du dépôt :

```sh
python -m pip install Pillow numpy scipy
python scripts/teams/banners/renderer.py --shape B01 --motif M01 --emblem E001 --primary '#78302e' --secondary '#dac39a' --output /tmp/banniere.png
python scripts/teams/banners/test_banners.py
```

Sous Windows, remplacer `/tmp/banniere.png` par un chemin local approprié. Le moteur ne consulte pas GitHub. Interface Python : `BannerRenderer(root).render(shape_id, motif_id, primary, secondary, emblem_id=None)` retourne une image PIL RGBA. `emblem_id=None` permet un rendu sans emblème. Le catalogue fournit les chemins relatifs à la racine. Les preuves et le manifeste historique sous `_bmad-output` ne sont pas requis pour le rendu. Le test utilise un échantillon de 20 assemblages, pas les 7 840 combinaisons.

## Intégration Portrait Lab restant à faire

Conserver le serveur local et les moteurs portraits existants ; ajouter l’onglet Bannières avec sélection de forme, motif, emblème (variantes rattachées au sujet), deux couleurs HEX, aperçu, export PNG et aléatoire. Routes proposées `/banners`, `/api/banners/catalogue`, `/api/banners/render`. Ne pas appeler GitHub lors du rendu. L’interface et ses régressions restent à réaliser et valider sur le dépôt. Aucune modification de `tools/portrait-lab/`, Jira ou main dans cette livraison. Les 46 règles BB-GFX restent normatives ; voir `docs/BB-GFX-V2-REFERENCE.md` et l’architecture spine. Pas de nouveau gate lourd pour le spike.
