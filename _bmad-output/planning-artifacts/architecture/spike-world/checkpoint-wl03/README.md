# WL03 — Livraison intermédiaire B08

B01–B08 validées par le porteur dans le cadre du spike ; six corrections R1 validées. WL03.5c non commencée. Architecture proposée dans la consultation Winston, compatible avec la séparation assets/scripts/preuves utilisée par BB, non homologuée par une revue indépendante.

- `assets/world/` : 32 originaux et six dérivés R1. Ne jamais écraser les originaux.
- `scripts/world/catalogues/wl03.json` : catalogue de livraison (pas un schéma BB-GFX V2 certifié). Les champs preferred désignent les versions à utiliser pour la suite.
- `scripts/world/spike/historical/` : scripts historiques inchangés, avec chemins absolus historiques ; le lanceur replay.py les adapte dans un dossier de travail isolé.
- `_bmad-output/test-artifacts/world/wl03/` : cartes V3 validées et preuves historiques. Les V3 ont utilisé les originaux, pas les R1.
- Le SVG régional et le CSV sont des copies de travail, pas des remplacements de W05/WL02. Le maître reste sur la branche spike/world-lab-w05 au commit 4fdc0dea347963b810c256acf9357074cbc74398, blob bfbb99474943bd144cf90d0a69814dfd9a62683f.

## Reprise fonctionnelle
12 régions, 222 surfaces, 50 destinations. Monde sans villes ni frontières internes des États ; régions avec frontières et destinations directement accessibles. 4 niveaux de zoom, étiquettes progressives, regroupement des conflits résiduels, liste facultative, panneaux adaptatifs. Prévention DENS10 : réexaminer les destinations trop proches avant extension, sans suppression actuelle. B06-V3 et B07-V3 validées. Prochaine action après contrôle de la publication : WL03.5c, généraliser aux 11 autres régions sans modifier la géographie.

## Limites
Pas de certification BB-GFX V2, pas de test runtime ou mobile interactif, reliefs décoratifs indicatifs. Raccords R1 identiques aux bords mais motifs répétitifs possibles. Aucun changement de registre portraits, CI, Jira ou moteur.
