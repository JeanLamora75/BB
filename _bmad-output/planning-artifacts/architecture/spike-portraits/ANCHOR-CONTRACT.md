# Contrat d'ancrage des portraits BB — V1
Statut : proposition technique à valider sur gabarits humains. Exigences utilisateur adoptées : vue de face type photo d'identité, tête et torse, marge supérieure d'environ 25 %, SVG 512×512, comics.
## Cadrage
Origine haut gauche, x vers droite, y vers bas; gauche/droite toujours du point de vue de l'image. Axe x=256. Caméra frontale orthographique, regard frontal, aucune rotation. Zone personnage x=16..496, y=128..512 (marges latérales proposées); aucun cheveu, corne, casque, arme ou équipement ne déborde dans y<128. Fond et cadre indépendants, non soumis à la zone personnage. Torse coupé volontairement en bas. Le cadre futur peut occuper la marge supérieure; ne pas rogner le visage. Pas de transformation automatique de correction, ni de déplacement individuel en runtime.
## Registre sémantique
Chaque template déclare chaque ancrage applicable ou null si non applicable. Points en coordonnées absolues. Suffixes image-left/image-right pour paires, center pour axe médian. Les noms ci-dessous sont un vocabulaire extensible, pas des coordonnées universelles.
| Composant | Ancrages |
|---|---|
| Crâne/visage | skull-top, hairline-center, temple-image-left/right, cheek-image-left/right, jaw-image-left/right, chin-center |
| Yeux | eye-image-left/right, eye-inner-image-left/right, eye-outer-image-left/right |
| Sourcils | brow-inner-image-left/right, brow-peak-image-left/right, brow-outer-image-left/right |
| Nez | nose-root, nose-tip, nostril-image-left/right |
| Bouche | mouth-center, mouth-corner-image-left/right, lip-upper-center, lip-lower-center |
| Oreilles | ear-image-left/right, ear-root-image-left/right, ear-tip-image-left/right, ear-lobe-image-left/right |
| Cou/torse | neck-image-left/right, shoulder-image-left/right, clavicle-image-left/right, collar-center, chest-center |
| Cheveux | skull-top, hairline-center, temple-image-left/right, nape-center |
| Barbe/moustache | cheek-image-left/right, jaw-image-left/right, chin-center, nose-tip, mouth-corner-image-left/right |
| Cicatrices/tatouages/peintures | forehead-center, temple-image-left/right, cheek-image-left/right, brow-peak-image-left/right, chin-center, neck-front-center |
| Bijoux/piercings | ear-lobe-image-left/right, ear-tip-image-left/right, nostril-image-left/right, brow-peak-image-left/right, lip-lower-center, collar-center |
| Bandeaux/casques | forehead-center, temple-image-left/right, skull-top, chin-center |
| Défenses/cornes | tusk-root-image-left/right, tusk-tip-image-left/right, horn-root-image-left/right, horn-tip-image-left/right |
| Museau | muzzle-root, muzzle-tip, nostril-image-left/right, mouth-center |
| Armure/maillot | neck-image-left/right, clavicle-image-left/right, shoulder-image-left/right, collar-center, chest-center |
| Emblèmes/numéros | chest-center, shoulder-badge-image-left/right |
Notation /right ci-dessus signifie développer deux identifiants complets, pas un ID littéral. Les appendices multiples pourront utiliser des IDs indexés déclarés dans une version ultérieure du registre.
## Coordonnées initiales humaines (non validées)
skull-top [256,168]; hairline-center [256,208]; eye-image-left [208,252]; eye-image-right [304,252]; ear-image-left [160,260]; ear-image-right [352,260]; nose-tip [256,288]; mouth-center [256,320]; jaw-image-left [212,336]; jaw-image-right [300,336]; chin-center [256,352]; neck-image-left [208,388]; neck-image-right [304,388]; shoulder-image-left [96,424]; shoulder-image-right [416,424]; collar-center [256,408]; chest-center [256,464].
Points secondaires à mesurer sur les contours maîtres, avant production des pièces concernées. Candidats communs aux deux genres humains à vérifier, pas une compatibilité acquise. Pour les autres espèces, coordonnées à spécifier avant toute production de composants; pas de valeurs inventées pour un roster non validé.
## Contrat géométrique
Chaque template possède ses contours de référence (crâne, visage, mâchoire, oreilles, cou, épaules), zones de dessin et masques dans le même repère. Chaque composant déclare slots, ancrages requis, versions compatibles, emprise et masques/occlusions; compatibilité signifie accord des points ET contours et zones, vérifié visuellement. Les calques sont déjà positionnés dans le viewBox commun. Pas de mise à l'échelle automatique en production. Style : contours et ombres en aplats, épaisseur et direction d'éclairage à fixer avec Sally. Les composants qui chevauchent plusieurs couches sont séparés en avant/arrière. La palette peau et les deux couleurs d'équipe restent indépendantes de la géométrie.
## Rangement
assets/portraits/schemas/anchor-registry.json (vocabulaire), template.schema.json, component.schema.json; species/<species-id>/<male|female>/template.json (coordonnées et références contours/masques). Les guides de production ne sont pas inclus dans le rendu runtime.
## Gate avant production
Sally valide cadrage et contours des deux humains; Winston fige tous les points applicables et leur version; puis production des pièces. Murat vérifiera dimensions, zone sûre incluant cheveux/cornes/armures, présence des points requis, exactitude des coordonnées, contours et compatibilité, absence de clipping, couleurs et rendu réel par superposition. Un nouveau template pour une autre espèce/genre doit franchir le même gate. Aucun test ou gabarit livré par ce document.
