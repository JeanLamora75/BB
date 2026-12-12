# WM-UX04 — REL02-C-R2 : validation artistique et préparation CI V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement REL02-C-R2 et ses assemblages Pillow à 240 et 320 pixels. Accord artistique enregistré, exclusivement pour ce candidat. Référence : WM-UX04-REL02-C-R2-candidat.md (da2b18a587ff7793edf2f6c0f8ebfce103c0e155). Centre expérimental (867,1124), sans changement géographique.

## Contrôles indépendants
ZIP BB-REL02-C-R2-arborescence.zip SHA-256 80f6d3da83e16c4b523773e447de7c9aebba9d1ccb044a3b53a68cd602cc9eeb et BB-REL02-C-R2-revue.zip SHA-256 69267b20080ed1648062a7ae6f9a628995b194d9649200c31b5fa50153b7eaf4 : intégrité ZIP et empreintes conformes. Les trois empreintes de provenance du manifeste (source R1, source R2, parent normalisé R1) correspondent aux fichiers de revue. PNG RGBA 1024×1024, alpha extrema 0/255. Recomposition indépendante sur chain-final.png exact (SHA-256 c4722e696d891ccb7e6e88d54ea65081c9fc8ee3a89112d4e2b051fad8af3ce2), masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755, calque REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33 : identité RGBA pixel par pixel pour les deux assemblages validés ; 16651 et 28066 pixels terrestres modifiés. Zéro support alpha sur l'eau, les 35 réserves de destinations (12 px) ou les reliefs montagneux alpha >100. Zéro modification hors support alpha. Les ombres faibles REL01 restent potentiellement superposables.

## Qualification distante préparée
Au HEAD da2b18a587ff7793edf2f6c0f8ebfce103c0e155, les quatre fichiers C-R2 sont absents ; A-R2 et B-R2 sont présents et préservés. Publication du ZIP original requise. Empreintes attendues :

- assets/world/hills/REL02-C-R2.png : 0447ccd2ed565e899aac47a9981a13869e4b243a885250ee90fcf2adea59ebd2
- scripts/world/v2/compose_rel02_c_r2.py : 304deb25fba87fb2f056efcfdabd7452ec78df09319d5d5cb3dfc48c19066281
- scripts/world/v2/manifests/rel02-c-r2.json : e3e2747fde8ccf1138d3f8294cf9a94a26676f4109b7c4cddbf6de893b71efdf
- scripts/world/v2/catalogues/rel02-c-r2.json : 746d5c1e25e4300afcbf110439a0df3091d85ef56af6c66f093e0ae549e436dd

Workflow .github/workflows/world-rel02-c-r2.yml dérivé de la qualification réussie B-R2. Déclenchement sur push des quatre fichiers ou dispatch autorisé limité à cette branche. Le workflow ne se déclenche pas sur sa seule création afin d'éviter une CI en échec avant publication ; tant que le paquet est absent, ne pas lancer de qualification manuelle. Contrôles des quatre empreintes, résolution V2 au commit exact, recomposition de REL01, contrôle des deux calques (240 : 818ee6c553e33c66c693ea11d4e65399bd1d7381c3dee131cf538622e507e851 ; 320 : 613e628c8dfa8beda452bf35407ccbaaff27d6484bea5046aa36f2a918c58bd7), masque, géométrie, protection des ressources et recettes A/B et REL01. Rendus locaux approuvés : 59e1f55396a5914a938e259ff937d0b5e46a3bc9d5181fd59e220d240b7c65df et 5514160db998a938bbff3fce4e117db8aa8f2803d23fe13bd5f725d2462607f6.

Statuts : artistique APPROVED, technique PENDING_PUBLICATION_AND_CI. La qualification spécifique du calque ne vaut pas qualification du fond WM-UX03, des groupes de collines, des routes, du runtime, des zooms ou des performances. Aucun passage à REL02.3, aucun changement main, Jira ou géométrie.
