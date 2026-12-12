# BB — World Map : référentiel UX et lancement TER01

Sally — UX Designer BMAD v6.12.4 | 12 décembre 2026 | Spike

WM-UX01 : clôturé par validation humaine des 80 décisions. WM-UX02.1 : cadrage expérimental engagé, production bloquée. Branche dédiée issue de spike/world-map-roads ; main et Jira hors périmètre.

## Constats vérifiés et réserves

- pilot.mjs (blob 3f84b7df097843a6ad2e7a56dfd8fdfd8ac7febe) : 12 régions, 55 territoires dont DC sans surface ni affectation, 222 surfaces, 224 anneaux, 8305 points de contour, 340 destinations dans le fichier audité. Toutes les surfaces et destinations sont affectées, sans double affectation de territoire. R01 contient 28 destinations (4 M, 18 V, 6 P). Enveloppe R01 [80,62,340,658] ; R02 [263,100,544,465] ; R03 [258,351,469,629]. Les contours R01 touchent ou croisent ceux de R02 et R03 ; pas de certification topologique exhaustive. Les distances X/Y ne sont pas des kilomètres.
- app.mjs et renderer.mjs : sélection d'une carte et des seules surfaces de la région active ; asset-loader.mjs : remplacement du fond. Transformation affine uniforme monde/image/écran existante. Les limites internes de caméra ne sont pas certifiées, modules dist/world absents des chemins consultés.
- manifest.json (blob 725607629835a5a7d8c4e1f8475b14f0b32ce62b) : R01 standard et HD 1530×2010, 3 pixels/unité ; 11 des 12 régions ont des dimensions identiques standard/HD. Le choix de profil n'est pas directement déclenché par le zoom. Les marqueurs M/V/P/L gardent une largeur CSS de 44/36/30/30 px ; cible fixe 44×44. Les routes possèdent déjà une hystérésis 2,2/1,8. Aucun test navigateur ou performance réalisé.
- Catalogue WL03 (blob 29b17f65c127679dd8e83d03615d5429714e4e92) : 32 ressources historiques (2 parchemins, 2 océans, 8 reliefs, 8 forêts, 4 destinations, 8 ornements). B06-V3/B07-V3 colorisent le parchemin par unité administrative, composent des décors sur masques, répètent la mer par symétrie ; C05-V2 harmonise sans nouveau relief topographique. La filiation binaire exacte des WebP runtime reste non certifiée.

## Décisions validées (80)

### WM-UX01.1 — Géométrie générale de R00

| ID | Décision validée |
|---|---|
| WM-GEO-D01 | R00 constitue le référentiel géographique commun du monde. |
| WM-GEO-D02 | Les douze régions sont des zones de consultation d'un même monde. |
| WM-GEO-D03 | Les coordonnées des destinations restent inchangées. |
| WM-GEO-D04 | Les contours géographiques existants sont conservés à ce stade. |
| WM-GEO-D05 | La résolution graphique est indépendante du référentiel de coordonnées. |
| WM-GEO-D06 | Les territoires voisins sont visibles lorsque le cadrage le permet. |
| WM-GEO-D07 | Le verrouillage d'une région ne provoque pas sa disparition géographique. |
| WM-GEO-D08 | Les véritables étendues d'eau de BB sont préservées. |
| WM-GEO-D09 | Les frontières administratives sont distinctes du traitement artistique des paysages. |
| WM-GEO-D10 | Aucun nouveau fond cartographique définitif n'est produit avant la validation du système de composition. |

### WM-UX01.2 — Découpage et positionnement des régions

| ID | Décision validée |
|---|---|
| WM-GEO-D11 | Conservation de l'affectation actuelle des territoires aux douze régions. |
| WM-GEO-D12 | Les enveloppes géographiques ne constituent pas des limites de rendu. |
| WM-GEO-D13 | Distinction entre région active, zone visible et zone interactive. |
| WM-GEO-D14 | Toute surface terrestre présente dans le champ de vision doit être représentée. |
| WM-GEO-D15 | Les régions verrouillées conservent leur représentation géographique. |
| WM-GEO-D16 | Les paysages doivent présenter une continuité artistique aux frontières des régions. |
| WM-GEO-D17 | Le voisinage spatial reste indépendant des autorisations de déplacement WL08. |
| WM-GEO-D18 | Les régions insulaires et isolées conservent leur positionnement mondial actuel. |
| WM-GEO-D19 | Aucun territoire terrestre ne doit être remplacé par de l'océan pour compléter un cadrage. |
| WM-GEO-D20 | R01, R02 et R03 serviront de premier périmètre de vérification de la continuité régionale. |

### WM-UX01.3 — Coordonnées et projections

| ID | Décision validée |
|---|---|
| WM-GEO-D21 | Conservation du référentiel mondial X/Y existant. |
| WM-GEO-D22 | Séparation des coordonnées mondiales, graphiques et écran. |
| WM-GEO-D23 | Conservation du principe de transformation affine uniforme. |
| WM-GEO-D24 | Aucune déformation des territoires pour les adapter à l'écran. |
| WM-GEO-D25 | Abandon du principe de rendu exclusivement limité à la région active. |
| WM-GEO-D26 | Étude d'une composition simultanée de plusieurs ressources cartographiques. |
| WM-GEO-D27 | Conservation d'un référentiel commun pour les routes et destinations. |
| WM-GEO-D28 | Possibilité de produire des ressources graphiques de résolutions différentes sur une même emprise. |
| WM-GEO-D29 | Aucune nouvelle projection géographique terrestre imposée à BB à ce stade. |
| WM-GEO-D30 | Qualification des raccords graphiques et des contraintes mémoire avant le choix définitif du format des ressources. |

### WM-UX01.4 — Dimensions et résolution

| ID | Décision validée |
|---|---|
| WM-GEO-D31 | Dissocier les profils de qualité graphique des niveaux de détail cartographiques. |
| WM-GEO-D32 | Le zoom doit permettre l'affichage de ressources plus détaillées. |
| WM-GEO-D33 | Ne pas considérer le profil HD actuel comme suffisant. |
| WM-GEO-D34 | Expérimenter les densités graphiques ×6 et ×9. |
| WM-GEO-D35 | Étudier une pyramide de niveaux de détail cartographiques. |
| WM-GEO-D36 | Étudier le découpage des textures en tuiles. |
| WM-GEO-D37 | Charger prioritairement les ressources nécessaires au champ de vision. |
| WM-GEO-D38 | Préserver le référentiel mondial lors des changements de résolution. |
| WM-GEO-D39 | Qualifier les budgets mémoire avant toute généralisation. |
| WM-GEO-D40 | Privilégier la richesse artistique réelle à l'augmentation artificielle du nombre de pixels. |

### WM-UX01.5 — Fonds cartographiques

| ID | Décision validée |
|---|---|
| WM-GEO-D41 | Abandon du parchemin colorisé par territoire comme fond principal. |
| WM-GEO-D42 | Adoption d'une composition graphique fondée sur les biomes. |
| WM-GEO-D43 | Indépendance des paysages vis-à-vis des frontières administratives. |
| WM-GEO-D44 | Constitution d'une bibliothèque de textures de terrain. |
| WM-GEO-D45 | Introduction de transitions naturelles entre les biomes. |
| WM-GEO-D46 | Composition des reliefs en ensembles paysagers cohérents. |
| WM-GEO-D47 | Composition de la végétation en massifs, lisières et zones de transition. |
| WM-GEO-D48 | Refonte du traitement maritime et littoral. |
| WM-GEO-D49 | Séparation des ornements et des fonds géographiques. |
| WM-GEO-D50 | Validation d'une composition statique de référence avant toute animation. |

### WM-UX01.6 — Illustrations

| ID | Décision validée |
|---|---|
| WM-GEO-D51 | Abandon des tailles fixes des illustrations de destinations à tous les niveaux de zoom. |
| WM-GEO-D52 | Introduction d'une croissance progressive et plafonnée des illustrations. |
| WM-GEO-D53 | Renforcement de la hiérarchie graphique entre capitales, villes et villages. |
| WM-GEO-D54 | Production de ressources sources adaptées aux futurs agrandissements. |
| WM-GEO-D55 | Conservation des coordonnées et des ancrages géographiques des destinations. |
| WM-GEO-D56 | Adaptation des zones interactives aux dimensions des illustrations. |
| WM-GEO-D57 | Gestion des collisions à partir des véritables emprises graphiques. |
| WM-GEO-D58 | Priorité d'affichage aux destinations importantes plutôt qu'aux regroupements numériques. |
| WM-GEO-D59 | Intégration paysagère des destinations par leurs fondations, ombres et raccordements routiers. |
| WM-GEO-D60 | Séparation du dimensionnement des éléments naturels, interactifs et décoratifs. |

### WM-UX01.7 — Zoom et caméra

| ID | Décision validée |
|---|---|
| WM-GEO-D61 | Conservation des mécanismes existants de manipulation de la carte. |
| WM-GEO-D62 | Adoption du principe d'une caméra observant un monde géographique continu. |
| WM-GEO-D63 | Les régions constituent des cadrages et non des limites physiques de rendu. |
| WM-GEO-D64 | Introduction de quatre niveaux de détail artistiques expérimentaux. |
| WM-GEO-D65 | Déclenchement des détails selon l'échelle effective de consultation. |
| WM-GEO-D66 | Conservation de la cohérence entre les couches lors des changements de zoom. |
| WM-GEO-D67 | Restauration des cadrages précédents lors des retours de navigation. |
| WM-GEO-D68 | Séparation des limites fonctionnelles et des limites de déplacement de la caméra. |
| WM-GEO-D69 | Introduction de transitions stables entre les niveaux de détail, notamment par hystérésis. |
| WM-GEO-D70 | Priorité à la qualité du rendu statique et à la fluidité de navigation avant les animations décoratives. |

### WM-UX01.8 — Composition cible

| ID | Décision validée |
|---|---|
| WM-GEO-D71 | Adoption de la direction artistique Living Fantasy Atlas. |
| WM-GEO-D72 | Adoption d'une composition cartographique organisée en couches fonctionnelles et graphiques. |
| WM-GEO-D73 | Conservation d'une représentation 2D enrichie. |
| WM-GEO-D74 | Priorité aux paysages naturels et à leur continuité. |
| WM-GEO-D75 | Utilisation du secteur Oregon – Californie – Nevada comme laboratoire artistique. |
| WM-GEO-D76 | Qualification de la continuité régionale sur R01, R02 et R03. |
| WM-GEO-D77 | Constitution progressive du nouveau catalogue graphique selon les besoins du pilote. |
| WM-GEO-D78 | Validation humaine des véritables assemblages graphiques intermédiaires. |
| WM-GEO-D79 | Qualification du prototype à partir des douze critères visuels proposés. |
| WM-GEO-D80 | Aucune généralisation mondiale avant validation artistique et technique du pilote. |

## Cible consolidée

Living Fantasy Atlas : monde médiéval fantastique peint, 2D enrichie, statique avant animations. 12 couches logiques : géométrie, hydrographie, biomes/terrain, reliefs, végétation, routes, destinations, frontières, libellés, ornements, interactions, interface. Pas d'obligation de 12 couches techniques. Quatre LOD expérimentaux (monde/région/local/approfondi), densités indicatives 2/3/6/9 px par unité. Tuilage, budgets mémoire et raccords à qualifier. Croissance plafonnée des destinations (hypothèses M 44→112, V 36→80, P 30→48 px CSS ; sources carrées transparentes indicatives 512/384/256). Région active, champ visible et accès fonctionnels séparés. Géométrie, coordonnées et règles WL08 préservées. Pilote Oregon–Californie–Nevada, continuité R01/R02/R03. Pas de généralisation avant validation.

### Grille du futur prototype (non exécutée)

- [ ] La carte reste belle sans interface ni libellés.
- [ ] Les territoires ne ressemblent plus à du parchemin colorisé.
- [ ] Les biomes sont immédiatement reconnaissables.
- [ ] Les transitions paysagères sont naturelles.
- [ ] Les régions voisines apparaissent correctement.
- [ ] Les reliefs semblent appartenir au terrain.
- [ ] L'océan ne présente pas de répétition évidente.
- [ ] Les capitales possèdent une véritable présence visuelle.
- [ ] Les routes sont visibles sans écraser le paysage.
- [ ] Le zoom ×3.5 révèle des détails supplémentaires.
- [ ] Aucune coordonnée fonctionnelle n'est modifiée.
- [ ] La navigation demeure fluide sur le PC de test.

## WM-UX02 — Fonds de territoires et biomes

Plan court : .1 prairie TER01 ; .2 sol forestier TER02, terrain rocheux TER03, terrain aride TER04 ; .3 transitions ; .4 application au secteur pilote ; .5 validation au zoom. Identifiants de travail, non enregistrés V2.

### WM-UX02.1 — TER01, cahier d'essai (proposition Sally, non validé artistiquement)

- Première matière : prairie tempérée, vue verticale cartographique, sans horizon ni perspective de paysage. Peinture médiévale fantastique de qualité, verts olive/sauge et herbes sèches par touches ; couleur indicative #91a66c, ombres #647e4c, lumières #c0c58c, sol #ad9b70. Variations de grandes et petites échelles, herbe basse et zones de terre discrètes ; pas de grands objets, fleurs dominantes, chemins, eau, arbres, relief montagneux, texte, cadre ni frontière. Lumière diffuse cohérente, contraste modéré pour futures routes et villes.
- Hypothèse expérimentale : deux textures sources opaques 1024×1024, mêmes contraintes, A peinture fantastique (prioritaire), B semi-réaliste peinte. Bords raccordables, vérification mosaïque 2×2, absence de motif répétitif visible, détail natif à 100 %, comparaison à échelle égale et zoom simulé. Densités ×6/×9 à tester ultérieurement sur emprise réelle, pas de simple agrandissement artificiel. Aucun candidat produit.
- Moteur imposé : BB-GFX V2. Référence main docs/BB-GFX-V2-REFERENCE.md (blob 2f4c55615a54bfb5760ead2f6abd4929c3ea4529) ; registre scripts/portraits/v2/registry.json (blob ed94333b1092d02bfafaa2bbc505c82891494e5e). Catégories cartographiques absentes ; background est une catégorie de présentation, aptitude à la cartographie non qualifiée. Le protocole est centré sur les composants anatomiques ; règles communes de provenance, intégrité, composition Pillow et validation humaine à respecter, applicabilité des autres règles à expliciter, jamais déclarer une règle bloquée conforme.
- Adaptation minimale proposée : vérifier la réutilisation des primitives V2 de résolution immuable, composition et preuves pour un fond opaque ; définir un seul contrat terrain cartographique exploratoire (gabarit, dimensions, format, empreintes, raccord, échelle, provenance), un manifeste et un catalogue ciblés, puis produire un candidat via V2. Ne pas modifier le moteur portrait ni étendre le registre global sans nécessité démontrée. Aucun V1, aucune génération IA de substitution, aucun PNG Base64. Aucun manifeste/catalogue opérationnel ni commit source complet de production n'est encore disponible. Aucune exécution graphique engagée.
- Production nominale sur main et workflow CLEAN-06 nécessitent autorisation spécifique ; non couverts par la demande de sauvegarde sur branche dédiée. Prochaine action : lever le blocage de contrat V2 pour TER01, puis présenter les véritables assemblages Pillow à validation humaine. Aucun développement applicatif ni changement Jira.

## Sources

Branche auditée spike/world-map-roads : lab/world/assets/geometry/pilot.mjs, lab/world/assets/manifest.json, lab/world/{app,renderer,asset-loader,interaction,labels,road-layer}.mjs, lab/world/style.css ; scripts/world/catalogues/wl03.json ; scripts/world/spike/historical/{b06_v3,b07_v3,c05_v2}.py. Référentiel V2 sur main et GRAPHICS-PRODUCTION-PROTOCOL.md. Les constats portent sur les fichiers consultés, pas sur une certification de la version locale du joueur.
