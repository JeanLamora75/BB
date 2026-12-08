# H03 — Harmonisation optique des emblèmes BB

Statut : candidat à validation artistique. Archive différentielle, à superposer aux ressources R02/C02 et R03-COLLECTION. Ne remplace pas le catalogue V5.

- `assets/teams/banners/emblem-placement-h03.json` : profils des 98 emblèmes, variantes incluses.
- `scripts/teams/banners/placement_h03.py` : calcul de placement proportionnel à la masse alpha, plafonné par la largeur et la hauteur textiles.
- `scripts/teams/banners/recolor_emblems_r03.py` : ajout d'un paramètre de placement facultatif ; ancien comportement conservé par défaut.
- `scripts/teams/banners/check_h03.py` : reproduction des contrôles. Prérequis : Pillow, NumPy, SciPy ; racines des archives R03 et R02/C02 extraites.

Les PNG N02 et les masques R03 ne sont pas inclus ni modifiés. Les 10 variantes restent dans leurs chemins de sauvegarde existants. Le moteur C02 est inchangé.

Commande : `python scripts/teams/banners/check_h03.py COLLECTION_ROOT R02_C02_ROOT OUTPUT_ROOT`

Le dimensionnement repose sur la surface alpha (proxy de masse visuelle), non une mesure perceptive absolue. La cible de 8,5 % du rectangle textile et le centrage à 42 % de sa hauteur sont des choix H03 soumis à validation. Les 784 placements ont été contrôlés géométriquement et neuf cas ont fait l'objet de comparaisons rendues. Les palettes proches demeurent insuffisamment contrastées, y compris avec le liseré R03. Pas de modification GitHub ni de Portrait Lab.
