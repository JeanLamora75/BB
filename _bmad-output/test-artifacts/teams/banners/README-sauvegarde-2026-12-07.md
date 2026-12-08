# BB — Sauvegarde bannières du 7 décembre 2026

À extraire à la racine du dépôt BB sur la branche `spike/team-banners`. Ne pas créer un dossier enveloppe. Aucun fichier GitHub n'a été modifié.

## Contenu
- `assets/teams/banners/shapes/b01` à `b08` : sources, détourages, H02, N02 et les six calques R02 (80 PNG, dont 48 calques de rendu).
- `assets/teams/banners/motifs/m01.json` à `m10.json` : définitions C02.
- `assets/teams/banners/emblems/e001` à `e088` : source.png et cutout.png D02 (176 PNG).
- `_bmad-output/test-artifacts/teams/banners/variants/p06/e049` à `e058` : dix variantes, source et cutout (20 PNG). Aucun écrasement des originaux P04.
- `scripts/teams/banners/motifs.py` : moteur C02 ; `emblems.py` : prototype EP02 (monochrome, à adapter).
- Preuves : 6 planches originales et 6 sources peintes exactes, rapports et contrôles validés, prototype EP02 isolé dans `pilot/ep02`, scripts locaux de détourage dans `reproduction` (chemins locaux historiques, non portables).

## Statut et précautions
Les six lots D02 ont été validés artistiquement par l'utilisateur dans la conversation. Les rapports originaux sont conservés sans réécriture, même quand ils indiquent encore candidate. Le manifeste enregistre les validations ultérieures et les empreintes des fichiers. Les 98 détourages ont été vérifiés contre leurs sources peintes exactes (RGB identiques, alpha non vide). Les variantes et E087/E088 restent à réconcilier dans le catalogue. `cutout.png` ne doit pas être renommé en `emblem.png` avant la neutralisation et les masques de recoloration.

Le README et le catalogue existants de GitHub ne sont pas remplacés par cette archive : ils contiennent déjà l'architecture et les validations R02/C02, mais leur inventaire des emblèmes est antérieur à D02. Le manifeste fournit les données nécessaires pour les actualiser sans écraser leurs autres champs. Les prototypes rejetés et les passes remplacées ne sont pas copiés dans les chemins de production. L'onglet Portrait Lab n'est pas livré.

Contrat : https://github.com/JeanLamora75/BB/blob/spike/team-banners/assets/teams/banners/README.md
