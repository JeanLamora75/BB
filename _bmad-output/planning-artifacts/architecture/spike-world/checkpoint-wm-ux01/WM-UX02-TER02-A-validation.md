# WM-UX02.2 — TER02-A : validation artistique et préparation du dépôt

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur a validé TER02-A (« Ok je valide ») après présentation de la texture et d'un aperçu de répétition généré par IA. Cet aperçu ne constitue pas un assemblage Pillow. Après validation, le véritable assemblage local a été réalisé à partir de la source normalisée et vérifié pixel par pixel. Aucune nouvelle validation humaine de cet assemblage n'est présumée.

- Original artistique généré par IA : assets/world/textures/TER02-A.png, RGBA opaque, 1254×1254, SHA-256 4c43ce603671f7881999f125a90163ec61c36e7dbfaea8992ca918e96d991260.
- Source normalisée : assets/world/textures/TER02-A-1024.png, RGBA opaque, 1024×1024, SHA-256 486bc15207b48f3a3f18367e28280cadfd5366c52d9b6a8486c891d8ed344cd0.
- Mosaïque Pillow locale 2048×2048, quatre quadrants identiques à la source normalisée. SHA-256 a66acf9cb2656a12c28b529886cb616c63a60c686f8591d084ecfb40a5540717. Mesures descriptives des écarts aux bords RGB : gauche/droite [10.4248046875,9.1552734375,4.431640625], haut/bas [8.669921875,7.24609375,3.353515625]. Les mesures ne certifient pas un raccord invisible.

Déposer les deux PNG exacts de BB-TER02-A-arborescence.zip à la racine du clone sur spike/world-map-ux. Le workflow world-ter02-a-review.yml se déclenche au dépôt, vérifie les empreintes, produit la mosaïque V2 depuis le commit exact et préserve TER01 et les portraits. Manifeste scripts/world/v2/manifests/ter02-a.json ; catalogue scripts/world/v2/catalogues/ter02-a.json. Adaptation limitée à l'ajout du contrat TER02-A au compositeur cartographique existant. Aucun changement de main ni Jira.

Statuts : artistique source validée ; assemblage réel local réalisé, revue humaine à confirmer ; dépôt PNG et qualification V2 distante en attente. L'intégration et les transitions sont hors périmètre. Ne pas clôturer TER02 avant vérification CI et revue de la vraie mosaïque.
