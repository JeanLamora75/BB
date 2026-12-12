# WM-UX04 — Clôture REL02 et ouverture VEG01

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur demande explicitement la clôture REL02 et l'ouverture exclusive de VEG01 — Massifs de conifères. REL02 clôturée dans son périmètre exploratoire : trois ressources individuelles A-R2, B-R2 et C-R2 qualifiées aux deux tailles 240 et 320 px ; paysage B à 15 placements validé et qualifié. Référence WM-UX04-REL02-paysage-R2-B-qualification-cloture.md au commit 9e095bd197bc74676e89d9d7cfe5f734e4171095, CI 49000659576 et 49000659504 réussies. Réserves conservées : fond WM-UX03 qualifié localement, routes, zooms, autres tailles, performances et runtime non qualifiés.

## VEG01-A — candidat artistique
BB-GFX V2 cartographique exploratoire, référence 9e095bd197bc74676e89d9d7cfe5f734e4171095. Référence BB-GFX-V2-REFERENCE.md consultée. Nouvelle illustration isolée de conifères avec clairières, RGBA 1254×1254, source SHA-256 1b251a905953c7dc6803896dac2e46d49e8bd3eadeb0434d45ef7e92cd5e216a. Normalisation Pillow : seuil alpha 8, mise à zéro du RGB des pixels transparents, recadrage proportionnel, Lanczos max 984 px, centrage RGBA 1024×1024, extrema alpha 0/255. Aucun nouveau paysage IA. Catalogue et manifeste veg01-a.json, nouvelle arborescence assets/world/vegetation choisie pour séparer les ressources végétales. Format cartographique exploratoire, pas d'homologation normative globale.

## Assemblages effectifs
Pillow 12.3.0/NumPy 2.3.5. Fond B paysage vallonné exact ff981fc6cdaee6da9a77a0eb28d3f953b505e6e80c0a82d3cf5c813dba680e83 ; masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; calque REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33 ; calque REL02 df2168c7b5f347bcc00697cd2393aed1382b8c7aa3ca335464f9b5fe00aaf7b4. Tous contrôlés contre les références approuvées. Deux calques indépendants (forêt, ombre de contact), adoucissement sélectif du sol herbeux en bas de silhouette, proportions conservées. Premier essai 260 px rejeté faute de placement sûr dans la bande côtière. Échelles retenues pour revue 140 et 200 px, centre commun (350,870). Groupe : (557,354) 180 px, (305,770) 140 px, (350,870) 200 px. Placements illustratifs, non données forestières réelles. Recherche sous contraintes, aucune découpe de silhouette pour adapter le placement.

| Essai | Pixels terrestres modifiés | SHA-256 calque | SHA-256 rendu |
|---|---:|---|---|
| 140 px | 10979 | e2f2d0d9470c7f00b961966a93373f9a700b90675baf4a1f33c43045a78b1fe7 | 426d8d75c3116cd7988c31b060b231d22f910cdc3f21e13802558f01349c68bd |
| 200 px | 20998 | eeeecb1be4b812f0e3e86c86a03d80975f7c676e9990243e585c081ea6eb89ea | 119a73c21e7f554ab76896794b9c9ab2e77b8c1755e29842425e993a7ece990b |
| Groupe | 50122 | 20552c286f1614c2106971e37ef6e8338a046d8533d58e14d1d97d0c1f567170 | 3e190f06168ebd8d99ccd33d9db336e3e4564f7a1a64d9f542d10478be54ae6e |

Recomposition indépendante des deux calques identique pixel par pixel ; aucun support alpha sur les eaux, les 35 réserves de destinations de 12 px, les cœurs REL01/REL02 alpha >100, aucun changement hors support alpha. Érosion terrestre 9 px pour la protection côtière. Les zones de faible alpha des reliefs peuvent se superposer. La différence chromatique des clairières vertes avec le sol forestier brun demeure visible et les répétitions de la même silhouette sont reconnaissables. Sally recommande une R2 harmonisant les lisières avec TER02-A.

## Publication
Paquet BB-VEG01-A-arborescence.zip SHA-256 4a06ca3326f9e6ef9f47018b8d8ade76f05aa8bf831d5979db5d6f3190bf8aad :
- assets/world/vegetation/VEG01-A.png : 398e978406b227aa6078eea5f0f828d9bb96b33ed5d412eed351f21c4d81936e
- scripts/world/v2/catalogues/veg01-a.json : 044b546822b0dbc023b99846e07e67d39b3ec405f09b7b143c523dee7dba3c03
- scripts/world/v2/compose_veg01_a.py : ad694c03898028fe41bcf393ec2625a0480afd8c7566a55f5f3707c91f8a5d0b
- scripts/world/v2/manifests/veg01-a.json : 2a2fcd1f59e5a1fabef037049256613722ebe941f51f36387f490b802cdcd51d

Archive BB-VEG01-A-revue.zip SHA-256 43df970f0f296e8b3048f80a9d7ed04f982a7696e52d257579c8a65cb2356c07 ; deux ZIP intègres. Reproduction locale depuis paquet extrait : python -m scripts.world.v2.compose_veg01_a --archive BB-REL02-paysage-R2-revue.zip --chain-archive BB-REL01-chain-finale-revue.zip --output veg01-a-review. Mode distant prévu : python -m scripts.world.v2.compose_veg01_a --commit SHA --output veg01-a-review, résolution V2 au commit exact et recomposition des calques REL01/REL02. Mode distant non exécuté. Seul ce rapport est publié ; PNG, script et manifeste restent dans les archives locales. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Aucun changement de main, Jira ou géométrie, aucun passage à VEG02.
