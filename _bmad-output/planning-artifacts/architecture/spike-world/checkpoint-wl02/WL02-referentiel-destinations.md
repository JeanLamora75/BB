# BB World Lab — WL02 : référentiel des destinations

**Statut : VALIDÉ PAR LE PORTEUR — WL02 clôturée (spike), 8 décembre 2026.**
Agent : Mary, Business Analyst BMAD (version cible 6.12.4).
Branche : `spike/world-lab-w05`. Cadrage WL01 : commit `67b7db8cf0cb19ea3949f4f6204a697d350caf91`.
Gabarit maître W05 : blob Git `bfbb99474943bd144cf90d0a69814dfd9a62683f`.

## 1. Décisions et méthode validées

- Cible cumulative : 50, 250, 500 puis environ 1 000 destinations. Préserver les identifiants et positions validés.
- Pendant le spike, exclusivement des villes et lieux réels ; afficher les noms américains. Conserver un champ distinct pour le futur nom BB, vide à ce stade. Pas de renommage, de désignation fictive, de collecte de latitude/longitude réelle ni de métadonnées américaines supplémentaires.
- Critères de sélection WL02.1 (pondérations indicatives) : répartition territoriale 30 %, intérêt ludique 25 %, cohérence géographique 20 %, lisibilité 15 %, potentiel narratif 10 %.
- Répartition hybride WL02.2 : simulation initiale de 1 000 destinations avec socle de 10 par entité géométrique (540), puis allocation des 460 restantes proportionnellement à la racine carrée de la superficie vectorielle ; arrondi par plus forts restes. Quotas V1 expérimentaux et ajustables, non définitifs. Tenir compte de la densité, de la forme, de la fragmentation et de l'intérêt ludique ; éviter la saturation des petites entités. DC sans géométrie : aucune destination géolocalisée. Les 54 entités géométriques ne sont pas les régions de navigation.
- Positionnement approximatif directement dans le référentiel SVG 1448 × 1086, dans une surface du territoire prévu ; préserver autant que possible les positions relatives, les caractères côtiers et insulaires. Aucun déplacement pour résoudre la lisibilité des marqueurs. Aucun besoin de couvrir chaque fragment.
- Les 55 entités, 222 surfaces, géométries, identifiants et rattachements du gabarit maître restent immuables. Données de destination séparées du SVG.

## 2. Corpus validé

Fichier de référence : [WL02-destinations-50.csv](WL02-destinations-50.csv), UTF-8, séparateur virgule, huit champs : id (stable), nom_americain, nom_bb (vide), categorie, territoire, surface, x, y (unités SVG).

| Catégorie | Code | Effectif |
|---|---|---:|
| Capitale/métropole | M | 8 |
| Ville importante | V | 15 |
| Petite ville/village | P | 20 |
| Lieu particulier | L | 7 |
| Total | | 50 |

| Territoire | Effectif |
|---|---:|
| CA | 6 |
| TX | 6 |
| NY | 5 |
| FL | 5 |
| IL | 4 |
| CO | 4 |
| MT | 3 |
| LA | 3 |
| AK | 3 |
| HI | 3 |
| RI | 2 |
| KS | 2 |
| IND-01 | 2 |
| IND-04 | 2 |
| Total | 50 |

Remplacements WL02.4b validés : 044 Fort Adams, 047 Grand Marais, 048 Grand Portage, 049 Ocracoke, 050 Cape Hatteras Lighthouse. Les rattachements aux autonomies sont des adaptations BB, non des correspondances administratives réelles. Corpus de lieux réels retenus ; pas de certification américaine exhaustive revendiquée. Références générales proposées : [Census Gazetteer](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html), [USGS GNIS](https://www.usgs.gov/tools/geographic-names-information-system-gnis), [NPS](https://www.nps.gov/).

## 3. Audit WL02.5

Contrôles réexécutés sur les polygones originaux du SVG maître et catalogue des entités : 50 identifiants uniques, 50 noms uniques, 50 positions distinctes, 50 points dans exactement une surface du territoire prévu, marge d'une unité SVG dans les quatre directions cardinales pour chacun, 0 échec. 14 territoires et 28 surfaces utilisés. Dix positions pilotes conservées (001, 007, 013, 018, 027, 037, 040, 044, 047, 049). Aucune coordonnée réelle collectée. Les positions sont expérimentales et validées pour le spike, non géoréférencées.

Paires distantes de moins de 25 unités SVG (distance euclidienne) :

| Destinations | Distance |
|---|---:|
| Jamestown / Fort Adams | 4,03 |
| San Francisco / Fort Point | 15,89 |
| Marfa / Fort Davis | 16,40 |
| Tampa / Cedar Key | 18,34 |
| Springfield / Galena | 19,14 |
| Ocracoke / Cape Hatteras Lighthouse | 19,91 |
| Chicago / Cairo | 21,05 |
| Marfa / Alpine | 22,36 |

Ces cas ne sont pas bloquants ; ils alimentent les tests de lisibilité et d'interaction WL03. Les aperçus conversationnels simplifiés ne sont pas des cartes certifiées. Los Angeles reste sur S198, position pilote validée ; fidélité géographique approximative assumée. Aucun test runtime ou mobile réalisé.

## 4. Transmission à Sally — WL03

- Monde intégralement visible dès le début, carte mondiale réservée aux régions accessibles/verrouillées : aucun nom ni marqueur de destination en mode joueur.
- Clic sur une région accessible : carte régionale présentant États/pays, frontières et destinations nommées directement sélectionnables. Pas d'écran intermédiaire État.
- Clic sur une destination : équipes disponibles, choix adverse, lancement simulé.
- À définir : regroupement des entités en régions de navigation, marqueurs, zoom, interaction tactile, lisibilité, identité portulan. Pas de décision d'architecture imposée.
- Les 50 destinations sont un corpus de test, pas la liste des villes accessibles au lancement. Les règles de progression réelles restent hors spike.
- Entrées : [WL01](../checkpoint-wl01/WL01-cadrage-fonctionnel.md), [SVG maître](../checkpoint-w05/W05-maitre.svg), [catalogue](../checkpoint-w05/catalogue-55-entites.json), [surfaces](../checkpoint-w05/surfaces-222.csv), CSV du présent checkpoint.

## 5. Registre de clôture

WL02.1 méthode, WL02.2 répartition, WL02.3 sélection (réserves ensuite traitées), WL02.4a simplification selon directives du porteur, WL02.4b remplacements, WL02.4c dix positions, WL02.4d cinquante positions et clarification monde/régions, WL02.5 audit et consolidation : validés par le porteur. Autorisation explicite de sauvegarder les deux livrables sur la branche dédiée et clôturer WL02. Aucun changement de main, Jira ou du gabarit géographique, aucun développement, aucune nouvelle recherche externe lors de la consolidation. WL03 non démarrée. Arborescence de checkpoint provisoire, pas une architecture d'intégration homologuée.
