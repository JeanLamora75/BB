# Registre des composants BB-GFX V2
Statut : orientation approuvée le 3 décembre 2026 ; identifiants techniques proposés, registre non implémenté.
Sources : [Architecture Spine](ARCHITECTURE-SPINE.md), [ancrages](ANCHOR-CONTRACT.md), [lot 6](LOT-6.md), [équipements](EQUIPMENT-CONTRACT.md).

| Famille | Catégories proposées | Contrôles particuliers |
|---|---|---|
| Anatomie | base, face-base, ears, neck, torso | original immuable, contours, cadrage |
| Visage | eyes, eyebrows, nose, mouth | ancrages, iris, paupières, protections nez/bouche |
| Cheveux | hair-front, hair-back | paire liée, oreilles, armures et casques |
| Pilosité | beard, mustache, sideburns | slots indépendants, protections et matrice bouches |
| Marques | scar, tattoo, aging | reliefs, carnations, support alpha, occultations |
| Peintures | warpaint, makeup | continuité, zones et palettes |
| Ornements | earrings, piercing, jewelry, headband | ancrages, profondeur avant/arrière |
| Équipements | armor, helmet, jersey | morphologie, poste, couleurs, visibilité |
| Protections | visor, face-mask, shoulder-guard | zones protégées, sous-calques |
| Identité sportive | emblem, badge, number | ancrage équipement, lisibilité |
| Anatomie fantastique | horn, tusk, muzzle | repères applicables, zones, compatibilité |
| Présentation | background, frame | cadrage, clipping, indépendante de l'ADN |
| Couleurs | skin-palette, hair-palette, iris-palette, team-palette, material-palette | masques et rôles chromatiques |

Maquillage et protections détaillées sont des extensions proposées, non des entrées homologuées. Palettes : ressources de transformation, pas calques ordinaires. Registre extensible aux accessoires et futurs appendices ; nouvelle catégorie par configuration si stratégie existante, sinon extension Python testée.

Chaque catégorie déclare categoryId, resourceType (layer/template/palette/presentation), allowedSlots, requiredAnchors, requiredMasks, colorRoles, compatibilityProfile, validationProfile, compositionStrategy, visibilityPolicy, multiplicity. Compatibilité explicite avec templateId/version/empreinte ; aucune déduction par simple ressemblance, genre ou famille. Identifiants stables, révisions immuables, absence explicite, pas de substitution implicite. Groupe de coiffure avant/arrière indivisible. Plusieurs sous-calques autorisés pour un seul candidat.

Espèces candidates : human, elf, orc, dwarf, skaven, goblin ; familles candidates humanoid, greenskin, rodent, reptilian, beast, skeletal ; male/female pour chaque espèce selon contrat, roster non définitif. Aucun ancrage fantastique inventé. Priorité de réutilisation universel/famille/espèce/genre avec union des ressources explicitement compatibles.

Inventaire audité : 91 entrées SVG historiques candidates (24 faciales, 33 cheveux/pilosité, 34 équipement/marques) ; lot 6 : 6 designs armure déclinés en 12 fichiers, 3 casques, 4 bandeaux, 3 bijoux, 4 cicatrices, 4 tatouages, 4 peintures. Ces nombres ne limitent pas le catalogue PNG. Six manifestes V1 de pilosité observés ; aucun support générique des tatouages. Ne pas homologuer rétroactivement les prototypes.
