# WL04 — Contrats techniques CT01–CT26

Date : 8 décembre 2026 | Agent : Winston, Architecte BMAD v6.12.4 | Projet BB — spike.

Statut : WL04.1–WL04.9 validées par le porteur ; WL04.10 préparée, soumise à validation. Aucun développement ni publication autorisés.

## CT01–CT03 — Référentiels

CT01 : GitHub fichiers/code/livrables, Jira backlog. W05 géométrie, W06 clôture, WL01 expérience, WL02 corpus, WL03 découpage et art, WL04 architecture. Commit `4fdc0dea347963b810c256acf9357074cbc74398`, blob maître `bfbb99474943bd144cf90d0a69814dfd9a62683f`. Ne pas confondre blob Git et SHA-256 du SVG régional dérivé.

CT02 : viewBox 0 0 1448 1086 ; 222 surfaces, 8 305 sommets recensés, 55 entités dont 54 géométriques (50 États + 4 autonomies), DC sans géométrie, 50 destinations. Les dérivés ne remplacent jamais le maître. Contrôler empreintes et rattachements avant intégration.

CT03 : registre régional validé WL03 (R00 = vue monde, pas une région).

| Région | Territoires | Surfaces | Pilote | Cible indicative |
|---|---|---:|---:|---:|
| R01 Pacifique | WA OR CA NV |30|6|85|
| R02 Rocheuses | ID MT WY UT CO |7|7|104|
| R03 Sud-Ouest | AZ NM IND-02 |6|0|53|
| R04 Grandes Plaines | ND SD NE KS OK |12|2|105|
| R05 Golfe du Mexique | TX LA MS AL |27|9|87|
| R06 Grands Lacs | MN WI MI IL IN OH IND-01 |12|6|124|
| R07 Centre-Est | IA MO AR KY TN |10|0|93|
| R08 Sud-Est | GA FL SC NC IND-04 |31|7|87|
| R09 Atlantique central | VA WV MD DE NJ PA IND-03 |16|0|113|
| R10 Nord-Est | NY VT NH ME MA CT RI |26|7|105|
| R11 Alaska | AK |35|3|27|
| R12 Hawaï | HI |10|3|17|

Chaque territoire géométrique appartient à une seule région ; chaque surface conserve son territoire. Les trois régions sans destination pilote restent navigables si accessibles. Les cibles sont indicatives.

## CT04–CT07 — Données et versions

CT04 — CSV WL02 inchangé, UTF-8 : `id,nom_americain,nom_bb,categorie,territoire,surface,x,y`. id stable unique ; nom américain affiché pendant le spike, nom_bb vide ; M/V/P/L ; territoire et surface existants et concordants ; x/y finis en unités maître, point dans la surface prévue. Région dérivée du territoire ; disponibilité et équipes externes. Aucun lat/long, aucun renommage.

CT05 — Région : regionId, name, territoryIds, surfaceIds, geometryBounds, viewBounds, assetIds. geometryBounds couvre toutes les surfaces ; viewBounds reprend le cadrage artistique contrôlé, distinct de l’emprise brute. Pas de coordonnées de cadrage inventées.

CT06 — Ressource : assetId, category (GEO/SRC/REV/REF/RUN), sourceAssetIds, version, mapId si applicable, geometryVersion, format, width, height, profile, bounds, transform, bytes, sha256, path. Pour un fond RUN : dimensions positives, chemin relatif autorisé, empreinte du contenu, transformation inversible et référence géométrique exacte obligatoires ; pour les sources non cartographiques, bounds/transform non applicables. Pas de chemins locaux absolus.

CT07 — Manifeste de session : version de schéma, moteur, géographie et empreinte, découpage régional, corpus, référence artistique, ensemble de ressources RUN et profils, transformations. Figé pendant la session. N’accepter que des ensembles compatibles ; nouvelle version activée à transition sûre, ancienne version conservée si nouvelle incomplète.

## CT08–CT09 — Patrimoine graphique

CT08 : B04-M01, V01, P01, L01, chacun documenté 1536 × 1024 RGBA. Dérivés à préparer ; déterminer l’emprise alpha et l’ancrage réel avant utilisation. Pas de nouvelle iconographie sans validation.

CT09 : 32 originaux (4 textures, 8 montagnes, 8 forêts, 4 marqueurs, 8 ornements) ; 6 R1 préférées (4 textures, F06/F08). Originaux préservés. C05-V2 = 13 preuves artistiques, pas des fonds runtime imposés. Recomposition sans marqueurs/noms/états dynamiques si nécessaire, avec scripts validés et validation visuelle. Pas de certification BB-GFX V2 acquise.

| Carte | Version source | Dimensions documentées | Mémoire RGBA théorique (Mio) |
|---|---|---|---:|
| R00 — Monde | B06-V3 | 2896 × 2386 | 26.36 |
| R01 — Pacifique | B07-V3 | 1530 × 2226 | 12.99 |
| R02 — Rocheuses | C01 | 1233 × 1675 | 7.88 |
| R03 — Sud-Ouest | C01 | 1023 × 1414 | 5.52 |
| R04 — Grandes Plaines | C01 | 1242 × 2084 | 9.87 |
| R05 — Golfe du Mexique | C02-V2 | 2094 × 1703 | 13.60 |
| R06 — Grands Lacs | C02-V2 | 1437 × 1703 | 9.34 |
| R07 — Centre-Est | C02-V2 | 1710 × 1550 | 10.11 |
| R08 — Sud-Est | C03-V2 | 1320 × 1640 | 8.26 |
| R09 — Atlantique central | C03-V2 | 1417 × 1250 | 6.76 |
| R10 — Nord-Est | C03-V2 | 1434 × 1421 | 7.77 |
| R11 — Alaska | C04-V2 | 1722 × 1391 | 9.14 |
| R12 — Hawaï | C04-V2 | 1620 × 1350 | 8.34 |

Atlas entier théorique : 135,94 Mio (hors GPU/copies/DOM). Fond mondial 2896×2386, différent du ratio maître ; 214 pixels de différence verticale par rapport au maître ×2, sans répartition de marge démontrée.

## CT10–CT18 — Interfaces logiques

| CT | Module | Entrées | Sorties / opérations | Contraintes |
|---|---|---|---|---|
| CT10 | WorldRepository | Sources versionnées | Données validées et indexées, recherche région/territoire/surface/destination | Lecture seule ; erreurs explicites |
| CT11 | MapCamera | Emprise, viewport, centre, zoom | fit, worldToScreen, screenToWorld, zoomAt, pan, recenter, resize, getVisibleBounds, getMatrix, getInverseMatrix | Calcul pur, aucune mutation source |
| CT12 | MapRenderer | Scène, caméra, ressources, groupes, états | Rendu image+SVG+HTML ; mise à jour ciblée | Pas de décision gameplay ; décor n’intercepte pas les clics |
| CT13 | MapInteraction | Pointer Events, clavier, contrôles | selectRegion, selectDestination, selectCluster, inspectTerritory, panBy, zoomAt, recenter, cancelGesture, navigateBack | Un geste = une intention ; pas de clic après pan/pinch |
| CT14 | MapDensity | Candidats projetés, tailles et historique de groupes | getVisibleCandidates, projectCandidates, detectCollisions, buildClusters, resolveCluster, resolveLabels, getDensityDiagnostics | Calcul déterministe à état égal ; pas de mutation WL02 |
| CT15 | WorldSimulation | Corpus et scénario | États d’accès, équipes fictives, match simulé | Pas de progression réelle, réseau multijoueur ni moteur sportif |
| CT16 | AssetLoader | Manifeste, demande, profil | loadManifest, loadAsset, loadMap, prefetchMap, selectVariant, cancelRequest, releaseMap, getCacheStatus, evictUnusedAssets, getLoadingDiagnostics | Validation, déduplication, dernière demande valide seule active |
| CT17 | WorldDiagnostics | Événements et mesures | Rapport exportable de contexte et résultats | Instrumentation désactivable, pas de données fictives annoncées mesurées |
| CT18 | Navigation | État courant, intention, disponibilité | Transition validée, contexte mémorisé | Orchestration centralisée, pas de vue État |

Les noms de fonctions sont des contrats conceptuels ; signatures TypeScript détaillées à établir à l’implémentation dans ces limites, pas de nouveau service. Dépendances : src/world pur (ES2022, pas de DOM), lab/world DOM et modules compilés, scripts/world hors runtime.

## CT19 — Mathématiques

Repères : E01 maître (origine haut-gauche, x droite, y bas), E02 région, E03 image pixels natifs, E04 écran px CSS. Région locale p_r=p_m−(x0,y0). Cadrage s0=min(W/w,H/h), zoom z, s=s0*z ; centre maître c et centre écran v : t=v−s*c. Transformation p_e=s*p_m+t, inverse p_m=(p_e−t)/s. Matrice homogène T=[[s,0,tx],[0,s,ty],[0,0,1]]. Image : p_a=A_i p_m ; rendu p_e=T A_i^(-1) p_a. A_i documentée par carte/variante, non inventée ; si transformation non affine nécessaire, bloquer et arbitrer, pas de déformation du maître. Zoom à ancrage a : t’=a−s’*p_m. Bornage en coordonnées locales du rectangle affichable : si L≤W centrer, sinon W−L≤tx≤0 ; idem vertical. Recalcul après resize à partir du centre maître et zoom relatif.

Événements clientX/clientY : conversion avec matrice SVG effective getScreenCTM inverse directement en repère maître si elle inclut les transformations requises ; alternative locale après soustraction du conteneur puis inverse T. Ne pas cumuler ces deux corrections. DPR réservé au choix de résolution. Précision décimale, aucun arrondi réinjecté ; rejeter valeurs non finies, échelle nulle et matrice non inversible.

Tolérances expérimentales : aller-retour ≤1e-6 unité SVG ; ancrage théorique/rendu ≤0,5 px CSS ; après 1000 allers-retours ≤0,001 unité SVG ; zéro modification des positions et zéro déformation géométrique non uniforme. Tolérance raster à déterminer sur les images, distincte de l’erreur mathématique.

## CT20–CT22 — Interactions, densité, navigation

CT20 : monde zoom 1–3, région 1–6, seuil déplacement 5 px souris/10 px tactile, cible 44×44 px CSS, pas de rotation/inertie initiale. Sélection au relâchement, annulation si déplacement/pincement/cancel. Suivi pointeurs ; après pinch, aucun clic résiduel. SVG natif et calcul géométrique complémentaire ; priorité interface > destination/groupe > région > inspection > fond. Micro-surfaces non cibles indépendantes ; accès alternatif par liste. Clavier, focus visible, libellés accessibles, états verrouillés non uniquement colorés. Panneau latéral PC / inférieur mobile ; scroll indépendant, retour conserve centre/zoom.

CT21 : projeter candidats dans l’espace CSS, détecter chevauchement de zones réelles, créer ensembles de collisions, recontrôler collisions entre groupes et singles jusqu’à résolution ou liste. Cible circulaire de référence : former à d<48, maintenir jusqu’à 56, dissoudre à d>56 px ; équivalent rectangulaire avec marges à qualifier. Membres uniques, identifiant déterministe (région + IDs triés), compte exact, accessibleCount, emprise maître, ancre écran (préférer membre si centroïde en mer), état accessible/mixte/verrouillé ; aucun groupe interrégional. Hystérésis dépend de l’état précédent. Zoom ciblé en une opération si utile ; liste immédiate possible, obligatoire si zoom insuffisant. Priorité labels : sélection, focus/survol, M, V, P/L (ID stable départage). Ne jamais supprimer l’accès à une destination à cause d’un label. Pas de déplacement des positions.

CT22 : R00 → région accessible → destination et équipes → défi simulé ; 3 sélections nominales, 4 si résolution de groupe. Retour inverse avec contexte. Région verrouillée : info, pas de transition ; destination verrouillée : info ; destination sans équipe : fiche valide, aucun défi. Réinitialisation du scénario et du parcours ; mode joueur par défaut, mode Lab distinct mais même moteur. Scénarios début, intermédiaire 6/12, intégral ; règles définitives de progression hors spike.

## CT23–CT26 — Budgets et chargement

CT23 : ouverture à froid P95≤3000 ms NET02 ; région en cache P95≤500 ms ; feedback froid P95≤100 ms ; région complète froide P95≤2000 ms NET02 ; équipes P95≤300 ms ; fluidité cible proche 60 FPS écran 60 Hz en Standard, minimum moyenne≥30 FPS et P95 intervalle≤33,33 ms ; 360 px CSS. Voir qualification pour définitions et limites.

| CT24 : profil | Économique | Standard | HD |
|---|---:|---:|---:|
| Côté long max | 1024 | 2048 | 4096 px |
| Monde | 300 Ko | 600 Ko | 1,5 Mo |
| Région | 400 Ko | 800 Ko | 2 Mo |
| Symboles | 100 Ko | 150 Ko | 250 Ko |
| Démarrage total | 600 Ko | 900 Ko | À qualifier |

Ko/Mo décimaux ; plafonds de résolution sans upscale. Démarrage : code/interface 100 Ko, géométrie/manifeste 150 Ko, commun 50 Ko, plus fond mondial. Budgets expérimentaux ; compression PNG/WebP sans perte puis qualités 95/90/85/80, comparer fidélité et poids. Auto + choix manuel ; tenir compte viewport, DPR, budget et performance, signaux réseau facultatifs ; dégradation stable sans perte fonctionnelle.

CT25 : fonds décodés mobile 24 Mio normal/48 transition, PC 96 Mio indicatifs en transition, normal PC à qualifier ; un fond actif normal, deux max en transition. Cache compressé mobile 32 Mio souple/48 plafond, PC 64/96. LRU ciblé, protéger dépendances actives ; quota et éviction navigateur possibles. Aucune garantie de libération mémoire immédiate.

CT26 : un préchargement simultané, 800 Ko mobile cumulés par ouverture, survol 350 ms ; pas d’anticipation avant monde utilisable, réseau contraint, région verrouillée ou HD par défaut. Demande explicite prioritaire, annuler ou neutraliser obsolète. Démarrage monde sans télécharger atlas régional ; destinations et marqueurs différables. Cache prioritaire assets versionnés, manifeste réseau prioritaire avec ensemble compatible en secours. Hors ligne partiel sans contournement de verrouillage.

## Sources et références

- [Commit de référence](https://github.com/JeanLamora75/BB/tree/4fdc0dea347963b810c256acf9357074cbc74398) ; branche `spike/world-lab-w05` (tête constatée à WL04.1, non revérifiée à WL04.10).
- [AGENTS.md](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/AGENTS.md) ; [Winston — SKILL.md](https://github.com/JeanLamora75/BB/blob/main/.agents/skills/bmad-agent-architect/SKILL.md).
- [W05 maître](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/W05-maitre.svg), [catalogue](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/catalogue-55-entites.json), [surfaces](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/surfaces-222.csv), [W06 clôture](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w06/CLOTURE.md).
- [WL01](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl01/WL01-cadrage-fonctionnel.md), [WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-referentiel-destinations.md), [CSV WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-destinations-50.csv).
- [package.json](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/package.json), [tsconfig](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/tsconfig.json), [serveur](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-server.mjs), [build offline](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-offline.mjs), [Service Worker](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/sw.js), [app Lab](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/app.mjs).
- ZIP local `BB-WL04-transmission-Winston(1).zip` : TRANSMISSION.md, archives.json, wl03-catalogue.json, C05-geometrie.json, C05-V2-harmonisation.json. Rapports relus lors de la consolidation ; pas de certification binaire.
- D01–D95 et critères AC-* : validations successives dans la conversation WL04, transcrites dans ce dossier.

