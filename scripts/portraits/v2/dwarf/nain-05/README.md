# NAIN-05 — Colorations des Nains masculins

Source : `ecf3211086392974b1ed693311fb6c52ed882229`. Qualification exploratoire en contexte, en attente de validation artistique. Les 388 essais utilisent les fonctions `palette.recolor` et `lab_chromatic.tint` et les palettes versionnées du dépôt (leurs blobs Git sont vérifiés). Les règles de NAIN-03D et NAIN-04D sont reprises, sans modifier les calques ou les masques.

Depuis la racine d’un clone contenant le commit source et les fichiers de ce lot, avec les dépendances Pillow et NumPy installées :

```bash
python scripts/portraits/v2/dwarf/nain-05/verify.py . output/nain-05
```

Le script utilise une police DejaVu Sans à son emplacement Linux standard pour les planches. `essais.csv` contient les empreintes des pixels RGBA des 388 portraits et les mesures de changement. Chaque essai colore une seule famille dans un contexte facial déterminé ; ce n’est pas une matrice exhaustive des couleurs combinées, ni une homologation normative V2. Les fonctions et palettes existantes ont elles-mêmes un statut candidat. Le registre autoréférent NAIN-02H reste exclu, comme dans NAIN-03D et NAIN-04D.

Les planches montrent tous les essais sous forme de vignettes de portraits, avec des détails à résolution native pour les yeux et sourcils. La validation artistique des couleurs reste à obtenir. Aucun fichier existant du dépôt n’est remplacé par ce lot.
