# WM-DA04 — Candidats matières
Statut : proposition artistique à valider, non intégrée au runtime. Aucun changement de W05, des cartes ou de Jira.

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
