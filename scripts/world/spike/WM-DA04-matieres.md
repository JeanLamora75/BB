# WM-DA04 — Candidats matières
Statut : validation artistique du porteur le 9 décembre 2026 (« Ok on continue » après présentation des deux matières), non intégrées au runtime. Aucun changement de W05, des cartes ou de Jira.

Source de branche : 450b0711819b4270523ad39d578e2595498d6c6e (spike/world-lab-w05). Arborescence D93, WL04-ARCHITECTURE.md §7 : assets/world/textures/.

- MAT06-tissu-eprouve.svg : trame neutre en niveaux de gris, inspirée de la bannière fournie par le porteur. Aucun pixel de la bannière incorporé ; ni plis de silhouette, ni coutures de contour.
- parchemin-eprouve.svg : candidat chaud, sans référence visuelle jointe ; identifiant MAT à confirmer.
- Deux sources autonomes, 1024 × 1024, filtres SVG procéduraux, export opaque. Pas de garantie de raccord parfait.
- Export local avec Inkscape 1.4 (e7c3feb100), contrôle des PNG avec Pillow. Il s’agit d’une création de matière source, pas d’un assemblage V2 ni d’une qualification BB-GFX. Manifeste/catalogue V2 non établis. Compatibilité UI, lisibilité, raccords et intégration à qualifier.
- Les PNG locaux ne sont pas publiés : transfert binaire direct non disponible dans le connecteur. Les SVG sont les sources sauvegardées ; aucun Base64.

Depuis la racine du dépôt, export hors runtime :
```sh
inkscape assets/world/textures/MAT06-tissu-eprouve.svg --export-filename=assets/world/textures/MAT06-tissu-eprouve.png
inkscape assets/world/textures/parchemin-eprouve.svg --export-filename=assets/world/textures/parchemin-eprouve.png
```

Empreintes SHA-256 des exports locaux (reproductibilité bit à bit selon version/environnement non garantie) :
- MAT06-tissu-eprouve.png : 9dc25abfb6bb2c0d7ac7f6ec205abae0f4972151d7292ff832cb2bcc109dc2f0
- parchemin-eprouve.png : 04ac08caf0e2c8dc90ff68f409394670b112278d5291dc0b118b50426651484a

## Contrôle de reprise — 9 décembre 2026

Contrôles locaux Pillow/NumPy des deux exports PNG, sans modification des pixels. Empreintes SHA-256 conformes aux valeurs ci-dessus. Dimensions 1024 × 1024, mode RGBA, alpha 255 partout. MAT06 : R=G=B pour chaque pixel. Parchemin : couleur chaude.

Raccords : écart moyen absolu de luminance (Rec.709 sur RGB encodé, échelle 0–255) entre bords opposés horizontal/vertical : MAT06 17,79 / 18,83 ; parchemin 20,11 / 20,12. Écart entre pixels voisins selon les mêmes axes : MAT06 10,17 / 11,46 ; parchemin 7,12 / 7,33. Les matières ne sont donc pas qualifiées pour répétition sans raccord ; privilégier un recadrage unique dans un composant.

Lisibilité exploratoire du parchemin : texte témoin #291D12, ratio calculé pixel par pixel selon luminance relative sRGB : médiane 8,13:1 ; minimum 3,02:1 ; 99,18 % des pixels atteignent 4,5:1. Pas de conformité d'accessibilité générale ; prévoir fond local régularisé sous les textes et contrôle au rendu.

Les PNG restent non publiés à distance. Ne pas assimiler validation artistique et homologation technique. Aucun nouveau composant produit : inventaire détaillé WM-DA04.1 non retrouvé dans le contexte accessible ; ordre exact des prochains assets à rétablir avant fabrication.
