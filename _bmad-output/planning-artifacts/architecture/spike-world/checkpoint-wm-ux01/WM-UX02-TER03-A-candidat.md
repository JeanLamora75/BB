# WM-UX02.2 — TER03-A : candidat terrain rocheux

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Candidat artistique en attente de validation humaine. Direction Living Fantasy Atlas, continuité de TER01-A-R2 et TER02-A : pierres patinées, fissures, graviers, terre, lichens et végétation basse ; pas de montagne ni de construction. Source artistique générée par IA, distincte de l'assemblage.

- Original RGBA opaque 1254×1254 : assets/world/textures/TER03-A.png ; SHA-256 f419fc063af02c431acd9c69b5be653596d0d3b2174111da0bd7615148b79ad9.
- Normalisation LANCZOS RGBA opaque 1024×1024 : assets/world/textures/TER03-A-1024.png ; SHA-256 fa6b7585196211a71b07662e09c0ef2f35bab681e9ce3a0d82e31a07d1a72a13.
- Mosaïque réelle locale Pillow 2048×2048, même algorithme que assemble() V2, quatre quadrants identiques pixel par pixel ; SHA-256 ab5370f75f9083498499c8b576ed7fda3de9f33eaae9e40740ee274d14d69928. Pas d'exécution de la résolution Git V2 pour ce candidat local.
- Écarts moyens absolus RGB gauche/droite [20.11328125,18.3720703125,14.841796875], haut/bas [21.3740234375,19.064453125,14.3837890625]. Répétition des grandes plaques perceptible ; raccords non certifiés invisibles. Validation en situation à réaliser.

Dépôt : extraire BB-TER03-A-arborescence.zip à la racine du clone BB, sur spike/world-map-ux, puis publier les deux PNG exacts après validation artistique. Pas d'écrasement TER01 ou TER02. Le workflow world-ter03-a-review.yml vérifie les empreintes des sources, compose depuis un commit exact, vérifie la conservation des matières précédentes et des portraits, publie l'artefact ter03-a-review. Manifeste scripts/world/v2/manifests/ter03-a.json ; catalogue scripts/world/v2/catalogues/ter03-a.json.

Commande : python -m scripts.world.v2.ter01 produce --revision TER03-A --commit SHA_COMPLET --output ter03-a-review

Statuts distincts : artistique PENDING_HUMAN, assemblage local vérifié, production V2 distante et publication des PNG en attente. Extension limitée au nouveau contrat TER03-A. Aucune modification main, Jira ou moteur portrait. Pas de TER04 avant clôture ou arbitrage explicite.
