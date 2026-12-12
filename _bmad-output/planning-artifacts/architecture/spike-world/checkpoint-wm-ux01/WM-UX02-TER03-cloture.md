# WM-UX02.2 — Clôture TER03-A (terrain rocheux)

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

**GO pour TER03-A : matière rocheuse validée et qualifiée dans le périmètre exploratoire.** Le porteur a explicitement validé la source et la véritable mosaïque Pillow ; validation sauvegardée au commit d0ecf11226ff7ad0a383423451009b473d3ea732 (WM-UX02-TER03-A-validation.md).

## Publication et provenance

- Branche spike/world-map-ux ; commit source qualifié d503d0fad8b1ae0013894cdb507d87dcd38d8a7b.
- Original assets/world/textures/TER03-A.png, SHA-256 f419fc063af02c431acd9c69b5be653596d0d3b2174111da0bd7615148b79ad9 ; blob 219936d5f03b1d649d36ff39ac82ff6f66f1a2a9.
- Source normalisée assets/world/textures/TER03-A-1024.png, SHA-256 fa6b7585196211a71b07662e09c0ef2f35bab681e9ce3a0d82e31a07d1a72a13 ; blob 8c838a0135347e765596300570d919ae08cbbcea.
- BB-GFX V2 cartographique exploratoire, Pillow 11.3.0 ; manifeste scripts/world/v2/manifests/ter03-a.json ; catalogue scripts/world/v2/catalogues/ter03-a.json.

## Preuves vérifiées

- CI TER03 [48961133190](https://github.com/JeanLamora75/BB/actions/runs/48961133190) : completed/success, job 150590363604, toutes étapes réussies, contrôle des deux empreintes sources, composition depuis le commit exact, préservation de TER01, TER02 et des portraits, artefact ter03-a-review ID 16610848805.
- CI non-régression [48960543741](https://github.com/JeanLamora75/BB/actions/runs/48960543741) : completed/success ; 34 tests réussis, non-régression ciblée.
- ZIP récupéré et vérifié : intégrité ZIP, texture.png RGBA 1024×1024, mosaic.png RGBA 2048×2048 ; alpha min/max 255/255 pour les deux. Les quatre quadrants sont identiques pixel par pixel à la texture normalisée.
- SHA-256 de la texture et de la mosaïque contrôlés indépendamment contre composition-evidence.json et la validation antérieure. Mosaïque : ab5370f75f9083498499c8b576ed7fda3de9f33eaae9e40740ee274d14d69928, exactement celle validée par le porteur.
- Écarts moyens absolus RGB gauche/droite [20.11328125,18.3720703125,14.841796875], haut/bas [21.3740234375,19.064453125,14.3837890625]. Aperçu CI inspecté : répétition des grandes plaques et raccords perceptibles. Pas de certification de raccord invisible ; traitement à prévoir lors de la composition paysagère.
- Reproduction : python -m scripts.world.v2.ter01 produce --revision TER03-A --commit d503d0fad8b1ae0013894cdb507d87dcd38d8a7b --output ter03-a-review (dossier inexistant). Les sources, le code, les contrats et empreintes sont conservés dans Git ; le ZIP CI peut expirer.

## Statuts distincts

| Axe | Statut |
|---|---|
| Technique exploratoire | CANDIDATE_COMPOSED, conforme |
| Artistique source et mosaïque | VALIDÉ PAR LE PORTEUR |
| Publication des sources | VÉRIFIÉE |
| Compatibilité cartographique | PENDING |
| Homologation normative générale | Non prononcée |

Les champs historiques PENDING_HUMAN et NOT_PUBLISHED du JSON de composition restent inchangés. TER01, TER02 et TER03 sont clôturés comme matières individuelles. Raccords, transitions, échelles et performances en situation restent à qualifier. Aucun changement de main ou Jira dans cette clôture.

Prochaine matière proposée : TER04 — terrain aride, même direction artistique et arborescence. Validation humaine du véritable assemblage avant toute clôture.
