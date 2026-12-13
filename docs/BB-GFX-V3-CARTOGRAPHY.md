# BB-GFX V3 — Cartographie hybride (spike)
Date : 13 décembre 2026. Responsable : Sally, UX Designer BMAD v6.12.4.
Branche exclusive : spike/world-map-ux-v3. Périmètre : fonds cartographiques naturels uniquement. V2 reste normatif pour les portraits et autres familles ; aucune promotion runtime ni modification de main ou Jira.

## Contrat
1. GitHub est la source de vérité. Lire les ressources au SHA complet, vérifier leurs empreintes et consigner le manifeste, le catalogue, les dimensions, le repère et la transformation.
2. L'IA est autorisée exclusivement pour le paysage naturel : relief, végétation, eau, textures. Aucun bâtiment, route, texte, frontière politique ou marqueur incrusté. La génération n'est pas une preuve de conformité.
3. La géométrie officielle (pilot.mjs et manifest.json) est immuable. Rasteriser les anneaux par XOR puis réunir les surfaces ; préserver l'archipel et les zones aquatiques. Les éventuels masques graphiques dérivés doivent être explicitement versionnés et ne changent pas les polygones de gameplay.
4. Recaler les paysages avec Python/Pillow ; ne pas déplacer les destinations pour corriger une illustration. Préserver les coordonnées, catégories et identifiants ; conserver les assets B04 originaux et un calque transparent indépendant. Les routes terrestres et maritimes restent dynamiques, séparées du fond ; les vues aplaties servent uniquement à la revue.
5. Pour les raccords, définir un repère mondial commun, des marges partagées et des contrôles de continuité ; les régions ne sont pas des cartes autonomes entourées arbitrairement d'eau.
6. Conserver source naturelle immuable, masque, fond recalé, calques, montage, comparatif réel, script, paramètres et preuves JSON. Ne jamais substituer une image IA à un montage Pillow ou une planche IA à des mesures calculées.
7. Qualification : vérifier les hashes des entrées/sorties, l'identité des masques, les ancrages et catégories des destinations, l'absence de changement des données métier, la compatibilité des routes et les raccords. Un masque exact ne démontre pas à lui seul la qualité visuelle terre/eau. Documenter les anomalies et les limites des classifications.
8. Statuts distincts : artistique (validation humaine explicite), technique (tests), compatibilité (routes, raccords, navigateur), publication (présence distante et hashes vérifiés). Aucun succès implicite. Ne jamais déclarer une sauvegarde binaire sans vérification distante.
9. Production et qualification sur la seule branche V3 via GitHub Actions. Transfert binaire par artefacts ZIP ou mécanisme autorisé de fichiers ; aucun PNG encodé en Base64 dans le contexte, aucun accès réseau GitHub via Python. En cas de blocage de transfert, conserver le statut PENDING et signaler précisément le blocage.
10. Conserver l'historique V2, ne modifier ni main, ni Jira, ni la géométrie, ni les assets originaux.

## R02 — état de reprise
Validation humaine acquise : direction artistique naturelle V3 et montage destinations R02-V3-R2. Les finitions de littoral sont un candidat à conserver, sans extrapoler une validation de compatibilité globale. Routes, raccords interrégionaux, niveaux de zoom et intégration navigateur restent à qualifier.
Source des ressources originales : [CI 49134519606](https://github.com/JeanLamora75/BB/actions/runs/49134519606), artefact 16684468299, SHA-256 a9d983c1f679a7aebf0bad63cbb9085d4896f1b4310d89a626c5e827231f2a00.
Les rendus et preuves V3 locaux ne deviennent des livrables GitHub qu'après transfert et contrôle des octets. Les générations IA contenant des bâtiments et les fausses planches de preuves ne font pas partie du corpus de production.
