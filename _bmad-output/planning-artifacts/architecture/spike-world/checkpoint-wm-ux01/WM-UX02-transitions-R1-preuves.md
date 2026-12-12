# WM-UX02.3 — TR01–TR03 R1 : preuves de composition et revue

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

WM-UX02.2 clôturée. WM-UX02.3 seule engagée. Candidats à la validation humaine, pas de clôture artistique.

- Moteur BB-GFX V2 cartographique exploratoire, Pillow 11.3.0 et NumPy 2.2.6. Source immuable 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad ; exécution ef4ccd7b36ccf4f2bb7f932fda6801f9116237c8 ; manifeste scripts/world/v2/manifests/wm-ux02-transitions.json. Les quatre manifestes et catalogues TER01-A-R2, TER02-A, TER03-A et TER04-A sont résolus depuis le commit source.
- CI production 48962570105 : completed/success ; contrôle de préservation des sources et des portraits réussi. CI non-régression 48962570000 : completed/success.
- Artefact wm-ux02-transitions-review, ID 16611493003, ZIP téléchargé et contrôlé (intégrité ZIP, empreintes des trois images et des trois masques). Les quatre sources locales de contrôle correspondent aux empreintes des catalogues V2 ; recomposition indépendante avec les masques CI : identité pixel par pixel pour les trois sorties complètes. Dimensions 1536×1024, RGBA opaque, sans redimensionnement des sources, masques 512×1024. Aucune texture de substitution.

| Essai | Matières | SHA-256 PNG | SHA-256 masque |
|---|---|---|---|
| TR01 | prairie / forêt | 9649448e0d141875b176e2ed63da7f74f8f1f2b56adcbf6fde738e24240e5dc1 | 92d905296ba2dec900fad0703dd97280c5a9f0360ce41646b2ae6bc5272a17b5 |
| TR02 | prairie / roche | 5fe538ca3cbf638cb2384837d09268b4d71a8baf783a35f963da8716355f106b | d30b1d919704427a6bfe47720c01c4647eaa3701d9b0029ec2a3e02d43f7ffde |
| TR03 | roche / aride | eb564edad23108c7deb9964a10cb8548a318e7f0a1fa0532d8b7283c157bd3f1 | 419f0d7ab9a67a40c0983c3757831ea6414b128ccd9a341a1ad390199f891719 |

Revue Sally : TR01 fort contraste clair/sombre et ligne de lisière encore lisible ; TR02 quelques avancées rocheuses mais contour global encore linéaire et fondu ponctuel de la roche ; TR03 raccord le plus convaincant grâce aux couleurs de terre et aux pierres, mais rupture de matière encore visible. Recommandation : si le porteur le souhaite, R2 ciblée avec zone intermédiaire plus hétérogène, îlots et détails préservés plutôt qu'un fondu généralisé, sans nouvelle texture. Les trois essais ne constituent pas une carte ni une certification de compatibilité en situation.

Recette : python -m scripts.world.v2.transitions --commit ef4ccd7b36ccf4f2bb7f932fda6801f9116237c8 --output transitions-review (dossier inexistant). Les rendus et preuves JSON sont dans l'artefact CI, susceptible d'expirer ; le code, manifeste et empreintes sont sauvegardés durablement dans Git. Aucun PNG produit n'est prétendu publié en tant que ressource runtime. Statuts : technique exploratoire CANDIDATE_COMPOSED, artistique PENDING_HUMAN, compatibilité PENDING. Aucun changement de main ou Jira.
