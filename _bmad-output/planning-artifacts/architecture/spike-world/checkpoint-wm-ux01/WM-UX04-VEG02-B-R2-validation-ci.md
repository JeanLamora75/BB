# WM-UX04 — VEG02-B-R2 : validation artistique et préparation qualification distante V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement VEG02-B-R2 et ses trois véritables assemblages Pillow et autorise la préparation de leur qualification distante BB-GFX V2. Référence WM-UX04-VEG02-B-R2-candidat.md, commit 3f0ca527a40600e5d76c9efae20498ed07d7a6f5. Illustration et trois assemblages APPROVED. Aucun changement artistique ou de recette. R1 conservée localement.

## Contrôle indépendant de la revue
Les deux ZIP sont intègres et leurs empreintes sont identiques aux références de la revue :
- BB-VEG02-B-R2-arborescence.zip : dd0ac01f7def2a54730aa2320a35286eadc872a20122bdb676698133190f6c4e
- BB-VEG02-B-R2-revue.zip : 2466950eb6ecf55df6e7698c8d8dfe8c3f9d064964cd470fb2b548c76804620c

Les quatre fichiers de publication sont identiques octet pour octet à ceux de l'archive de revue. Réexécution indépendante depuis le paquet extrait, avec les archives REL01, REL02, VEG01 et VEG02-A-R2 qualifiées : 13 PNG et preuves JSON identiques octet pour octet aux références. Fond A-R2 exact ff46bc04ea5f180bc912bbf89e2ab6d5f8297672ac4db6d0e81263b46dc116c8. Calques historiques vérifiés, protection totale des conifères et feuillus A-R2, eau, 35 réserves de destinations, cœurs REL01/REL02 alpha >100, zéro changement hors support alpha. Recomposition indépendante des calques conforme.

| Essai | Pixels modifiés | SHA-256 carte |
|---|---:|---|
| 140 px | 16871 | e448153e3a3929b665adc89e43338e8b5e49723b1bf4bae60ed3ea20722b4025 |
| 180 px | 26617 | 818fd6831a8ce1ac01cdb5a26b322a3a9c36dd2447bbec04b118bba3f01cced8 |
| Groupe | 52216 | 037f6e6628d79ac2b8b7ed7aacde16c91b09d0c7039c0c6996d4b685007224ec |

Centre commun (1749,799) ; groupe (1736,266) 140 px, (1749,799) 180 px, (859,1562) 100 px. Positions et tailles expérimentales, première implantation en terrain rocheux/aride, cohérence botanique non qualifiée.

## Préparation distante
Workflow .github/workflows/world-veg02-b-r2.yml, dérivé de la CI A-R2 qualifiée. Déclenchement sur publication du paquet exact sur spike/world-map-ux. Le workflow seul ne déclenche pas la CI. Aucun fichier du paquet B-R2 publié à ce stade. Entrées attendues :
- assets/world/vegetation/VEG02-B-R2.png : 44e3b81bf4e530a144c4a1532fe9fea03c0286e1f510a419f4378f66aea77e67
- scripts/world/v2/catalogues/veg02-b-r2.json : 9918c6d6c68bf9afc5f4ea9cfd056557840a80cfa967de705363eb14a50b7199
- scripts/world/v2/compose_veg02_b_r2.py : 77e4735d3996ec8050ded689eeda33ef1bedc143d0084b73ae49761069530542
- scripts/world/v2/manifests/veg02-b-r2.json : 8fe940b243219af8ff4e0ed89febcd62b83735343992f1c583d36eeb89c1366e

Résolution V2 et recomposition des sources historiques immuables, y compris A-R2 au commit 196fedb5f5508c920bc3e55b74781f539b37a78c. Qualification conditionnée à la vérification des dix PNG :
- forest-180.png : e274418dc6bbdf36ebbcc0046ad97be240646c403433acbe076421d52da4bee3
- overlay-groupe.png : c6a32b676d8ddbf3f8da8d5e740f1217f136d698e9b81d4a1ca53f3f447ba999
- overlay-180.png : ec33362b907b55be073509bccd23719869829d155e9b8a89a019c272ca5d3589
- shadow-groupe.png : 1be81e00a019b0011df3ed6ef1754c77ad02e0b66a30477e74f42752d06a9615
- land-mask.png : 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755
- shadow-180.png : 6e928f3e5b2152dcdc3e762b442f6f2dc57489179f625ead20215a8a8c33767d
- forest-groupe.png : 8ea1db8750df1b219b122064cf61e1f8c5c02d8214d0abb4a1cf5ebd7cd861d9
- forest-140.png : df532f4c1ca27c662d4661023d92dbf7a0ee18fc6f7bdc82f309ee96b8b44e7a
- shadow-140.png : a9ee1b8d60155cfe2af896c020c10013712ce087f0dcd5c27646e31b4105da1a
- overlay-140.png : 8871e4d39b1d9aafa9951b06f8fea781d48d33cb78eb9a99565878dc6c2aebf9

Non-régression de la géométrie, ressources et recettes antérieures, A-R2 inclus. Dépôt de l'artefact veg02-b-r2-v2-review. Recomposition finale locale à partir des calques CI à contrôler ensuite, fond WM-UX03 qualifié localement. Statut technique PENDING_PUBLICATION_AND_CI. Catalogue candidat conformément au contrat exploratoire. Aucun changement main, Jira ou géométrie ; aucun passage à VEG02-C. Forêts mixtes contiguës, routes, zoom et runtime restent à qualifier.
