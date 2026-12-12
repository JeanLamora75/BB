# WM-UX02.1 — Clôture TER01-A-R2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

**Verdict : GO pour la matière prairie TER01-A-R2 ; WM-UX02.1 clôturée dans le périmètre exploratoire.** Validation artistique acquise par le porteur, consignée dans WM-UX02-TER01-A-R2-validation.md (commit 264c8e289c3952edc2c570226226dd4c12adff1c). Aucune validation artistique nouvelle n'est attribuée au porteur.

## Publication et provenance

- Branche : spike/world-map-ux. Commit source qualifié : 2566003dc2931ce47b49d93d85883671abb56338.
- Original artistique validé : assets/world/textures/TER01-A-R2.png (1254×1254), SHA-256 6e58d27531149f5203c236c444e3336983b1fd4b06ac0ad52eaa6ccc3ff1ea74.
- Source normalisée : assets/world/textures/TER01-A-R2-1024.png, SHA-256 7e71bb22a984f2e66ff87893a981a0ba27cd216ffb0e34275083ef3ddf159485.
- R1 (assets/world/textures/TER01-A.png) conservée, blob 25f57e4ebc103cbc7d341cd62fcc23f5cb0f1526 ; diff CI nul pour source, manifeste/catalogue R1 et arborescences portraits.
- Moteur BB-GFX V2 cartographique exploratoire, Pillow 11.3.0. Manifeste scripts/world/v2/manifests/ter01-a-r2.json ; catalogue scripts/world/v2/catalogues/ter01-a-r2.json.

## Preuves techniques vérifiées

- CI R2 [48959002482](https://github.com/JeanLamora75/BB/actions/runs/48959002482), completed/success, job 150583579949 : deux empreintes sources OK, production depuis le commit exact, conservation R1/portraits, publication de l'artefact ter01-a-r2-review (ID 16610745328).
- CI extension [48958407226](https://github.com/JeanLamora75/BB/actions/runs/48958407226), completed/success : 32 tests réussis, non-régression ciblée.
- ZIP effectivement récupéré et ouvert avec Pillow : texture.png RGBA 1024×1024, alpha min/max 255/255 ; mosaic.png RGBA 2048×2048, quatre quadrants identiques à la texture pixel par pixel.
- SHA-256 texture.png : 7e71bb22a984f2e66ff87893a981a0ba27cd216ffb0e34275083ef3ddf159485.
- SHA-256 mosaic.png : df449e59d011b8fec6967702e92a640693b90d3a3e1d7aa129e120439711eafb.
- Les deux empreintes correspondent exactement aux fichiers normalisés contrôlés avant dépôt et à composition-evidence.json. Le rendu CI a été ouvert ; la répétition de certains bouquets et variations reste perceptible, sans joint brutal dominant à l'aperçu. Métriques descriptives RGB : gauche/droite [10.1572265625,9.1376953125,7.169921875], haut/bas [9.5234375,9.0,6.068359375]. Pas de certification de raccord parfait.
- Reproduction depuis le clone contenant le commit source : python -m scripts.world.v2.ter01 produce --revision R2 --commit 2566003dc2931ce47b49d93d85883671abb56338 --output ter01-r2-review (dossier inexistant). Les sources, le code et les contrats sont conservés dans Git. L'artefact CI peut expirer ; les empreintes et cette recette sont pérennes dans le dépôt. Ne pas assimiler l'archive CI à une sauvegarde binaire permanente de tous les résultats.

## Statuts indépendants

| Axe | Statut |
|---|---|
| Technique exploratoire | CANDIDATE_COMPOSED, contrôles conformes |
| Artistique original R2 | VALIDÉ PAR LE PORTEUR |
| Publication des sources | VÉRIFIÉE |
| Compatibilité cartographique | PENDING (transitions de biomes, échelle, zoom, répétition en situation) |
| Homologation normative générale | Non prononcée |

Les champs PENDING_HUMAN et NOT_PUBLISHED du JSON produit avant revue sont conservés comme preuves historiques, et non modifiés rétroactivement. La validation humaine et le dépôt distant sont attestés par les documents et contrôles ci-dessus. La normalisation n'a pas reçu de validation artistique séparée ; elle correspond exactement à la version normalisée déjà livrée. Aucun nouveau choix graphique ni modification de main ou Jira.

Prochaine étape proposée : WM-UX02.2, TER02 — sol forestier. Respecter l'arborescence existante, la direction artistique R2, et demander validation visuelle avant les autres matières. Les transitions et la qualification en situation restent prévues à WM-UX02.3–.5.
