# WM-UX02.5 — Revue visuelle du zoom du fond R3

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

WM-UX02.4 clôturée, validation R3 consignée au commit 73f7492a1aa69ab71e0e2a69a3239cce016422b0. WM-UX02.5 seule engagée. Revue statique locale dérivée du rendu V2 qualifié ; pas de test navigateur ni de nouvelle production cartographique V2.

## Source et protocole

Archive CI wm-ux02-pilot-r3-review.zip, artefact 16613905642, run 48966762664 réussi. Exécution e6305f2a225f8c7324a4ec0269fc3aadb7bd6429, source 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad, manifeste scripts/world/v2/manifests/wm-ux02-pilot-r3.json. Intégrité ZIP et trois empreintes contrôlées. Fond pilot-terrain.png : SHA-256 fa33bd89ca6224f18c1bd95449ffd3d8367451a1918a736b1326cb70047e3381, 1860×1800 RGBA opaque, densité 6 px/unité.

Fenêtre de test 930×900 px, DPR conceptuel 1, centrage mondial fixe (235,295), zoom 1 = cadrage intégral du pilote, pas de limites caméra réelles simulées. Choix de Sally pour comparaison reproductible ; les valeurs ne sont pas assimilées aux multiplicateurs effectifs de R01 dans le World Lab. Chaque vue est extraite directement du même PNG, Pillow 12.3.0 BICUBIC. Aucun détail synthétique, aucune retouche, ni redimensionnement cumulatif.

| Zoom | Emprise source (px, arrondie) | Pixels écran par pixel source | SHA-256 PNG |
|---|---|---|---|
| 1 | 1860×1800 | 0,5 | ebf1b0a1330acd9e892302a3d3fcfd322985def30c1262c1009a940640c7c5ce |
| 1,95 | 954×923 | 0,975 | 3624f494f0ea385f169a0d3741a5f6aac58e7a2624cb3163a8950bfbb9fa7cec |
| 3 | 620×600 | 1,5 | d5ce7794c1812027abb01a7db68c20fb8181c75f4dc7ece109e5b5e85d39c491 |
| 3,5 | 531×514 | 1,75 | cfbad95dba6768ba065189283dc9232defaaecc3aa3b8bed375555be8723c7d1 |

Reproduction depuis le PNG CI vérifié, avec Pillow 12.3.0 :
```python
from PIL import Image
im = Image.open("pilot-terrain.png").convert("RGB")
for z, code in [(1,"100"),(1.95,"195"),(3,"300"),(3.5,"350")]:
    w,h = 1860/z,1800/z
    box = (930-w/2,900-h/2,930+w/2,900+h/2)
    im.resize((930,900),Image.Resampling.BICUBIC,box=box).save(f"zoom-{code}.png")
```

Archive de revue locale BB-WM-UX02-5-zoom-review.zip : quatre PNG, comparatif JPG réduit, preuve JSON et script. Les PNG de revue ne sont pas publiés comme assets runtime ; recette et empreintes sauvegardées dans Git, source reproductible via la production R3.

## Appréciation Sally

- ×1 : bonne répartition d'ensemble, terres continues dans le cadrage, biomes reconnaissables.
- ×1,95 : matière lisible près de sa résolution native, lisières encore contrastées et motifs répétés.
- ×3 et ×3,5 : détails encore reconnaissables mais agrandissement du raster, répétition et adoucissement plus visibles ; contours bruts de l'eau et transitions de texture perceptibles. Pas de détails nouveaux au zoom. Eau et relief non traités dans cette étape.
- Seuil natif de cette seule simulation : ×2. À ×3,5, densité effective écran 10,5 px/unité à DPR 1 ; 9 px/unité implique encore un agrandissement de 1,167, 12 px/unité permet une réduction à 0,875. Ce calcul ne certifie pas le rendu artistique d'une ressource recomposée ni les performances du jeu. Rendu 6 px/unité = 12,77 Mio RGBA ; 9 = 28,74 Mio ; 12 = 51,09 Mio pour la même emprise, hors autres couches, caches et buffers.
- Recommandation : conserver R3 comme base artistique, ne pas multiplier les variantes de sol ; qualifier la recomposition native haute densité et les niveaux de détail dans le World Lab avant généralisation. La netteté à fort zoom et la répétition ne sont pas validées définitivement. Aucun test de performance ni mesure navigateur. Pas de passage à WM-UX03 sans arbitrage humain.

Aucune modification de main, Jira, runtime, géométrie, routes ou matières sources. WM-UX02.5 : revue statique effectuée, validation humaine attendue.
