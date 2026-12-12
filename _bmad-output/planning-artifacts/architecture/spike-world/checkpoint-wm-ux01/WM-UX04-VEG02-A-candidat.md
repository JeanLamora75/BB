# WM-UX04 — VEG02-A : massif dense de feuillus

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Clôture VEG01 et ouverture exclusive VEG02 enregistrées au commit 047be52de21628ba7ce47c32aeab1486ff50a250. Le porteur demande un premier massif dense de feuillus, majestueux, couronnes variées et lisières naturelles. BB-GFX V2 cartographique exploratoire, référence c96fd1012a70b2c11381ca7e330d0ad181121976 ; BB-GFX-V2-REFERENCE.md consultée. Nouvelle illustration isolée RGBA 1254×1254, SHA-256 2bb3871bc2bbb262d7f4f640930472965a486e0eecd813b01da8418a3e8d1843. Normalisation Pillow : seuil alpha 8, RGB transparent remis à zéro, recadrage proportionnel Lanczos max 984 px, centrage RGBA 1024×1024, extrema alpha 0/255. Aucun paysage de substitution généré.

## Assemblages effectifs

Pillow 12.3.0/NumPy 2.3.5. Recette dérivée de VEG01-C-R2 qualifiée, avec protection supplémentaire de tout le support alpha du composite conifères VEG01. Fond forestier exact 1fea8f79cc88127b9e394b29aefc319b6d472bf9156e87b1c98835a1f5ba656d, composite VEG01 d374c53429555e863c1d2370c8d62f779a9ccb5708845ccf78013b2cd63771d3, masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; calques REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33 et REL02 df2168c7b5f347bcc00697cd2393aed1382b8c7aa3ca335464f9b5fe00aaf7b4. Empreintes contrôlées. Deux calques forêt et ombre ; recomposition indépendante identique RGBA pixel par pixel sur le fond VEG01 approuvé. Zéro support alpha sur eau, 35 réserves de destinations de 12 px, cœurs REL01/REL02 alpha >100 et support alpha VEG01 entier ; zéro changement hors support. Les ombres faibles des reliefs peuvent se superposer.

| Essai | Pixels modifiés | SHA-256 calque composite | SHA-256 rendu |
|---|---:|---|---|
| 140 px | 15969 | e927a44eca918527a65d3da66abd8496f3fb4166353de06d9250525f395f050e | 400d4250897ae2013112b51875f73d1d64c897802241e52a46bc1532aa31f63f |
| 180 px | 24876 | 90632875c4ac6cea9e63ed6a2085e804fe3ad610bb002c307d2659ae2e7ae4e2 | e702bf406b4ba1f5fe9bc0ace2a4bab1d8537739b1c2b7cbf2d6183e4f202410 |
| Groupe | 46974 | 436cdee26ff6cacc2647ec82ab48f574141dafd4bb069f9edc6d26acb13cc138 | a4b70cdbabb5f6b6b24a433b4e0b1b22162775ab18850224b8269315e78751fe |

Centre commun (1360,130). Groupe (1360,130) 180 px, (1600,940) 140 px, (1048,1370) 80 px. Deux tentatives initiales incompatibles rejetées, centres déplacés et massif sud réduit plutôt que dégrader les protections. Les positions et échelles sont illustratives, non une carte botanique. Comparatif même cadrage, agrandissement 1,5× ; détails du groupe à résolution native. Couronnes différenciées des conifères, dominante jaune-verte encore marquée, silhouette répétitive faute de variantes. Aucune qualification de forêt mixte contiguë, routes, autres zooms, runtime ou performances.

## Publication

Paquet BB-VEG02-A-arborescence.zip SHA-256 3baeaf5c742d158681da984ca175af67e918b4f9713d8a985ff236f0a9d96443 :
- assets/world/vegetation/VEG02-A.png : ff1a7693c5ad5bdd3de55c1d976720ba5ee95ec0f8a00c3d2cc5acd38af584dd
- scripts/world/v2/catalogues/veg02-a.json : 61da810ed7239ce78385b15a1ee664e75367b6b90ae2996442d7a2d9a1f14be6
- scripts/world/v2/compose_veg02_a.py : a5cd5cc7095aa8f3420c5ae962c05a07a055fa204ce873ae1f19cf4b89a8d3f5
- scripts/world/v2/manifests/veg02-a.json : 008a884e50772d5a75b364aca8433a5a0ee66cd8ab7648c4e214c8454547bc03

Archive BB-VEG02-A-revue.zip SHA-256 7ebceada3e3a8f23c4c05334fd0cc3fb0794a39e0592f15fc1b1fc973e4dd090 ; deux ZIP intègres. Reproduction locale depuis publication extraite : python -m scripts.world.v2.compose_veg02_a --archive BB-REL02-paysage-R2-revue.zip --chain-archive BB-REL01-chain-finale-revue.zip --conifer-archive veg01-forest-abc-r2-v2-review.zip --output revue-nouvelle (chemins à adapter). Mode distant prévu : python -m scripts.world.v2.compose_veg02_a --commit SHA --output veg02-a-review ; résolution immuable V2 et recomposition REL01/REL02/VEG01, non exécutées pour cette nouvelle ressource. Fond WM-UX03 qualifié localement. Seul ce rapport publié ; paquet candidat local. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Aucune modification main, Jira ou géométrie, aucun passage à VEG02-B.
