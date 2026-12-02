# BB-COLOR V3 — Prototype de synchronisation

Statut : prototype V3 validé artistiquement par le porteur du projet le 2 décembre 2026. Homologation technique complète et intégration au jeu encore ouvertes. Archive cumulative V2 et V3, sans remplacement des calques originaux.

La couleur des sourcils et la future couleur de pilosité héritent par défaut de celle des cheveux. Une valeur explicite permet de les dissocier. La pilosité n'est pas encore recolorée.

160 tests de calques sourcils, 208 assemblages synchronisés avec S01/E01/N01/B10, 6 exemples indépendants. Les huit masques existants sont recopiés dans color-candidates ; S07 et S10 utilisent le support alpha à titre exploratoire. Les dix paires ne recouvrent aucun pixel opaque de E01 dans leur position source. Pas de validation exhaustive avec les onze regards. La protection sémantique de la peau, le poivre et sel, les accessoires et l'intégration jeu restent à homologuer.

Depuis la racine du dépôt, avec Python, Pillow et NumPy installés (sans uv) :

```
python scripts/portraits/color/synchronize.py --assets assets/portraits/species/human/male --faces assets/portraits/species/human/male --masks assets/portraits/species/human/male/masks/hair/color-candidates --out color-sync-output
```

Décompresser à la racine de la branche docs/spike-portraits-architecture. Vérifier les fichiers, commit et push. Le manifeste couvre tous les fichiers de cette archive sauf lui-même. Les audits V2 et V3 sont conservés séparément.

## Clôture de la sauvegarde V3

Cette archive finale de sauvegarde remplace les ZIP prototypes V2 et V3. Les masques restent dans color-candidates : la validation artistique ne constitue pas une homologation technique exhaustive. Après publication, contrôler les empreintes des fichiers GitHub contre le manifeste. Aucun calque original ni gabarit n’est remplacé.
