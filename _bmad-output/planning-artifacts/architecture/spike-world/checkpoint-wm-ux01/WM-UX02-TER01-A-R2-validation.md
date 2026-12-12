# WM-UX02.1 — Validation artistique TER01-A-R2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

## Décision du porteur

Le porteur a validé artistiquement TER01-A-R2 et sa mosaïque présentées dans la conversation (« ok je valide »). La prairie R2 est retenue comme direction artistique. Cette validation ne vaut pas homologation technique ou publication du PNG.

## Traçabilité

- R1 conservée sur spike/world-map-ux : assets/world/textures/TER01-A.png, catalogue V2 au commit a0c1801451d9c5dabd32116c6224fb7e1e851748, CI 48957549344.
- R2 : source artistique générée par IA, distincte de l'assemblage informatique. Original RGBA opaque 1254×1254, SHA-256 6e58d27531149f5203c236c444e3336983b1fd4b06ac0ad52eaa6ccc3ff1ea74. Mosaïque Pillow 2×2 réellement présentée, 2508×2508, SHA-256 fa771d91449192421aa8873a1d71893fc4848417188c3285b39750a20dae4816. Les quatre quadrants ont été vérifiés identiques à la source.
- Normalisation locale séparée après validation : LANCZOS 1024×1024, RGBA opaque, TER01-A-R2-1024.png, SHA-256 7e71bb22a984f2e66ff87893a981a0ba27cd216ffb0e34275083ef3ddf159485. Mosaïque Pillow 2048×2048, TER01-A-R2-mosaique-2048.png, SHA-256 df449e59d011b8fec6967702e92a640693b90d3a3e1d7aa129e120439711eafb. Quatre quadrants identiques à la source normalisée. Contrôle local uniquement, pas de qualification V2 depuis un commit immuable ; rendu normalisé à confirmer visuellement.
- Le connecteur ne propose pas de dépôt binaire depuis le conteneur sans transfert Base64 dans le contexte. Aucun PNG R2 distant n'est vérifié ; seule cette décision documentaire est sauvegardée. R1 n'a pas été modifiée. Le catalogue et manifeste V2 actuels ciblent TER01-A.png : versionner explicitement R2 sans écraser R1 avant production nominale de branche.

## Statuts distincts

- Artistique R2 originale : VALIDÉ PAR LE PORTEUR.
- Technique R2 : dimensions, opacité et mosaïques contrôlées localement ; qualification V2 depuis Git à faire.
- Compatibilité avec la carte et raccords en situation : à qualifier.
- Publication : décision documentaire uniquement ; PNG R2 et preuves V2 non publiés.

Prochaine action : transférer la source R2 par voie binaire autorisée sur spike/world-map-ux, référencer séparément la version normalisée et produire les preuves V2 depuis un commit exact. Ne pas modifier main, Jira ou les portraits. Ne pas engager TER02 avant résolution du dépôt, sauf arbitrage explicite du porteur.
