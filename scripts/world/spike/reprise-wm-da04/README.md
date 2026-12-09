# BB — reprise WM-DA04 (9 décembre 2026)

Archive différentielle de la refonte artistique du World Map Lab, non du jeu complet. Source Git : `fb2fdab3d432a31a1949a7ef3d379e3075ea3836`, branche `spike/world-map-wm-da04-materials`, comparée à `450b0711819b4270523ad39d578e2595498d6c6e`. Les 16 fichiers ajoutés sur la branche sont conservés sans changement. Les 13 PNG historiques ont été reproduits par les recettes originales (Inkscape 1.4 e7c3feb100 et Pillow 12.3.0). La bannière originale est ajoutée comme référence, pas comme texture de runtime.

## Installation GitHub

Extraire à la racine d'un checkout de la branche `spike/world-map-wm-da04-materials`. Les chemins sont relatifs à la racine BB. Vérifier les fichiers existants avant de remplacer quoi que ce soit. Examiner `git status`, vérifier les empreintes avec la commande ci-dessous et committer les fichiers voulus sur la branche dédiée. Ne pas fusionner dans main sans validation. Aucun fichier du runtime ni carte n'est modifié. Les champs historiques `remote: false` sont laissés inchangés ; ils décrivent la situation au moment de la production initiale, pas une future publication.

## Vérification

Depuis la racine BB : `python scripts/world/spike/reprise-wm-da04/verifier.py` (Python 3, bibliothèque standard uniquement). Le fichier `preuve.json` consigne les empreintes historiques, les dimensions vérifiées et la provenance. Les SHA Git des fichiers textuels correspondent aux blobs de la branche. `SHA256SUMS.txt` couvre tout le contenu de l'archive, sauf lui-même.

## Reproduction

Utiliser Inkscape 1.4 (e7c3feb100), Pillow 12.3.0. Les scripts historiques refusent d'écraser les PNG existants. Pour reproduire dans un nouveau dossier, copier l'arborescence et retirer les PNG générés de ce dossier de travail uniquement, puis exécuter depuis sa racine :

```sh
inkscape assets/world/textures/MAT06-tissu-eprouve.svg --export-filename=assets/world/textures/MAT06-tissu-eprouve.png
inkscape assets/world/textures/parchemin-eprouve.svg --export-filename=assets/world/textures/parchemin-eprouve.png
python scripts/world/spike/produce_pan01.py --root . --output assets/world/ornaments/PAN01-panneau-destination.png
python scripts/world/spike/produce_pan02.py --root . --output assets/world/ornaments/PAN02-panneau-contextuel.png
python scripts/world/spike/produce_pan03.py --root . --output assets/world/ornaments/PAN03-bandeau-titre.png
python scripts/world/spike/produce_pan04.py --root . --output assets/world/ornaments/PAN04-plaquette-identification.png
python scripts/world/spike/produce_btn01.py --root . --output assets/world/ornaments/BTN01-bouton-action-principal.png
python scripts/world/spike/produce_btn01_states.py --base assets/world/ornaments/BTN01-bouton-action-principal.png --output-dir assets/world/ornaments
python scripts/world/spike/produce_btn02.py --base assets/world/ornaments/BTN01-bouton-action-principal.png --cloth assets/world/textures/MAT06-tissu-eprouve.png --output assets/world/ornaments/BTN02-bouton-action-secondaire.png
python scripts/world/spike/reprise-wm-da04/verifier.py
```

## Point de reprise

MAT06 et parchemin, PAN01–PAN04 et BTN01 (six états) : validation artistique historique conservée. BTN02 normal : PENDING_HUMAN, à présenter et valider avant de produire ses états. Pas de certification BB-GFX V2 ni de qualification runtime, mobile ou accessibilité complète. La refonte d'écrans n'est pas intégrée. Aucun autre composant inventé ; l'inventaire WM-DA04.1 reste à retrouver. Les assets antérieurs à WM-DA04 et les cartes sont hors de cette archive différentielle.

Source : https://github.com/JeanLamora75/BB/tree/fb2fdab3d432a31a1949a7ef3d379e3075ea3836
