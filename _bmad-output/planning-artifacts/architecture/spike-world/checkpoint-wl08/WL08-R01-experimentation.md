# WL08 — Expérimentation R01 V0.1 et V0.2

Projet BB — John (PM BMAD) — 11 décembre 2026

Branche : spike/world-map-roads. Source WL07 : a8efb747d7aa7751bfdcca2298045280b4a53a1a. WL08.10 validée intégralement. GO fonctionnel pour R01, pas certification applicative.

D62–D70 validées. Inventaire documentaire reconstruit à partir des sorties de calcul temporaires de la conversation. Ni référentiel routier actif, ni graphe exact à pleine précision ; aucun code expérimental conservé. Pas de nouveau test lors de la sauvegarde. Coordonnées arrondies à recalculer et revalider. Ne pas confondre avec d'éventuels développements applicatifs déjà présents sur la branche.

## Sources et géographie

- lab/world/assets/geometry/pilot.mjs, blob 3f84b7df097843a6ad2e7a56dfd8fdfd8ac7febe au commit source.
- lab/world/assets/maps/world-lab-run-v1/standard/map/R01-default.webp, blob 27b8a204089e73c1ea7118c86e5ef99944741c37, consultée en V0.2.
- 30 surfaces, 28 destinations, 4 États. Sept ensembles habités : principal (S001, S020, S041, S003-OR, S003-WA) avec 22 destinations ; S066 Bellingham, S107 Astoria, S087 San Luis Obispo, S095 Santa Barbara, S076 Los Angeles, S055 San Diego. La texture représente les séparations par de l'eau. Pas de pont artificiel.

## V0.1

Maillage 2 unités BB, 11 562 nœuds terrestres candidats, 231 paires étudiées. Recherche de chemin, simplification et lissage par échantillons, contrôle des segments avec contours. RP entre métropoles, arbre de connexité puis maillage secondaire et chemins, alternatives selon détours/degrés. 33 liaisons (3 RP, 22 RS, 8 CH), longueur brute 2 382,41 unités BB. 22/28 accessibles, 22/22 dans cibles de connexion initiales. 18 croisements intérieurs de segments, 29 chevauchements (occurrences, pas carrefours uniques). Trois RS redondantes hors cible : Sacramento–Monterey ×2,29 ; San Francisco–Bakersfield ×2 ; Sacramento–San Francisco ×3,05.

## V0.2

Recherche de traversées directes entre contours des sept ensembles habités, contrôle des intervalles sur l'eau contre polygones R01, sélection de six connexions de longueur maritime minimale parmi candidats retenus, raccordement des 12 ports à une destination accessible. Recalcul des 30 liaisons terrestres conservées et 12 raccordements portuaires. Planarisation aux intersections, découpage des recouvrements collinéaires et déduplication par clé de coordonnées à précision numérique 1e-7 ; catégorie supérieure conservée. Parcours du graphe depuis une destination : 28/28 atteintes. V0.2 polygonale, lissage final différé. Quasi-parallèles non fusionnées automatiquement.

| Indicateur | V0.1 | V0.2 |
|---|---:|---:|
| Destinations accessibles | 22 | 28 |
| RP candidates | 3 | 3 |
| RS candidates | 22 | 30 |
| CH candidats | 8 | 9 |
| LM-L | 0 | 6 |
| Ports | 0 | 12 |
| Carrefours matérialisés | 0 | 9 |
| Segments terrestres uniques | non consolidé | 78 |
| Segments totaux du graphe | non consolidé | 84 |
| Franchissements interdits détectés | 0 | 0 |
| Détours hors cible entre destinations (hors ports) | 3 | 0 |
| Destinations déplacées | 0 | 0 |

V0.2 : 8 croisements intérieurs et 1 recouvrement exact avant planarisation ; 79 fragments terrestres avant déduplication, 78 après. Longueur terrestre unique 2 229,55 BB, maritime 67,02 BB. Contrôle des 42 tracés terrestres, 6 traversées, puis 78 segments terrestres uniques : aucun franchissement interdit détecté sur surfaces utilisées. Pas de qualification des seuls obstacles graphiques. Totaux à pleine précision, non sur valeurs arrondies.

## Six traversées LM-L retenues

| N° | Desserte | Surface A | Surface B | Port A X,Y | Port B X,Y | Longueur BB |
|---|---|---|---|---|---|---:|
| 1 | Seattle – Bellingham | S003-WA | S066 | 204.3,105.9 | 203,102 | 4.11 |
| 2 | Bakersfield – San Diego | S001 | S055 | 247,507 | 251,508 | 4.12 |
| 3 | Los Angeles – Santa Barbara | S076 | S095 | 198.49,567.39 | 202,563 | 5.62 |
| 4 | San Diego – Santa Barbara | S055 | S095 | 224,563 | 209,561 | 15.13 |
| 5 | Eugene – Astoria | S003-OR | S107 | 158,197 | 145,184 | 18.38 |
| 6 | Bakersfield – San Luis Obispo | S001 | S087 | 190,487 | 171,492 | 19.65 |

Ports techniques temporaires Port 1A à Port 6B, pas identifiants pérennes. Longueur de traversée seule. Recalculer les ports à pleine précision. Pas de LM-M imposée sur R01.

## Inventaire documentaire des 42 tracés terrestres candidats

Points X,Y dans repère BB, séparés par un espace ; longueurs arrondies. Itinéraires avant découpage, pas les 78 segments consolidés. Ne pas intégrer les coordonnées arrondies telles quelles : elles peuvent sortir légèrement des polygones. Aucun identifiant de voie pérenne assigné.

| Catégorie | Départ | Arrivée | Points X,Y | Longueur BB |
|---|---|---|---|---:|
| RP | Salem | Seattle | 183.88,193.44 192,174 234.98,141.35 | 75.04 |
| RP | Salem | Carson City | 183.88,193.44 206,250 212.38,292.17 | 103.38 |
| RP | Salem | Sacramento | 183.88,193.44 172,308 168.48,360.92 | 168.21 |
| RS | Seattle | Yakima | 234.98,141.35 244,151 | 13.21 |
| RS | Salem | Eugene | 183.88,193.44 176,218 | 25.79 |
| RS | Eugene | Medford | 176,218 179,246 | 28.16 |
| RS | Yakima | Kennewick | 244,151 265,170 | 28.32 |
| RS | Medford | Redding | 179,246 154,279 | 41.40 |
| RS | San Francisco | Monterey | 141.57,387.74 150,398 155,428 | 43.69 |
| RS | Eugene | Bend | 176,218 223,222 | 47.17 |
| RS | Fresno | Bakersfield | 199,434 216,488 212,499 | 68.32 |
| RS | Sacramento | Fresno | 168.48,360.92 199,434 | 79.20 |
| RS | Spokane | Yakima | 317,115 276,118 244,151 | 87.08 |
| RS | Carson City | Elko | 212.38,292.17 299,275 | 88.31 |
| RS | Carson City | Las Vegas | 212.38,292.17 245.26,374.54 | 88.69 |
| RS | San Francisco | Redding | 141.57,387.74 144,384 148,284 154,279 | 112.35 |
| CH | Medford | Coos Bay | 179,246 165,234 | 18.44 |
| CH | Ely | Tonopah | 295,320 259,335 | 39 |
| CH | Las Vegas | Tonopah | 245.26,374.54 259,335 | 41.86 |
| CH | Carson City | Winnemucca | 212.38,292.17 252,271 | 44.92 |
| CH | Redding | Eureka | 154,279 116,260 114,258 107,266 | 55.94 |
| CH | Elko | Ely | 299,275 295,320 | 45.18 |
| RS | Salem | Bend | 183.88,193.44 223,222 | 48.44 |
| RS | Kennewick | Bend | 265,170 223,222 | 66.84 |
| RS | Seattle | Bend | 234.98,141.35 223,222 | 81.53 |
| RS | Sacramento | Redding | 168.48,360.92 154,279 | 83.19 |
| RS | Seattle | Spokane | 234.98,141.35 282,118 317,115 | 87.63 |
| CH | Eugene | Coos Bay | 176,218 165,234 | 19.42 |
| CH | Elko | Winnemucca | 299,275 252,271 | 47.17 |
| RS | Carson City | Medford | 212.38,292.17 206,250 204,248 179,246 | 70.56 |
| RS | Port 1A | Seattle | 204.3,105.9 240,118 240,136 234.98,141.35 | 63.03 |
| RS | Port 1B | Bellingham | 203,102 208,98 225,91 | 24.79 |
| RS | Port 2A | Bakersfield | 247,507 212,499 | 35.9 |
| RS | Port 2B | San Diego | 251,508 260,598 262,601 | 94.05 |
| RS | Port 3A | Los Angeles | 198.49,567.39 204,572 211.67,577.85 | 16.83 |
| RS | Port 3B | Santa Barbara | 202,563 194,550 | 15.26 |
| RS | Port 4A | San Diego | 224,563 262,601 | 53.74 |
| RS | Port 4B | Santa Barbara | 209,561 194,550 | 18.6 |
| RS | Port 5A | Eugene | 158,197 176,218 | 27.66 |
| CH | Port 5B | Astoria | 145,184 149,168 | 16.49 |
| RS | Port 6A | Bakersfield | 190,487 210,482 212,482 216,486 212,499 | 41.87 |
| RS | Port 6B | San Luis Obispo | 171,492 156,488 | 15.52 |

Neuf carrefours techniques, coordonnées arrondies : (194,09 ; 219,54), (206 ; 250), (181,29 ; 218,45), (178,71 ; 243,29), (178,48 ; 245,55), (178,34 ; 246,87), (215,08 ; 485,08), (215,69 ; 487,01), (270,43 ; 123,75). Ne pas fusionner par proximité sans vérification.

## Degrés directs au graphe consolidé

| Destination | Catégorie | Degré |
|---|---|---:|
| Salem | M | 5 |
| Sacramento | M | 3 |
| Carson City | M | 4 |
| Seattle | M | 5 |
| San Francisco | V | 2 |
| Los Angeles | V | 1 |
| Las Vegas | V | 2 |
| Spokane | V | 2 |
| Yakima | V | 3 |
| Kennewick | V | 2 |
| Bellingham | V | 1 |
| Eugene | V | 5 |
| Bend | V | 4 |
| Medford | V | 4 |
| Astoria | P | 1 |
| Coos Bay | P | 2 |
| San Diego | V | 2 |
| Fresno | V | 2 |
| Bakersfield | V | 3 |
| Redding | V | 4 |
| Eureka | P | 1 |
| Monterey | V | 1 |
| Santa Barbara | V | 2 |
| San Luis Obispo | V | 1 |
| Elko | V | 3 |
| Winnemucca | P | 2 |
| Ely | P | 2 |
| Tonopah | P | 2 |

Écarts acceptés D68 : Los Angeles, Bellingham, Monterey, San Luis Obispo (1 chacun) ; Eugene (5). Pas de création artificielle de routes. Raccordements portuaires hors contrôle de sinuosité entre destinations ; Seattle/Bakersfield notamment à optimiser.

## Interrégional

Contacts candidats R02 : WA–ID, OR–ID, NV–ID, NV–UT ; R03 : CA–NM selon géométrie BB déformée. Contacts entre contours, non passages routiers qualifiés ; aucun réseau externe ni liaison interrégionale active générés.

## Verdict et réserves

GO fonctionnel D66–D70, non certification applicative. Réserves : cinq écarts de densité acceptés ; sinuosité ports, lissage final, quasi-superpositions, obstacles graphiques, continuité et marges aux frontières, reproductibilité sur deux exécutions, rendu sur texture originale, zoom, fluidité, interactions, tests et persistance applicative. Recalcul/validation par Amelia nécessaire. Aucun code ni référentiel actif livré par John. La case de connexité cochée en conversation n'est pas un test applicatif du Lab.
