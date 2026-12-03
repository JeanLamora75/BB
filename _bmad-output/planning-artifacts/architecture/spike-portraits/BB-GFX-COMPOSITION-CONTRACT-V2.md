# Contrat de composition BB-GFX V2
Statut : architecture approuvée ; règles fines et implémentation à valider.
Références : [BB-GFX](GRAPHICS-PRODUCTION-PROTOCOL.md), [compositeur adaptatif](ADAPTIVE-COMPOSITOR.md), [ancrages](ANCHOR-CONTRACT.md), [équipement](EQUIPMENT-CONTRACT.md).

## Ordre et stratégies
Graphe déclaratif de dépendances devant/derrière, tri topologique déterministe et ordre secondaire stable pour les couches indépendantes ; toute ambiguïté visuellement significative ou cycle bloque. Ordre de principe arrière-plan, cheveux/équipement arrière, anatomie, marques cutanées, traits faciaux, pilosité, armure/maillot, cheveux avant/mèches longues, ornements et casque/visière selon masques, cadre. Cet ordre est indicatif, pas une priorité universelle : les sous-calques et contraintes validées prévalent. Les mèches longues peuvent couvrir l'armure ; les bijoux peuvent passer derrière les cheveux. Tatouage/cicatrice superposés : bloquer si priorité non décidée.

Stratégies : standard-overlay (RGBA), skin-overlay (marques et peintures), facial-hair (protections adaptatives), adaptive-eyebrows (transformations rigides), equipment (sous-calques et visibilité), anchored-overlay (ornements/emblèmes), palette-transform (masques chromatiques). Réutiliser les algorithmes V1 et historique lot1-v2 lorsque compatibles ; ne pas perdre les protections nez et bouche.

## Géométrie et intégrité
Vérifier SHA-256 original avant/après, normaliser uniquement le gabarit natif selon profil ; calques déjà positionnés 512x512. Recalage du seul composant extrait avant composition autorisé par BB-GFX-22 ; sourcils : rigidité sans redimensionnement, indépendamment par regard. Pas de déformation globale, pas de redimensionnement ad hoc de composant en composition. Ne pas appliquer les ancrages SVG historiques au PNG sans validation. Contrôler cadrage réel ; la marge PNG de 118 px acceptée ne doit pas être ramenée arbitrairement à la marge SVG historique. Préserver textures, ombres et reliefs ; besoin de réillustration = blocage artistique.

## Masques
Support alpha et zones protégées explicites ; comparer chaque sortie à un témoin identique sans candidat, à résolution égale, sur les quatre canaux. Hors support autorisé : zéro différence. Pour palettes, support chromatique déclaré ; pour occultations, vérifier les zones protégées selon profil. Pilosité : essential/opening bouche, ouverture incluse dans essential et opaque ; dégagement local par slot, protection nez, pas de peau périphérique effaçant la pilosité. Sourcils : protéger pixels opaques des yeux et contrôler raccords. Aucun masque sémantique inventé à partir de couleurs de peau.

## Couleurs et équipements
Palettes peau par espèce, iris, cheveux/sourcils, pilosité selon profil, métal et bijoux personnels, encre personnelle indépendante. Couleurs d'équipe primaire/secondaire et ombres/reflets dérivés par algorithme central versionné ; peinture sportive si déclarée ; sans équipe palette neutre. Recoloration limitée aux masques, pas globale. Poste -> profil -> variante compatible -> couleurs -> composition avec/sans casque. Masquer le casque restaure cheveux/accessoires compatibles sans changer équipement réel, ADN ou gameplay. Mapping des postes, valeurs par défaut et profils léger/intermédiaire/lourd non définitifs. Casque et armure doivent respecter les anatomies compatibles ; les occultations fines restent à définir.

## Présentation et anatomies futures
Arrière-plans, cadres indépendants de l'ADN ; emblèmes/numéros ancrés à l'équipement ou à la présentation. Cornes, défenses, museaux et appendices via profils propres, sans supposer anatomie humaine. Contrôler rendu natif et 512, préserver l'original, aucun portrait ou preuve généré par IA. Les règles runtime finales restent hors périmètre.
