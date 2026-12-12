# WM-UX02.2 — TER04-A : validation artistique et préparation V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide la livraison TER04-A (« Ok je valide ») après production de la texture et de sa mosaïque Pillow. Direction Living Fantasy Atlas, continuité de TER01-A-R2, TER02-A et TER03-A : terre ocre sèche, fissures, graviers, touffes de végétation. Source artistique générée par IA, distincte de l'assemblage.

- Original RGBA opaque 1254×1254 : assets/world/textures/TER04-A.png ; SHA-256 511ec6ae09b1ca969039907dfd171c25f219ae64b8e0fb3d95b7168c650adbca.
- Normalisation LANCZOS RGBA opaque 1024×1024 : assets/world/textures/TER04-A-1024.png ; SHA-256 5dff52c66992411c9e112aeacebfc178f046dffa5a5f466099e57d49642fa05a.
- Mosaïque réelle locale Pillow 2048×2048 ; quatre quadrants contrôlés identiques pixel par pixel ; SHA-256 6aea58fbada246666cbaaa895847c9bc7d8d9ff37bd10512ecdff9d5d7fb47c4.
- Écarts moyens absolus RGB gauche/droite [17.7919921875,17.138671875,13.1552734375], haut/bas [17.7607421875,17.19140625,12.4423828125]. Pas de certification de raccord invisible. Pas de résolution Git V2 pour le rendu local.

Archive BB-TER04-A-arborescence.zip : intégrité ZIP et empreintes vérifiées ; deux PNG et contrats JSON identiques aux contrats publiés. Extraire à la racine du clone BB sur spike/world-map-ux, puis publier les deux PNG. Les contrats sont déjà présents sur la branche. Le workflow world-ter04-a-review.yml vérifie les empreintes, compose depuis un commit exact, protège les trois matières précédentes et les portraits, publie ter04-a-review.

Commande : python -m scripts.world.v2.ter01 produce --revision TER04-A --commit SHA_COMPLET --output ter04-a-review

Statuts distincts : artistique validé ; assemblage local vérifié ; publication PNG et production V2 distante en attente. Extension limitée au contrat TER04-A ; tests de non-régression à vérifier. Aucun changement de main ou Jira. Transitions entre matières et qualification en situation hors périmètre.
