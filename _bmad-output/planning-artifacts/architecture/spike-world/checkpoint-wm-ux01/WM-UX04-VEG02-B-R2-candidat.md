# WM-UX04 — VEG02-B-R2 : forêt de feuillus clairsemée

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur demande une deuxième passe artistique de VEG02-B. Référence immuable 5518c5eb0dc2a28ce7cef7fdb7c0f09014525cce, VEG02-A-R2 qualifiée. BB-GFX V2 cartographique exploratoire, docs/BB-GFX-V2-REFERENCE.md consultée. Nouvelle illustration isolée uniquement ; les vues de carte sont de véritables compositions Pillow. Source R2 RGBA 1254x1254 SHA-256 8413ca2ec9bd0adbfa64af2fc9f93186c6adc8cece3c050249c64354fae99409 ; R1 originale conservée localement SHA-256 ab13f560b2bf0bbbb06900f2c0c07e3490585bf574f8e412a0e68250d3f1021b. Normalisation alpha seuil 8, recadrage proportionnel Lanczos max 984 px, alpha maximal 255, RGB transparent zéro, centrage RGBA 1024x1024. Couronnes différenciées, clairières plus ouvertes, palette harmonisée visuellement avec A-R2, aucune certification colorimétrique.

Recette dérivée de compose_veg02_a_r2.py qualifiée ; protection additionnelle du support alpha complet de VEG02-A-R2. Fond recomposé depuis les archives immuables et vérifié SHA-256 ff46bc04ea5f180bc912bbf89e2ab6d5f8297672ac4db6d0e81263b46dc116c8. Calque A-R2 groupe 3a6756a72f0f9b6228615e32c28790aa9bab738870edf411b29ba4a56e7d84be ; source commit 196fedb5f5508c920bc3e55b74781f539b37a78c. Pillow 12.3.0/NumPy 2.3.5. Zéro support sur eau (masque terrestre), 35 réserves de destinations, cœurs REL01/REL02 alpha >100, conifères VEG01 et feuillus A-R2. Zéro modification hors support alpha. Recomposition indépendante forêt/ombre identique. Centre commun (1749,799) ; groupe (1736,266) 140 px, (1749,799) 180 px, (859,1562) 100 px. Premier emplacement rejeté sous contraintes ; premier groupe conforme mais trop rapproché, remplacé par trois implantations distinctes. Choix de positions et tailles expérimentaux. La première implantation du groupe se trouve sur terrain rocheux/aride, cohérence botanique non qualifiée ; il s'agit d'un essai de rendu, pas d'une implantation définitive.

| Essai | Pixels modifiés | SHA-256 rendu | SHA-256 composite |
|---|---:|---|---|
| 140 px | 16871 | e448153e3a3929b665adc89e43338e8b5e49723b1bf4bae60ed3ea20722b4025 | 8871e4d39b1d9aafa9951b06f8fea781d48d33cb78eb9a99565878dc6c2aebf9 |
| 180 px | 26617 | 818fd6831a8ce1ac01cdb5a26b322a3a9c36dd2447bbec04b118bba3f01cced8 | ec33362b907b55be073509bccd23719869829d155e9b8a89a019c272ca5d3589 |
| Groupe | 52216 | 037f6e6628d79ac2b8b7ed7aacde16c91b09d0c7039c0c6996d4b685007224ec | c6a32b676d8ddbf3f8da8d5e740f1217f136d698e9b81d4a1ca53f3f447ba999 |

Paquet local BB-VEG02-B-R2-arborescence.zip SHA-256 dd0ac01f7def2a54730aa2320a35286eadc872a20122bdb676698133190f6c4e :
- assets/world/vegetation/VEG02-B-R2.png : 44e3b81bf4e530a144c4a1532fe9fea03c0286e1f510a419f4378f66aea77e67
- scripts/world/v2/compose_veg02_b_r2.py : 77e4735d3996ec8050ded689eeda33ef1bedc143d0084b73ae49761069530542
- scripts/world/v2/catalogues/veg02-b-r2.json : 9918c6d6c68bf9afc5f4ea9cfd056557840a80cfa967de705363eb14a50b7199
- scripts/world/v2/manifests/veg02-b-r2.json : 8fe940b243219af8ff4e0ed89febcd62b83735343992f1c583d36eeb89c1366e

Archive BB-VEG02-B-R2-revue.zip SHA-256 2466950eb6ecf55df6e7698c8d8dfe8c3f9d064964cd470fb2b548c76804620c. ZIP intègres. Reproduction locale depuis paquet extrait : python -m scripts.world.v2.compose_veg02_b_r2 --archive BB-REL02-paysage-R2-revue.zip --chain-archive BB-REL01-chain-finale-revue.zip --conifer-archive veg01-forest-abc-r2-v2-review.zip --dense-archive veg02-a-r2-v2-review.zip --output nouvelle-revue (adapter chemins). Mode distant prévu --commit SHA --output revue-ci, non exécuté. Seul ce rapport publié. Ressource, catalogue, manifeste et script candidats locaux. Statuts PENDING_HUMAN et LOCAL_CANDIDATE. Qualification distante, forêts mixtes contiguës, routes, zoom et runtime restent à faire. Aucune modification main, Jira ou géométrie, aucun passage VEG02-C.
