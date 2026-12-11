# WL07 — Consolidation du référentiel des destinations BB

- Auteur : John, Product Manager BMAD
- Date : 2026-12-11
- Phase : spike ; GO documentaire conditionnel, pas de publication sur main
- Branche : `spike/world-map-capitals`
- Révision des données auditée : `ceef4c2b2d13f0c940cf1b5aad89169b09927a2b`

## 1. Référentiels

- `lab/world/assets/geometry/pilot.mjs`
- `_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl07/WL07-destinations-341.csv`
- 341 destinations : 50 métropoles, 215 villes, 76 villages. 50 États, une métropole par État, 12 régions.
- R10 : 19 ajouts, BB-D0380 à BB-D0398 ; 9 exceptions validées.

## 2. Répartition régionale

| Région | M | V | P | Total |
|---|---:|---:|---:|---:|
| R01 | 4 | 18 | 6 | 28 |
| R02 | 5 | 16 | 12 | 33 |
| R03 | 2 | 12 | 6 | 20 |
| R04 | 5 | 27 | 8 | 40 |
| R05 | 4 | 31 | 5 | 40 |
| R06 | 6 | 29 | 10 | 45 |
| R07 | 5 | 23 | 7 | 35 |
| R08 | 4 | 29 | 3 | 36 |
| R09 | 6 | 13 | 3 | 22 |
| R10 | 7 | 12 | 8 | 27 |
| R11 | 1 | 3 | 6 | 10 |
| R12 | 1 | 2 | 2 | 5 |
| Total | 50 | 215 | 76 | 341 |

## 3. Contrôles

Relecture distante après intégration R10 : 341 entrées synchronisées, 341 identifiants uniques et 341 couples nom-territoire uniques. Les 341 points sont dans leur surface déclarée et le territoire correspondant ; GPS renseignés et dans les bornes numériques valides. 322 entrées antérieures préservées. Appartenance région-territoire : 341/341 conforme. Géométrie hors destinations identique au checkpoint f2689e152d26cfcbc5647fb8649c7650c3ee50d9 : oui. Aucun développement ni modification de main ou Jira dans cette opération.

## 4. Distances géographiques

Méthode : Haversine, rayon 6371 km, GPS indicatifs du CSV, 57 970 paires non ordonnées. Seuil normal strictement supérieur à 100 km ; dérogation de 80 à 100 km sur validation explicite. 57922 paires > 100 km ; 48 paires <= 100 km, dont 42 exceptions validées au fil des étapes, 4 exceptions historiques non arbitrées et 2 conflits < 80 km. Aucun arbitrage historique n'est décidé par ce document.

| Destination A | Destination B | km | Statut |
|---|---|---:|---|
| Trenton (NJ) — BB-D0090 | Philadelphia (PA) — BB-D0120 | 44,91 | Non conforme historique |
| Boston (MA) — BB-D0096 | Providence (RI) — BB-D0098 | 65,45 | Non conforme historique |
| Montpelier (VT) — BB-D0093 | Newport (VT) — BB-D0390 | 80,62 | Exception validée |
| Lincoln (NE) — BB-D0064 | Omaha (NE) — BB-D0218 | 81,28 | Exception validée |
| Augusta (ME) — BB-D0095 | Portland (ME) — BB-D0392 | 81,48 | Exception validée |
| Johnson City (TN) — BB-D0334 | Asheville (NC) — BB-D0358 | 81,84 | Exception validée |
| Raleigh (NC) — BB-D0085 | Fayetteville (NC) — BB-D0361 | 83,77 | Exception validée |
| Greenville (SC) — BB-D0355 | Asheville (NC) — BB-D0358 | 83,79 | Exception validée |
| Baton Rouge (LA) — BB-D0068 | Lafayette (LA) — BB-D0262 | 83,98 | Exception validée |
| Mobile (AL) — BB-D0270 | Pensacola (FL) — BB-D0346 | 84,49 | Exception validée |
| Montpelier (VT) — BB-D0093 | Plattsburgh (NY) — BB-D0385 | 84,57 | Exception validée |
| Trenton (NJ) — BB-D0090 | New York (NY) — BB-D0122 | 84,70 | Exception historique à arbitrer |
| Detroit (MI) — BB-D0111 | Toledo (OH) — BB-D0303 | 85,72 | Exception validée |
| Huntsville (AL) — BB-D0271 | Lawrenceburg (TN) — BB-D0336 | 88,83 | Exception validée |
| Dover (DE) — BB-D0089 | Salisbury (MD) — BB-D0372 | 88,85 | Exception validée |
| Beaumont (TX) — BB-D0251 | Lake Charles (LA) — BB-D0261 | 88,92 | Exception validée |
| Honolulu (HI) — BB-D0100 | Molokai (HI) — BB-D0136 | 89,62 | Exception validée |
| Carbondale (IL) — BB-D0297 | Paducah (KY) — BB-D0327 | 89,97 | Exception validée |
| Elizabeth City (NC) — BB-D0363 | Newport News (VA) — BB-D0365 | 90,32 | Exception validée |
| Lansing (MI) — BB-D0073 | Saginaw (MI) — BB-D0290 | 90,71 | Exception validée |
| Philadelphia (PA) — BB-D0120 | Atlantic City (NJ) — BB-D0371 | 91,20 | Exception validée |
| Concord (NH) — BB-D0094 | Brattleboro (VT) — BB-D0389 | 91,85 | Exception validée |
| Madison (WI) — BB-D0072 | Rockford (IL) — BB-D0293 | 92,45 | Exception validée |
| Santa Fe (NM) — BB-D0061 | Albuquerque (NM) — BB-D0195 | 92,59 | Exception validée |
| Nashville (TN) — BB-D0081 | Bowling Green (KY) — BB-D0326 | 93,27 | Exception validée |
| Dover (DE) — BB-D0089 | Philadelphia (PA) — BB-D0120 | 93,51 | Exception historique à arbitrer |
| Lansing (MI) — BB-D0073 | Grand Rapids (MI) — BB-D0286 | 94,23 | Exception validée |
| Topeka (KS) — BB-D0065 | Kansas City (MO) — BB-D0114 | 95,08 | Exception historique à arbitrer |
| Dover (DE) — BB-D0089 | Baltimore (MD) — BB-D0119 | 95,28 | Exception historique à arbitrer |
| Bangor (ME) — BB-D0393 | Millinocket (ME) — BB-D0397 | 95,34 | Exception validée |
| Minneapolis (MN) — BB-D0108 | St Cloud (MN) — BB-D0275 | 95,40 | Exception validée |
| Williamsport (PA) — BB-D0378 | Elmira (NY) — BB-D0384 | 95,72 | Exception validée |
| Newport (VT) — BB-D0390 | Berlin (NH) — BB-D0391 | 95,93 | Exception validée |
| Augusta (ME) — BB-D0095 | Bangor (ME) — BB-D0393 | 96,66 | Exception validée |
| Little Rock (AR) — BB-D0079 | Russellville (AR) — BB-D0323 | 97,01 | Exception validée |
| Dover (DE) — BB-D0089 | Atlantic City (NJ) — BB-D0371 | 97,18 | Exception validée |
| Jonesboro (AR) — BB-D0322 | Memphis (TN) — BB-D0330 | 97,23 | Exception validée |
| Columbus (OH) — BB-D0076 | Mansfield (OH) — BB-D0304 | 97,62 | Exception validée |
| Valdosta (GA) — BB-D0342 | Waycross (GA) — BB-D0344 | 97,75 | Exception validée |
| Atlanta (GA) — BB-D0082 | Athens (GA) — BB-D0343 | 97,79 | Exception validée |
| Norfolk (NE) — BB-D0219 | Sioux City (IA) — BB-D0307 | 98,25 | Exception validée |
| Florence (SC) — BB-D0356 | Myrtle Beach (SC) — BB-D0357 | 98,48 | Exception validée |
| Richmond (VA) — BB-D0086 | Newport News (VA) — BB-D0365 | 98,69 | Exception validée |
| Salem (OR) — BB-D0052 | Eugene (OR) — BB-D0142 | 98,69 | Exception validée |
| Providence (RI) — BB-D0098 | Montauk (NY) — BB-D0388 | 99,18 | Exception validée |
| Jacksonville (FL) — BB-D0116 | Gainesville (FL) — BB-D0348 | 99,40 | Exception validée |
| Springfield (IL) — BB-D0074 | Peoria (IL) — BB-D0294 | 99,70 | Exception validée |
| Trenton (NJ) — BB-D0090 | Atlantic City (NJ) — BB-D0371 | 99,70 | Exception validée |

Paires juste au-dessus du seuil (100 < d <= 101 km) :

| Destination A | Destination B | km |
|---|---|---:|
| Cedar Rapids (IA) — BB-D0308 | Dubuque (IA) — BB-D0310 | 100,84 |
| Albany (NY) — BB-D0380 | Brattleboro (VT) — BB-D0389 | 100,29 |

Les GPS ne sont pas certifiés par une source externe. Les distances près des seuils nécessitent une vérification si une précision réelle est requise.

## 5. Lisibilité cartographique

Seuil indicatif de présélection : distance euclidienne entre centres < 13 unités de la géométrie BB (choix d'audit, pas une règle UX validée). Ne constitue pas un test de collision des icônes ou des libellés dans le Lab.

| Destination A | Destination B | Unités BB | km GPS |
|---|---|---:|---:|
| Trenton (NJ) — BB-D0090 | Philadelphia (PA) — BB-D0120 | 3,99 | 44,91 |
| Phoenix (AZ) — BB-D0060 | Prescott (AZ) — BB-D0191 | 11,66 | 126,13 |
| New York (NY) — BB-D0122 | Montauk (NY) — BB-D0388 | 12,80 | 176,19 |

## 6. Verdict et suite proposée

Couverture et intégrité structurelle : GO. Conformité globale de la règle de distance : conditionnelle, 6 paires historiques à arbitrer ; pas de certification de conformité intégrale. Rendu réel dans le Lab : non testé. Les 341 destinations sont conservées sans déplacement ou suppression. Prochaine décision : traiter les six paires historiques (notamment Trenton/Philadelphia et Boston/Providence sous 80 km), vérifier la lisibilité et décider des éventuelles corrections sans modifier la géométrie. La règle des kilomètres est calculée sur la géographie réelle indicative, pas sur les unités de la carte BB déformée. Aucune recherche web externe.
