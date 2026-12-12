# WM-UX04 — Clôture REL01 et ouverture REL02.1

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement la chaîne finale A-B-C et demande la clôture REL01, puis choisit REL02.1 — Colline majeure. REL01 clôturé dans son périmètre exploratoire : trois ressources individuelles et calque de chaîne qualifiés, CI 48985798193 et non-régression 48985798185 réussies. Référence WM-UX04-REL01-chain-finale-qualification.md (6bcc1f349c09bfd0f2064dd6226985c08e51e770). Réserves conservées : fond WM-UX03 eaux intérieures R2 qualifié localement ; réseau routier, zoom, runtime et performances non qualifiés. Pas d'homologation altimétrique.

## REL02-A — Candidat local

Illustration isolée générée RGBA 1254×1254, SHA-256 96cdee0701e07abbd9e1b99d859bab28775ce69ea372fa2789e5535176daba15 ; normalisation Pillow : suppression alpha <=8, recadrage proportionnel, Lanczos max 984 px, centrage RGBA 1024×1024, extrema alpha 0/255. Aucun paysage de substitution généré. Relief arrondi, pentes herbeuses, affleurements rocheux, sans bosquets ni neige ; palette et éclairage choisis pour s'accorder à REL01. Format cartographique exploratoire, non homologation générale des contrats portraits.

BB-GFX V2 cartographique exploratoire : recette dérivée de REL01-C-R2 qualifié ; résolution distante prévue par _resource, _blob, _json_blob après publication. Source géométrique 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad. Fond exact chain-final.png de l'archive REL01 validée SHA-256 c4722e696d891ccb7e6e88d54ea65081c9fc8ee3a89112d4e2b051fad8af3ce2 ; masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; calque montagne 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33. Revue locale Pillow 12.3.0 NumPy 2.3.5, centre (870,1100), tailles 240 et 320 px, proportions conservées, adoucissement des pentes basses et ombre de contact atténuée. Choix de tailles et de position illustratifs. Recomposition indépendante identique pixel par pixel, zéro pixel d'eau, hors support alpha, dans les 35 réserves de destination (12 px) ou dans les zones du calque montagne alpha >100 modifié. Pas de test des tracés de routes.

| Largeur | Pixels terrestres modifiés | SHA-256 calque | SHA-256 rendu |
|---|---:|---|---|
| 240 | 19059 | 25f253151100c1bf152eeee84c2486c88b4bc966ddc4798e6eb4658305e81691 | 241b05bd39c82f5ae15298e476fa0a3b900429ba201308f560a24214c6e50f3d |
| 320 | 31768 | 5e54dcbd9acfa192fe66be3c12c626de10c5fcef4a3f70fd8cf6e45e0741d059 | dad15806090288071678c8fe8834d0097b032755b5ce4eb03aa261a899d6020e |

Revue : relief bien distinct des massifs, intégration douce, teinte légèrement plus dorée que la prairie. Préférence expérimentale 320 px pour colline majeure, 240 px pour relief secondaire ; choix à valider par le porteur. Aucun engagement REL02.2.

## Publication

Paquet local BB-REL02-A-arborescence.zip (SHA-256 4ae23b04f21cff7d091729e7c89045dfb77febc27f0e9cb81a2431c99dfc1a1c) :
- assets/world/hills/REL02-A.png : 9fd03b67f358e3565692c9adf7470a454964024697fbd51e56d584ca19aaa77d
- scripts/world/v2/catalogues/rel02-a.json : 34ec2fdb02fc1a309b15399227b320f9c1da06e35a329eccde4d3aba5f91a7e5
- scripts/world/v2/compose_rel02_a.py : 382edd1031f2b26b2a5113dd5feb8fa369e5df563921b426a33d3a3b1c17f2f4
- scripts/world/v2/manifests/rel02-a.json : f863bfe7efa3512586eee9ec1a08688209566d2d5447735a6c77fa20f050cecb

Archive de revue BB-REL02-A-revue.zip SHA-256 b3acf61541699ba90932031383c6d0ead9404075bd4b4d38db01b93d3e9c18f9. ZIP intègres. Nouvelle arborescence hills choisie pour séparer les collines des montagnes. Reproduction locale : python -m scripts.world.v2.compose_rel02_a --archive BB-REL01-chain-finale-revue.zip --output rel02-a-review ; distante après publication : python -m scripts.world.v2.compose_rel02_a --commit SHA --output rel02-a-review. CI à préparer après validation artistique ; pas de transfert binaire ni de qualification distante effectués. Seul ce rapport publié par cette opération. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE. Aucune modification main, Jira, géométrie, routes ou portraits.
