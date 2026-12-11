# WL07 — Consolidation finale des 340 destinations BB

- Auteur : John — Product Manager BMAD
- Date : 2026-12-11
- Branche : `spike/world-map-capitals`
- Statut : arbitrages ARB01 à ARB06 et positionnement de Tiverton validés ; intégration dans le spike, sans fusion.
- Révision de référence avant arbitrages : `105a0aa2a5f09869003cd6188d0d8af0b92c5b41`.
- Rapport antérieur : [WL07-consolidation-341.md](WL07-consolidation-341.md), conservé en historique.

## 1. Référentiels actifs

- `lab/world/assets/geometry/pilot.mjs`
- [WL07-destinations-340.csv](WL07-destinations-340.csv)
- 340 destinations : 50 métropoles, 214 villes et 76 villages. Une métropole par État ; 50 États et 12 régions.
- L'ancien CSV à 341 destinations est conservé comme instantané historique, non comme référentiel actif.

## 2. Arbitrages validés et appliqués

| Réf. | Décision | Résultat |
|---|---|---|
| ARB01 | Retirer Trenton (BB-D0090), promouvoir Atlantic City (BB-D0371) | Conflit de 44,91 km supprimé |
| ARB02 | Retirer Providence (BB-D0098), créer Tiverton (BB-D0399) | Conflit de 65,45 km supprimé ; deux exceptions validées |
| ARB03 | Retrait de Trenton | Conflit avec New York de 84,70 km supprimé |
| ARB04 | Conserver Dover et Philadelphia | Exception de 93,51 km autorisée |
| ARB05 | Conserver Topeka et Kansas City | Exception de 95,08 km autorisée |
| ARB06 | Conserver Dover et Baltimore | Exception de 95,28 km autorisée |

Atlantic City conserve S048-B1, X=1207,00, Y=345,00 ; seul V devient M. Tiverton : R10, RI, S169, M, X=1260,50, Y=278,00 ; GPS indicatif 41,625000 / -71,214000. Identifiants retirés BB-D0090 et BB-D0098 réservés, à ne pas réutiliser ; leurs données restent dans l'historique Git et le CSV à 341 destinations. BB-D0399 est un identifiant nouveau.

## 3. Répartition régionale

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
| R09 | 6 | 12 | 3 | 21 |
| R10 | 7 | 12 | 8 | 27 |
| R11 | 1 | 3 | 6 | 10 |
| R12 | 1 | 2 | 2 | 5 |
| Total | 50 | 214 | 76 | 340 |

## 4. Contrôles d'intégrité

340 entrées synchronisées, 340 identifiants uniques, 340 couples nom-territoire uniques, 340 positions dans la bonne surface terrestre, 340 rattachements région-territoire conformes, 340 GPS renseignés et dans les bornes numériques. Les 339 destinations conservées sont identiques à leur version antérieure, sauf la catégorie d'Atlantic City. Géométrie hors destinations strictement identique. Uniquement les trois fichiers d'intégration et de consolidation sont écrits.

## 5. Audit des distances

Méthode : Haversine (rayon 6371 km), coordonnées GPS indicatives. 57 630 paires non ordonnées ; 57 585 strictement au-dessus de 100 km ; 45 exceptions entre 80 et 100 km toutes autorisées. Aucun conflit inférieur à 80 km, aucune exception non arbitrée. Calculs sur la géographie réelle indicative, non sur la carte BB déformée.

Parmi les 42 exceptions précédemment validées, 40 subsistent ; deux disparaissent avec les retraits. ARB04, ARB05, ARB06 autorisent trois exceptions historiques restantes et ARB02 deux nouvelles. Total : 45.

| Destination A | Destination B | km | Validation |
|---|---|---:|---|
| Montpelier (VT) — BB-D0093 | Newport (VT) — BB-D0390 | 80,62 | Validation régionale antérieure |
| Lincoln (NE) — BB-D0064 | Omaha (NE) — BB-D0218 | 81,28 | Validation régionale antérieure |
| Augusta (ME) — BB-D0095 | Portland (ME) — BB-D0392 | 81,48 | Validation régionale antérieure |
| Johnson City (TN) — BB-D0334 | Asheville (NC) — BB-D0358 | 81,84 | Validation régionale antérieure |
| Boston (MA) — BB-D0096 | Tiverton (RI) — BB-D0399 | 82,53 | ARB02 |
| Raleigh (NC) — BB-D0085 | Fayetteville (NC) — BB-D0361 | 83,77 | Validation régionale antérieure |
| Greenville (SC) — BB-D0355 | Asheville (NC) — BB-D0358 | 83,79 | Validation régionale antérieure |
| Baton Rouge (LA) — BB-D0068 | Lafayette (LA) — BB-D0262 | 83,98 | Validation régionale antérieure |
| Mobile (AL) — BB-D0270 | Pensacola (FL) — BB-D0346 | 84,49 | Validation régionale antérieure |
| Montpelier (VT) — BB-D0093 | Plattsburgh (NY) — BB-D0385 | 84,57 | Validation régionale antérieure |
| Detroit (MI) — BB-D0111 | Toledo (OH) — BB-D0303 | 85,72 | Validation régionale antérieure |
| Huntsville (AL) — BB-D0271 | Lawrenceburg (TN) — BB-D0336 | 88,83 | Validation régionale antérieure |
| Dover (DE) — BB-D0089 | Salisbury (MD) — BB-D0372 | 88,85 | Validation régionale antérieure |
| Beaumont (TX) — BB-D0251 | Lake Charles (LA) — BB-D0261 | 88,92 | Validation régionale antérieure |
| Honolulu (HI) — BB-D0100 | Molokai (HI) — BB-D0136 | 89,62 | Validation régionale antérieure |
| Carbondale (IL) — BB-D0297 | Paducah (KY) — BB-D0327 | 89,97 | Validation régionale antérieure |
| Montauk (NY) — BB-D0388 | Tiverton (RI) — BB-D0399 | 90,08 | ARB02 |
| Elizabeth City (NC) — BB-D0363 | Newport News (VA) — BB-D0365 | 90,32 | Validation régionale antérieure |
| Lansing (MI) — BB-D0073 | Saginaw (MI) — BB-D0290 | 90,71 | Validation régionale antérieure |
| Philadelphia (PA) — BB-D0120 | Atlantic City (NJ) — BB-D0371 | 91,20 | Validation régionale antérieure |
| Concord (NH) — BB-D0094 | Brattleboro (VT) — BB-D0389 | 91,85 | Validation régionale antérieure |
| Madison (WI) — BB-D0072 | Rockford (IL) — BB-D0293 | 92,45 | Validation régionale antérieure |
| Santa Fe (NM) — BB-D0061 | Albuquerque (NM) — BB-D0195 | 92,59 | Validation régionale antérieure |
| Nashville (TN) — BB-D0081 | Bowling Green (KY) — BB-D0326 | 93,27 | Validation régionale antérieure |
| Dover (DE) — BB-D0089 | Philadelphia (PA) — BB-D0120 | 93,51 | ARB04 |
| Lansing (MI) — BB-D0073 | Grand Rapids (MI) — BB-D0286 | 94,23 | Validation régionale antérieure |
| Topeka (KS) — BB-D0065 | Kansas City (MO) — BB-D0114 | 95,08 | ARB05 |
| Dover (DE) — BB-D0089 | Baltimore (MD) — BB-D0119 | 95,28 | ARB06 |
| Bangor (ME) — BB-D0393 | Millinocket (ME) — BB-D0397 | 95,34 | Validation régionale antérieure |
| Minneapolis (MN) — BB-D0108 | St Cloud (MN) — BB-D0275 | 95,40 | Validation régionale antérieure |
| Williamsport (PA) — BB-D0378 | Elmira (NY) — BB-D0384 | 95,72 | Validation régionale antérieure |
| Newport (VT) — BB-D0390 | Berlin (NH) — BB-D0391 | 95,93 | Validation régionale antérieure |
| Augusta (ME) — BB-D0095 | Bangor (ME) — BB-D0393 | 96,66 | Validation régionale antérieure |
| Little Rock (AR) — BB-D0079 | Russellville (AR) — BB-D0323 | 97,01 | Validation régionale antérieure |
| Dover (DE) — BB-D0089 | Atlantic City (NJ) — BB-D0371 | 97,18 | Validation régionale antérieure |
| Jonesboro (AR) — BB-D0322 | Memphis (TN) — BB-D0330 | 97,23 | Validation régionale antérieure |
| Columbus (OH) — BB-D0076 | Mansfield (OH) — BB-D0304 | 97,62 | Validation régionale antérieure |
| Valdosta (GA) — BB-D0342 | Waycross (GA) — BB-D0344 | 97,75 | Validation régionale antérieure |
| Atlanta (GA) — BB-D0082 | Athens (GA) — BB-D0343 | 97,79 | Validation régionale antérieure |
| Norfolk (NE) — BB-D0219 | Sioux City (IA) — BB-D0307 | 98,25 | Validation régionale antérieure |
| Florence (SC) — BB-D0356 | Myrtle Beach (SC) — BB-D0357 | 98,48 | Validation régionale antérieure |
| Richmond (VA) — BB-D0086 | Newport News (VA) — BB-D0365 | 98,69 | Validation régionale antérieure |
| Salem (OR) — BB-D0052 | Eugene (OR) — BB-D0142 | 98,69 | Validation régionale antérieure |
| Jacksonville (FL) — BB-D0116 | Gainesville (FL) — BB-D0348 | 99,40 | Validation régionale antérieure |
| Springfield (IL) — BB-D0074 | Peoria (IL) — BB-D0294 | 99,70 | Validation régionale antérieure |

### Paires retirées de l'inventaire des conflits

| Destination A | Destination B | km |
|---|---|---:|
| Trenton (NJ) — BB-D0090 | Philadelphia (PA) — BB-D0120 | 44,91 |
| Boston (MA) — BB-D0096 | Providence (RI) — BB-D0098 | 65,45 |
| Trenton (NJ) — BB-D0090 | New York (NY) — BB-D0122 | 84,70 |
| Trenton (NJ) — BB-D0090 | Atlantic City (NJ) — BB-D0371 | 99,70 |
| Providence (RI) — BB-D0098 | Montauk (NY) — BB-D0388 | 99,18 |

### Paires proches du seuil (100 < d <= 101 km)

| Destination A | Destination B | km |
|---|---|---:|
| Cedar Rapids (IA) — BB-D0308 | Dubuque (IA) — BB-D0310 | 100,84 |
| Albany (NY) — BB-D0380 | Brattleboro (VT) — BB-D0389 | 100,29 |
| Nantucket (MA) — BB-D0398 | Tiverton (RI) — BB-D0399 | 100,34 |

## 6. Réserves de lisibilité

Seuil indicatif de présélection : distance entre centres < 13 unités BB ; pas une règle UX validée ni un test réel du Lab. La paire Trenton/Philadelphia (3,99 unités) disparaît. Restent :

| Destination A | Destination B | Unités BB | km GPS |
|---|---|---:|---:|
| Phoenix (AZ) — BB-D0060 | Prescott (AZ) — BB-D0191 | 11,66 | 126,13 |
| New York (NY) — BB-D0122 | Montauk (NY) — BB-D0388 | 12,80 | 176,19 |

Tiverton ne crée aucun rapprochement inférieur à ce seuil. La précision GPS réelle, les collisions d'icônes et de libellés, et le comportement dans le Lab n'ont pas été qualifiés. Aucun déplacement supplémentaire, aucune modification de la géométrie, main ou Jira.

## 7. Verdict

GO fonctionnel et documentaire du référentiel de 340 destinations selon les règles et exceptions approuvées, sous réserve de la précision des GPS indicatifs. Qualification visuelle et technique du Lab non effectuée ; pas de GO de publication sur main. Aucun développement ni fusion autorisés par cette validation.
