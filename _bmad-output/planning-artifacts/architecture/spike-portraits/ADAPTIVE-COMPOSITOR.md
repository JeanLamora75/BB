# Compositeur adaptatif PNG — contrat V1

Statut : implémentation du spike, pas moteur runtime du jeu ni homologation artistique. BB-GFX-26 à 35 complètent le protocole. Les anciens ancrages SVG restent historiques. Aucun uv.

## Entrées
Manifeste JSON version 1 : schema_version (1), template_id (identifiant versionné), base (chemin PNG RGBA original), base_sha256 (empreinte), anchors (objet des cinq points mouth-center, mouth-corner-image-left, mouth-corner-image-right, lip-upper-center, lip-lower-center, coordonnées entières dans 512×512). La bouche déclare template_id, base_sha256, status, layer (PNG RGBA), essential et opening (PNG L 8 bits), lip_clearance (objet optionnel slot → PNG L). hair est un objet optionnel indexé par beard, mustache, sideburns ; chaque entrée déclare template_id, base_sha256, status, layer. Tous les chemins sont relatifs au manifeste. Tous les composants et masques sont déjà positionnés sur 512×512 ; seul le gabarit natif est ramené à cette taille. Les ancrages doivent être mesurés et validés sur le vrai PNG avant production ; le code valide leur format, pas leur exactitude artistique.

## Algorithme
1. Vérifier l'empreinte du gabarit et la compatibilité des entrées. Le mode normal exige status=homologated ; --exploratory autorise les candidats sans leur attribuer une validation.
2. Restreindre l'alpha de la bouche au masque essential. Le masque opening est inclus dans essential et son support doit être opaque dans la bouche. Il protège dents, langue et cavité. Les lèvres peuvent être recouvertes naturellement ; lip_clearance permet un dégagement local supplémentaire par slot.
3. Composer la bouche puis beard, sideburns, mustache, en diminuant leur alpha uniquement selon opening et lip_clearance. Pas de modification des couleurs ou des textures sources. Aucun masque généré implicitement à partir des couleurs de peau.
4. Vérifier les quatre canaux hors union des supports effectifs, vérifier l'empreinte du gabarit, refuser l'écrasement d'une source. Retourner un audit ; compatibility=not_reviewed même si le calcul réussit.

La fonction split_hair partitionne un calque fusionné au moyen de trois sélecteurs binaires disjoints couvrant tout son support. Les sélecteurs artistiques sont à fournir, pas à inventer automatiquement. Les textures visibles sont conservées ; les RGB cachés sous alpha zéro n'ont pas d'effet sur le rendu. Un raccord nécessitant une nouvelle illustration reste bloqué. Le masque essential doit exclure la peau résiduelle : le code ne peut pas reconnaître sémantiquement les lèvres.

## Exécution
Python 3 + Pillow (testé localement avec Pillow 12.3.0).
Depuis scripts/portraits : python -m unittest -v
Composition : python adaptive_compositor.py chemin/manifest.json chemin/portrait.png --exploratory
Retirer --exploratory pour refuser les candidats.

## Validation
Tests unitaires sur ressources synthétiques : ouverture protégée, périphérie conservée, dégagement par slot, rejet des masques invalides et dimensions invalides, partition exacte, rejet des partitions superposées, déterminisme et immutabilité (matrice synthétique 4×4). Sept tests exécutés avec succès localement. CI distante non vérifiée. Le gate des 16 combinaisons réelles B01–B04 × rasé/trois jours/courte/fournie reste ouvert : masques artistiques et séparation des pilosités fusionnées non homologués. B04 n'est pas recommencée dans ce lot. Les PNG du chat ne sont pas publiés par ce commit. Aucun Jira modifié.
