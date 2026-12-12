# WM-UX02.2 — Clôture TER04-A (terrain aride)

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

**GO pour TER04-A : matière aride validée et qualifiée dans le périmètre exploratoire.** Validation artistique du porteur (« Ok je valide »), consignée dans WM-UX02-TER04-A-validation.md au commit 94ffec77ed0d40e6b04bd4928c72ed3d2135ec5c.

## Publication et provenance

- Branche spike/world-map-ux ; commit source qualifié 9ac8e96410291700441e5d3417114ef4a331af71.
- Original assets/world/textures/TER04-A.png, SHA-256 511ec6ae09b1ca969039907dfd171c25f219ae64b8e0fb3d95b7168c650adbca ; blob 7b145a776988c1cffbfdef5e6c5f4cbcf4b48bff.
- Source normalisée assets/world/textures/TER04-A-1024.png, SHA-256 5dff52c66992411c9e112aeacebfc178f046dffa5a5f466099e57d49642fa05a ; blob bb984a22cbf65cb7ad5287d4c26bf2fb21d83533.
- BB-GFX V2 cartographique exploratoire, Pillow 11.3.0 ; manifeste scripts/world/v2/manifests/ter04-a.json ; catalogue scripts/world/v2/catalogues/ter04-a.json.

## Preuves vérifiées

- CI TER04 [48962022868](https://github.com/JeanLamora75/BB/actions/runs/48962022868) : completed/success, job 150593194225 ; empreintes des deux sources conformes, production depuis le commit exact, préservation de TER01–TER03 et des portraits, artefact ter04-a-review ID 16611801663.
- CI non-régression [48961875198](https://github.com/JeanLamora75/BB/actions/runs/48961875198) : completed/success ; 35 tests réussis, non-régression ciblée.
- ZIP récupéré et vérifié indépendamment : intégrité ZIP, texture.png RGBA 1024×1024, mosaic.png RGBA 2048×2048 ; alpha min/max 255/255 pour les deux. Quatre quadrants identiques pixel par pixel à la texture normalisée.
- SHA-256 texture.png : 5dff52c66992411c9e112aeacebfc178f046dffa5a5f466099e57d49642fa05a. SHA-256 mosaic.png : 6aea58fbada246666cbaaa895847c9bc7d8d9ff37bd10512ecdff9d5d7fb47c4. Les deux concordent avec les preuves CI et les empreintes consignées avant dépôt. La mosaïque est identique à la référence locale de la livraison validée.
- Écarts moyens absolus RGB gauche/droite [17.7919921875,17.138671875,13.1552734375], haut/bas [17.7607421875,17.19140625,12.4423828125]. Aperçu CI inspecté : répétition des touffes et motifs du terrain perceptible, raccords non certifiés invisibles. À traiter en composition paysagère.
- Reproduction : python -m scripts.world.v2.ter01 produce --revision TER04-A --commit 9ac8e96410291700441e5d3417114ef4a331af71 --output ter04-a-review (dossier inexistant). Les sources, le code, les contrats et empreintes sont conservés dans Git ; le ZIP CI peut expirer.

## Statuts distincts

| Axe | Statut |
|---|---|
| Technique exploratoire | CANDIDATE_COMPOSED, conforme |
| Artistique livraison TER04-A | VALIDÉ PAR LE PORTEUR |
| Publication des sources | VÉRIFIÉE |
| Compatibilité cartographique | PENDING |
| Homologation normative générale | Non prononcée |

Les champs historiques PENDING_HUMAN et NOT_PUBLISHED du JSON de composition restent inchangés. TER01–TER04 sont clôturés comme matières individuelles. Les quatre matières initiales sont disponibles ; WM-UX02.3 (assemblage et transitions) reste à engager après accord du porteur. Raccords, transitions, échelles et performances en situation restent à qualifier. Aucun changement de main ou Jira dans cette clôture.
