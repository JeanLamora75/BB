# WL04 — Qualification et traçabilité exhaustive

Date : 8 décembre 2026 | Agent : Winston, Architecte BMAD v6.12.4 | Projet BB — spike.

Statut : WL04.1–WL04.9 validées par le porteur ; WL04.10 préparée, soumise à validation. Aucun développement ni publication autorisés.

## Statut et méthode

Les 142 critères historiques sont conservés individuellement (33 WL01 + 15 GFX + 14 COORD + 20 INT + 20 DEN + 20 PERF + 20 CACHE). Les 36 Q sont des contrôles consolidés, pas 36 tests uniques. Chaque Q peut nécessiter plusieurs cas et preuves. Toutes les lignes sont NON EXÉCUTÉES ; la validation documentaire de WL04 n’est pas une réussite QA. La matrice établit une couverture documentaire, pas une preuve runtime.

N1 invariant, N2 contrat, N3 objectif expérimental, N4 optimisation conditionnelle. Un échec N1/N2 bloque le périmètre concerné ; un échec N3 est documenté et soumis à arbitrage (pas de changement silencieux). Les exigences détaillées priment sur un intitulé Q abrégé. Les contrôles de sélection 44×44 ne sont pas annulés : une cible individuelle ambiguë doit avoir une alternative de groupe/liste utilisable à cette taille. D66 précise AC27 (cache), D54 précise le parcours exceptionnel ; ne pas réinterpréter ces arbitrages.

## Environnements et protocole WL04.7–9

| Appareil | Configuration indicative |
|---|---|
| DEV01 | PC standard 8 Go, FHD, Chromium |
| DEV02 | Android contraint 3–4 Go, 360 px CSS, Chrome |
| DEV03 | Android ou iPhone standard 390–430 px CSS ; Safari iOS physique obligatoire dans le plan |
| DEV04 | Tablette, portrait/paysage |

| Réseau | Descendant | Latence ajoutée |
|---|---:|---:|
| NET01 | Local non limité | Non limitée |
| NET02 | 10 Mbit/s | 80 ms |
| NET03 | 2 Mbit/s | 150 ms |
| NET04 | Hors ligne | Indisponible |

Consigner modèles, OS, navigateur/version, CPU/RAM, fréquence écran, viewport CSS, DPR, profil, manifeste, corpus, outil de limitation et sens de la latence. Serveur actuel écoute 127.0.0.1 : environnement mobile réel autorisé et contexte sécurisé SW à préparer. Émulation utile mais ne remplace pas Android/iOS physiques.

Paliers 50/250/500/1000 : matrice principale 4 appareils × 4 paliers = 16 configurations ; étendre à chaque réseau/scénario pertinent sans prétendre que le produit cartésien complet est obligatoire. Corpus >50 à fournir ; fixtures synthétiques uniquement sur autorisation, séparées des données validées. Priorités régionales R01 (1168 sommets), R05 (1157 sommets), R06 (124 cibles indicatives), R10 (paire critique), R11 (35 surfaces), R03/R07/R09 vides.

- Démarrage froid : 10 répétitions, purge ciblée des caches de test (pas des données utilisateur), mesurer depuis ouverture jusqu’au monde visible et utilisable.
- Transition cache : 30 ; équipe : 30 ; transition froide et feedback froid : nombre à préciser pour qualification (proposition de reprise : 10, à confirmer).
- Pan/zoom : 5×20 s ; endurance : 10 min.
- Conserver valeurs brutes, médiane, P95, maximum ; P95 sur 10 répétitions exploratoire. Convention de calcul à figer avant les essais (proposition nearest-rank, rang ceil(0,95n), à confirmer). Ne pas comparer des protocoles différents.
- Début transition = intention validée ; fin = carte ou équipes visibles et utilisables. Feedback froid distinct de la fin de chargement. Mesure rAF = intervalle entre callbacks, pas preuve directe de peinture/GPU. Rapports avec horodatage, contexte, erreurs et statut. La cible « proche de 60 FPS » n’a pas de bande numérique validée : rapporter écart, ne pas déclarer réussite stricte de cette cible sans arbitrage. Le minimum 30 FPS et P95 intervalle≤33,33 ms est validé.
- Mo/Ko décimaux pour réseau ; Mio binaires pour mémoire et stockage. Estimation RGBA = w×h×4/1048576 ; distincte du poids compressé et de la mémoire GPU.

## Portes et conditions de reprise

| Porte | Livrable / preuve | Condition |
|---|---|---|
| GATE 0 | Archives et contrats d’entrée | Contrôler les binaires et la compatibilité ; bloquée pour l’art définitif tant que les archives manquent. |
| GATE 1 | Intégrité et coordonnées | Référentiels inchangés, tests mathématiques ; alignement réel dépend des assets. |
| GATE 2 | Parcours fonctionnel | Monde→région→destination→équipes→match simulé, retour, gestes. |
| GATE 3 | Rendu et densité | Validation visuelle porteur, accès toutes cibles, PC/mobile. |
| GATE 4 | Performance et cache | Budgets, mesures, concurrence, hors ligne, endurance. |
| GATE 5 | Qualification spike | 4 paliers, appareils physiques, non-régression et réserves levées ou explicitement arbitrées. |

Aucune porte exécutée à WL04.10. GATE 0 ne bloque pas la préparation documentaire, ni les travaux indépendants si WL05 est ultérieurement autorisée.

## Contrôles consolidés Q01–Q36

### Q01 — Gabarit W05 inchangé

**G01 · GATE 1 · NON EXÉCUTÉ**

Comparer le blob Git de la source au blob bfbb99474943bd144cf90d0a69814dfd9a62683f avant/après ; aucune édition ni substitution du maître. Vérifier la provenance des dérivés.

Preuve : Empreintes et diff nul.

Traçabilité inverse : AC01, AC25, AC-GFX01, AC-COORD01, AC-INT20, AC-DEN20, AC-PERF04.

### Q02 — 55 entités, 54 géométriques, 222 surfaces

**G01 · GATE 1 · NON EXÉCUTÉ**

Comparer au catalogue W05/W06 ; DC sans géométrie ; contrôler 8305 sommets recensés selon la convention WL03, surfaces et géométries conformes, pas de chevauchement introduit.

Preuve : Audit et rapport de comparaison.

Traçabilité inverse : AC02, AC03, AC04, AC05.

### Q03 — 12 régions et rattachements

**G01 · GATE 1 · NON EXÉCUTÉ**

Comparer les 12 groupes exacts CT03 au SVG régional et au catalogue ; vérifier couverture de 54 territoires et 222 surfaces ; aucun double rattachement.

Preuve : Rapport de couverture par région.

Traçabilité inverse : AC05, AC-COORD03, AC-INT02.

### Q04 — 50 destinations et positions

**G01 · GATE 1 · NON EXÉCUTÉ**

Comparer les huit champs source du CSV WL02 ; positions et catégories inchangées ; vérifier inspiration réelle et positions expérimentales selon WL02 sans prétendre une géolocalisation réelle.

Preuve : Diff exact et rapport point/surface.

Traçabilité inverse : AC16, AC17, AC-GFX06, AC-COORD02, AC-INT16, AC-DEN01, AC-DEN02, AC-DEN20, AC-PERF04.

### Q05 — Identifiants et rattachements

**G01 · GATE 1 · NON EXÉCUTÉ**

Détecter doublons, références inconnues, surface hors territoire, destination hors surface, valeurs non finies et incompatibilité d’identifiants ressources.

Preuve : Tests positifs/négatifs et rapport.

Traçabilité inverse : AC05, AC14, AC15, AC-GFX07, AC-INT16.

### Q06 — Monde visible sans destination

**G02 · GATE 2 · NON EXÉCUTÉ**

À zoom initial, monde entier visible, 12 régions, ni brouillard ni marqueur/noms de destination ; aucune dépendance au téléchargement des fonds régionaux.

Preuve : Capture et journal réseau.

Traçabilité inverse : AC06, AC-GFX14, AC-COORD08, AC-INT05, AC-CACHE02.

### Q07 — Verrouillage

**G02 · GATE 2 · NON EXÉCUTÉ**

Début/intermédiaire/intégral ; région fermée reste visible et informative, aucune transition ; île rattachée ouvre même région ; cache n’accorde aucun accès.

Preuve : Parcours et états comparés.

Traçabilité inverse : AC07, AC24, AC-GFX13, AC-INT01, AC-INT02, AC-INT03, AC-INT04, AC-DEN14, AC-CACHE18.

### Q08 — Parcours nominal

**G02 · GATE 2 · NON EXÉCUTÉ**

Monde→région→destination/équipes→défi simulé en 3 sélections (2 jusqu’à destination), hors zoom/pan ; répéter sur profils graphiques.

Preuve : Journal d’intentions et captures.

Traçabilité inverse : AC08, AC-INT06, AC-PERF17.

### Q09 — Aucun écran État

**G02 · GATE 2 · NON EXÉCUTÉ**

Vérifier navigation directe depuis région ; inspection de territoire réservée au mode Lab, pas d’étape obligatoire.

Preuve : Trace machine d’états.

Traçabilité inverse : AC09, AC-INT07, AC-INT19.

### Q10 — Retour et contexte

**G02 · GATE 2 · NON EXÉCUTÉ**

Sauvegarder centre maître/zoom relatif par vue ; revenir après fiche/groupe/match ; resize et rotation appareil préservent contexte sous contraintes de bord.

Preuve : État avant/après, captures.

Traçabilité inverse : AC12, AC-COORD11, AC-INT15, AC-DEN17.

### Q11 — Équipes et match simulé

**G02 · GATE 2 · NON EXÉCUTÉ**

Tester destination disponible, verrouillée et sans équipe ; région vide ; scénario et réinitialisation ; aucun moteur sportif appelé ; même moteur joueur/Lab.

Preuve : Rapport fonctionnel et trace appels.

Traçabilité inverse : AC10, AC11, AC-INT06, AC-INT19, AC-DEN16.

### Q12 — Originaux, R1, preuves

**G03 · GATE 0 · NON EXÉCUTÉ**

Contrôler archives selon archives.json, inventaire 32+6 et 13 cartes, empreintes réelles, conservation originaux et révisions préférées.

Preuve : Inventaire binaire et empreintes. BLOQUÉ archives.

Traçabilité inverse : AC-GFX02, AC-GFX03.

### Q13 — Dérivés reproductibles

**G03 · GATE 3 · NON EXÉCUTÉ**

Deux générations mêmes sources/outil/paramètres, comparer sorties et empreintes ; pas d’upscale, fonds sans états dynamiques ni marqueurs intégrés si incompatibles avec rendu.

Preuve : Manifeste, commandes, versions et diff.

Traçabilité inverse : AC25, AC-GFX09, AC-GFX13, AC-PERF03.

### Q14 — Fidélité artistique

**G03 · GATE 3 · NON EXÉCUTÉ**

Comparer à C05-V2 monde/régions, traits côtiers, frontières, papier, couleurs, reliefs décoratifs, symboles M/V/P/L et lisibilité ; faire valider par porteur.

Preuve : Planches comparatives et PV.

Traçabilité inverse : AC20, AC21, AC22, AC23, AC-GFX04.

### Q15 — Alignement raster/SVG

**G03 · GATE 1/3 · NON EXÉCUTÉ**

Récupérer transformations exactes des 13 cartes/variantes ; comparer points de contrôle distribués et ancres de marqueurs ; tolérance raster à convenir avant test.

Preuve : Matrices, points, écarts, PV ; bloqué archives.

Traçabilité inverse : AC25, AC-GFX05, AC-COORD07, AC-PERF04.

### Q16 — Manifestes

**G03 · GATE 0/3 · NON EXÉCUTÉ**

Valider IDs, formats, dimensions, chemins relatifs autorisés, SHA-256, versions et transformations inversibles ; refuser combinaison incompatible.

Preuve : Tests schéma et cas négatifs.

Traçabilité inverse : AC-GFX07, AC-GFX08, AC-GFX10, AC-CACHE13, AC-CACHE14.

### Q17 — Transformations

**G04 · GATE 1 · NON EXÉCUTÉ**

Tester direct/inverse, échelles et translations, erreurs ≤1e-6 SVG, dérive ≤0,001 après 1000 allers-retours, refus non fini/non inversible, proportions constantes.

Preuve : Tests numériques et résultats bruts.

Traçabilité inverse : AC-COORD01, AC-COORD04, AC-COORD05, AC-COORD06, AC-COORD13, AC-COORD14, AC-INT12.

### Q18 — Caméra

**G04 · GATE 2 · NON EXÉCUTÉ**

Contain complet des surfaces, limites par axe, recentrage, zoom ancré (≤0,5 px CSS hors contraintes), pas de rotation.

Preuve : Tests navigateur, captures et écarts.

Traçabilité inverse : AC-COORD06, AC-COORD08, AC-COORD09, AC-COORD10, AC-INT11, AC-INT12, AC-INT13, AC-INT14.

### Q19 — Gestes

**G04 · GATE 2 · NON EXÉCUTÉ**

Clic/tap au relâchement, glissement depuis marqueur, pinch sur deux marqueurs puis relâchement, pointercancel, panel scroll ; aucun clic parasite.

Preuve : Traces événements PC/mobile.

Traçabilité inverse : AC-INT09, AC-INT10, AC-INT18, AC-INT19.

### Q20 — Accessibilité

**G04 · GATE 3 · NON EXÉCUTÉ**

Cibles individuelles ≥44×44 px CSS, ou accès via cible de groupe/liste ≥44×44 pour ambiguïté ; clavier, focus, libellé et état textuel ; chaque destination atteignable.

Preuve : Mesure rectangles, parcours clavier et tactile.

Traçabilité inverse : AC32, AC-INT08, AC-INT17, AC-DEN10, AC-PERF12, AC-PERF17.

### Q21 — Écrans et DPR

**G04 · GATE 3/5 · NON EXÉCUTÉ**

360 px CSS minimum, orientations, tablette/PC ; DPR variés sans décalage d’événements ; panneau indépendant ; test physique Android/iOS.

Preuve : Captures et fiche environnement.

Traçabilité inverse : AC31, AC-COORD11, AC-COORD12, AC-INT18, AC-PERF01, AC-PERF11, AC-PERF18.

### Q22 — Groupes déterministes

**G05 · GATE 3 · NON EXÉCUTÉ**

À état initial identique mêmes groupes ; membres uniques et comptes exacts, pas de groupe interrégional ; vérifier collisions résiduelles, y compris groupes/singles.

Preuve : Tests unitaires, fixtures et diagnostics.

Traçabilité inverse : AC-DEN03, AC-DEN04, AC-DEN05, AC-DEN06, AC-DEN07, AC-DEN14, AC-DEN18.

### Q23 — Accès en densité

**G05 · GATE 3 · NON EXÉCUTÉ**

Séparer au zoom si utile ; liste immédiate accessible si insuffisant ; chaque membre sélectionnable selon disponibilité, y compris groupes verrouillés/mixes ; aucune ville cachée définitivement.

Preuve : Parcours toutes cibles de la fixture.

Traçabilité inverse : AC08, AC19, AC24, AC32, AC-INT08, AC-DEN06, AC-DEN09, AC-DEN10, AC-DEN13, AC-DEN14, AC-DEN15, AC-DEN17, AC-DEN18, AC-PERF12.

### Q24 — Libellés et stabilité

**G05 · GATE 3 · NON EXÉCUTÉ**

Vérifier priorités de noms, collisions et hystérésis 48/56 px pour cibles circulaires de référence ; équivalent rectangles qualifié ; aucun clignotement lors de zoom oscillant.

Preuve : Captures et traces de regroupement.

Traçabilité inverse : AC22, AC23, AC-DEN08, AC-DEN12, AC-DEN13, AC-DEN15.

### Q25 — Jamestown / Fort Adams

**G05 · GATE 3 · NON EXÉCUTÉ**

BB-D0043 (1258,272) et BB-D0044 (1258,5;276), RI/S169 ; distance sqrt(16,25)≈4,03 unités. Sélectionner les deux au mobile et au PC même si zoom max insuffisant.

Preuve : Traces et captures des deux fiches.

Traçabilité inverse : AC-DEN11.

### Q26 — Quatre paliers / concentration

**G05 · GATE 5 · NON EXÉCUTÉ**

50/250/500/1000, régions vides, fragmentation, concentration extrême, scénario mixte ; documenter répartition et origine réelle ou fixture séparée. Ne pas certifier le corpus final à partir de fixtures synthétiques.

Preuve : Inventaires, traces et rapport de couverture ; paliers >50 à fournir.

Traçabilité inverse : AC13, AC16, AC17, AC18, AC-DEN16, AC-DEN19, AC-PERF16.

### Q27 — Chargement initial

**G06 · GATE 4 · NON EXÉCUTÉ**

NET02, cache froid ; navigation start à monde visible et réellement interactif ; P95≤3000 ms, 10 répétitions, conserver max et bruts ; journal réseau.

Preuve : Rapport temps et conditions.

Traçabilité inverse : AC26, AC-PERF05, AC-PERF19.

### Q28 — Transitions

**G06 · GATE 4 · NON EXÉCUTÉ**

Cache chaud P95≤500 ms ; à froid NET02 feedback P95≤100 ms et complet P95≤2000 ms ; équipes P95≤300 ms ; distinguer téléchargement, décodage et disponibilité interaction.

Preuve : Mesures séparées, résultats bruts.

Traçabilité inverse : AC27, AC28, AC-PERF06, AC-PERF07, AC-PERF08, AC-PERF19, AC-CACHE17.

### Q29 — Fluidité

**G06 · GATE 4/5 · NON EXÉCUTÉ**

5×20 s par configuration retenue ; pan/zoom/groupes ; Standard écran 60 Hz cible proche 60 FPS, minimum moyenne≥30 et P95 intervalle≤33,33 ms ; noter écran et pauses.

Preuve : FPS, P50/P95/max, intervalles >33,33 ms, profilage.

Traçabilité inverse : AC29, AC30, AC-PERF09, AC-PERF10, AC-PERF16, AC-PERF18, AC-PERF19.

### Q30 — Budgets et profils

**G06 · GATE 4 · NON EXÉCUTÉ**

Mesurer poids réel, contrôler plafonds CT24/25, variantes sans upscale, une carte active et deux max en transition ; dégradation sans perte fonctionnelle. Distinguer estimation RGBA et mesure navigateur.

Preuve : Inventaire des octets, profil et mémoire estimée/mesurée.

Traçabilité inverse : AC-GFX10, AC-GFX15, AC-PERF02, AC-PERF03, AC-PERF04, AC-PERF13, AC-PERF14, AC-PERF17, AC-PERF19, AC-CACHE10.

### Q31 — Endurance

**G06 · GATE 4 · NON EXÉCUTÉ**

10 min, parcours des 12 régions accessibles en scénario intégral ; retour monde ; vérifier absence d’accumulation injustifiée des références, DOM, listeners, images, erreurs ; ne pas assimiler retrait DOM à libération GPU.

Preuve : Séries temporelles et diagnostic de rétention.

Traçabilité inverse : AC-PERF13, AC-PERF15, AC-PERF19.

### Q32 — Chargement progressif

**G07 · GATE 4 · NON EXÉCUTÉ**

À froid, aucun téléchargement obligatoire de l’atlas ; monde utilisable avant anticipation ; région demandée prioritaire, max 1 anticipé/800 Ko mobile par ouverture, aucun verrouillé/HD/NET03 par défaut.

Preuve : Journal réseau avec origine, octets et motif.

Traçabilité inverse : AC-GFX11, AC-PERF19, AC-CACHE01, AC-CACHE02, AC-CACHE03, AC-CACHE04, AC-CACHE05, AC-CACHE06, AC-CACHE19.

### Q33 — Cache et nettoyage

**G07 · GATE 4 · NON EXÉCUTÉ**

Cache distinct du décodage ; seuils 32/48 Mio mobile, 64/96 PC ; LRU et ressources protégées ; quota insuffisant/éviction, ne pas effacer cache Simulation Lab.

Preuve : Inventaire avant/après et erreurs contrôlées.

Traçabilité inverse : AC-PERF19, AC-CACHE09, AC-CACHE10, AC-CACHE11, AC-CACHE12, AC-CACHE19.

### Q34 — Versions et concurrence

**G07 · GATE 4 · NON EXÉCUTÉ**

Tester demandes identiques, sélection A puis B, annulation et arrivée tardive ; mise à jour en session et deux onglets ; aucune activation de ressource obsolète, cohérence des versions, corruption rejetée.

Preuve : Chronologie, version par session, tests d’intégrité.

Traçabilité inverse : AC-PERF19, AC-CACHE05, AC-CACHE07, AC-CACHE08, AC-CACHE13, AC-CACHE14, AC-CACHE19.

### Q35 — Hors ligne et erreurs

**G07 · GATE 4 · NON EXÉCUTÉ**

Cache complet/incomplet, perte réseau, ressource invalide, quota, retour en ligne ; garder vue actuelle, informer/réessayer ; aucune substitution incompatible, aucun contournement du verrouillage.

Preuve : Traces de panne et reprise, zéro erreur bloquante sur parcours qualifiés.

Traçabilité inverse : AC33, AC-GFX12, AC-COORD14, AC-PERF19, AC-PERF20, AC-CACHE14, AC-CACHE15, AC-CACHE16, AC-CACHE18, AC-CACHE19.

### Q36 — Non-régression Simulation Lab

**G07 · GATE 5 · NON EXÉCUTÉ**

Exécuter tests/build et parcours Simulation Lab existants ; vérifier service worker, installation et cache isolés ; pas de téléchargement de cartes au démarrage Simulation Lab.

Preuve : Rapports avant/après et journaux réseau.

Traçabilité inverse : AC33, AC-PERF01, AC-PERF20, AC-CACHE20.

## Matrice exhaustive — critères historiques vers contrôles Q

Les libellés sont transcrits avec harmonisation typographique, sans retrait de portée. Les précisions D66 et D54 sont explicites. Une ligne à plusieurs Q exige toutes les preuves pertinentes.

| Critère | Exigence historique | Contrôle(s) | Statut |
|---|---|---|---|
| AC01 | Gabarit maître inchangé | Q01 | Non exécuté |
| AC02 | Ensemble des géométries certifiées correctement exploité | Q02 | Non exécuté |
| AC03 | Référentiel final des 55 entités préservé (54 avec géométrie et DC sans géométrie) | Q02 | Non exécuté |
| AC04 | 222 surfaces conformes à la source | Q02 | Non exécuté |
| AC05 | Aucun rattachement géographique modifié | Q02, Q03, Q05 | Non exécuté |
| AC06 | Monde entièrement visible au démarrage | Q06 | Non exécuté |
| AC07 | Distinction immédiate entre cartes accessibles et verrouillées | Q07 | Non exécuté |
| AC08 | Destination atteinte en deux sélections depuis le monde, hors zoom/déplacement | Q08, Q23 | Non exécuté |
| AC09 | Aucun écran intermédiaire pays/État | Q09 | Non exécuté |
| AC10 | Consultation des équipes d’une destination | Q11 | Non exécuté |
| AC11 | Déclenchement simulé du match | Q11 | Non exécuté |
| AC12 | Retour sans perte du contexte cartographique | Q10 | Non exécuté |
| AC13 | Exploitation d’environ 1000 destinations au palier final | Q26 | Non exécuté |
| AC14 | Identifiants uniques | Q05 | Non exécuté |
| AC15 | Rattachement géographique cohérent | Q05 | Non exécuté |
| AC16 | Inspiration majoritairement américaine | Q04, Q26 | Non exécuté |
| AC17 | Position approximativement fidèle, adaptée à la géographie fracturée | Q04, Q26 | Non exécuté |
| AC18 | Répartition territoriale équilibrée et justifiée | Q26 | Non exécuté |
| AC19 | Toute destination déverrouillée sélectionnable | Q23 | Non exécuté |
| AC20 | Identité médiévale portulan | Q14 | Non exécuté |
| AC21 | Cohérence visuelle monde/régions | Q14 | Non exécuté |
| AC22 | Frontières, noms et destinations lisibles | Q14, Q24 | Non exécuté |
| AC23 | Types de destinations distinguables | Q14, Q24 | Non exécuté |
| AC24 | États d’accessibilité distinguables | Q07, Q23 | Non exécuté |
| AC25 | Habillage indépendant de la géométrie maître | Q01, Q13, Q15 | Non exécuté |
| AC26 | Chargement initial à froid ≤3 s | Q27 | Non exécuté |
| AC27 | Transition régionale ≤500 ms (précisée par D66 : en cache) | Q28 | Non exécuté |
| AC28 | Transition vers équipes ≤300 ms | Q28 | Non exécuté |
| AC29 | Fluidité cible 60 FPS | Q29 | Non exécuté |
| AC30 | Fluidité minimale acceptable 30 FPS | Q29 | Non exécuté |
| AC31 | Largeur minimale testée 360 px CSS | Q21 | Non exécuté |
| AC32 | Zone tactile ≥44×44 px CSS | Q20, Q23 | Non exécuté |
| AC33 | Zéro erreur bloquante durant les parcours | Q35, Q36 | Non exécuté |
| AC-GFX01 | Aucun changement du gabarit maître W05 | Q01 | Non exécuté |
| AC-GFX02 | Conservation des ressources originales WL03 | Q12 | Non exécuté |
| AC-GFX03 | Traçabilité des révisions R1 | Q12 | Non exécuté |
| AC-GFX04 | Fidélité visuelle à C05-V2 | Q14 | Non exécuté |
| AC-GFX05 | Alignement des ressources avec le référentiel maître | Q15 | Non exécuté |
| AC-GFX06 | Absence de déplacement des destinations WL02 | Q04 | Non exécuté |
| AC-GFX07 | Identification unique des ressources | Q05, Q16 | Non exécuté |
| AC-GFX08 | Manifeste complet et cohérent | Q16 | Non exécuté |
| AC-GFX09 | Génération reproductible des ressources runtime | Q13 | Non exécuté |
| AC-GFX10 | Sélection d’un profil graphique compatible | Q16, Q30 | Non exécuté |
| AC-GFX11 | Absence de chargement systématique des 13 cartes | Q32 | Non exécuté |
| AC-GFX12 | Gestion explicite des ressources manquantes | Q35 | Non exécuté |
| AC-GFX13 | Indépendance des fonds et des états d’accessibilité | Q07, Q13 | Non exécuté |
| AC-GFX14 | Aucun marqueur de destination sur la carte mondiale | Q06 | Non exécuté |
| AC-GFX15 | Respect des budgets graphiques retenus après expérimentation | Q30 | Non exécuté |
| AC-COORD01 | Conservation du référentiel maître 1448×1086 | Q01, Q17 | Non exécuté |
| AC-COORD02 | Conservation des 50 positions WL02 | Q04 | Non exécuté |
| AC-COORD03 | Conservation des 12 regroupements régionaux | Q03 | Non exécuté |
| AC-COORD04 | Transformation maître-écran déterministe | Q17 | Non exécuté |
| AC-COORD05 | Transformation inverse fonctionnelle | Q17 | Non exécuté |
| AC-COORD06 | Absence de déformation des proportions | Q17, Q18 | Non exécuté |
| AC-COORD07 | Alignement des fonds artistiques et du SVG | Q15 | Non exécuté |
| AC-COORD08 | Cadrage initial complet du monde | Q06, Q18 | Non exécuté |
| AC-COORD09 | Cadrage de toutes les surfaces d’une région | Q18 | Non exécuté |
| AC-COORD10 | Conservation de l’ancrage pendant le zoom, hors contraintes de bord | Q18 | Non exécuté |
| AC-COORD11 | Conservation du contexte après redimensionnement | Q10, Q21 | Non exécuté |
| AC-COORD12 | Indépendance vis-à-vis du DPR | Q21 | Non exécuté |
| AC-COORD13 | Absence de dérive numérique significative | Q17 | Non exécuté |
| AC-COORD14 | Refus explicite des transformations invalides ou non inversibles | Q17, Q35 | Non exécuté |
| AC-INT01 | Les 12 régions sont identifiables et sélectionnables selon leur disponibilité | Q07 | Non exécuté |
| AC-INT02 | Toutes les surfaces d’une région renvoient vers le même identifiant régional | Q03, Q07 | Non exécuté |
| AC-INT03 | Les régions verrouillées restent visibles | Q07 | Non exécuté |
| AC-INT04 | Une région verrouillée ne déclenche pas de navigation | Q07 | Non exécuté |
| AC-INT05 | Aucun marqueur de destination sur la carte mondiale | Q06 | Non exécuté |
| AC-INT06 | Une destination accessible ouvre directement ses équipes | Q08, Q11 | Non exécuté |
| AC-INT07 | Aucun écran intermédiaire de sélection d’État | Q09 | Non exécuté |
| AC-INT08 | Zone tactile minimale de 44×44 px CSS ou solution de sélection équivalente pour les cibles trop proches | Q20, Q23 | Non exécuté |
| AC-INT09 | Aucun déclenchement de sélection pendant un déplacement | Q19 | Non exécuté |
| AC-INT10 | Aucun déclenchement involontaire de sélection après un pincement | Q19 | Non exécuté |
| AC-INT11 | Zoom ancré sur le curseur ou le centre du geste, hors contraintes de bord | Q18 | Non exécuté |
| AC-INT12 | Conservation des proportions de la carte | Q17, Q18 | Non exécuté |
| AC-INT13 | Respect des limites de déplacement | Q18 | Non exécuté |
| AC-INT14 | Recentrage reproductible | Q18 | Non exécuté |
| AC-INT15 | Retour avec conservation du contexte cartographique | Q10 | Non exécuté |
| AC-INT16 | Conservation des coordonnées et rattachements WL02 | Q04, Q05 | Non exécuté |
| AC-INT17 | Navigation accessible au clavier et par liste complémentaire | Q20 | Non exécuté |
| AC-INT18 | Aucun conflit d’interaction entre panneaux et carte | Q19, Q21 | Non exécuté |
| AC-INT19 | Séparation des interactions joueur et laboratoire | Q09, Q11, Q19 | Non exécuté |
| AC-INT20 | Aucune modification du SVG maître par les interactions | Q01 | Non exécuté |
| AC-DEN01 | Conservation des 50 destinations WL02 | Q04 | Non exécuté |
| AC-DEN02 | Aucune modification des coordonnées maître | Q04 | Non exécuté |
| AC-DEN03 | Aucun regroupement entre régions différentes | Q22 | Non exécuté |
| AC-DEN04 | Aucune destination comptabilisée deux fois | Q22 | Non exécuté |
| AC-DEN05 | Nombre exact de membres par regroupement | Q22 | Non exécuté |
| AC-DEN06 | Détection des collisions dans l’espace écran | Q22, Q23 | Non exécuté |
| AC-DEN07 | Regroupements déterministes à état initial identique | Q22 | Non exécuté |
| AC-DEN08 | Stabilité autour des seuils de regroupement | Q24 | Non exécuté |
| AC-DEN09 | Séparation des groupes lorsque le zoom le permet | Q23 | Non exécuté |
| AC-DEN10 | Liste accessible lorsque le zoom ne suffit pas | Q20, Q23 | Non exécuté |
| AC-DEN11 | Sélection possible de Jamestown et Fort Adams | Q25 | Non exécuté |
| AC-DEN12 | Affichage progressif des libellés | Q24 | Non exécuté |
| AC-DEN13 | Aucun masquage définitif d’une destination | Q23, Q24 | Non exécuté |
| AC-DEN14 | Conservation des états d’accessibilité | Q07, Q22, Q23 | Non exécuté |
| AC-DEN15 | Distinction entre groupes accessibles, mixtes et verrouillés | Q23, Q24 | Non exécuté |
| AC-DEN16 | Navigation possible dans les régions sans destination | Q11, Q26 | Non exécuté |
| AC-DEN17 | Conservation du contexte après résolution d’un groupe | Q10, Q23 | Non exécuté |
| AC-DEN18 | Zones interactives résiduelles sans ambiguïté | Q22, Q23 | Non exécuté |
| AC-DEN19 | Compatibilité avec les quatre paliers de simulation | Q26 | Non exécuté |
| AC-DEN20 | Aucune dépendance à une modification de la géographie | Q01, Q04 | Non exécuté |
| AC-PERF01 | Moteur commun PC et mobile | Q21, Q36 | Non exécuté |
| AC-PERF02 | Trois profils graphiques exploitables | Q30 | Non exécuté |
| AC-PERF03 | Aucun agrandissement matriciel inutile | Q13, Q30 | Non exécuté |
| AC-PERF04 | Respect des invariants géographiques pour tous les profils | Q01, Q04, Q15, Q30 | Non exécuté |
| AC-PERF05 | Chargement initial à froid conforme à AC26 | Q27 | Non exécuté |
| AC-PERF06 | Transition régionale en cache conforme à AC27 | Q28 | Non exécuté |
| AC-PERF07 | Retour visuel rapide lors d’un chargement à froid | Q28 | Non exécuté |
| AC-PERF08 | Consultation des équipes conforme à AC28 | Q28 | Non exécuté |
| AC-PERF09 | Fluidité cible de 60 FPS | Q29 | Non exécuté |
| AC-PERF10 | Fluidité minimale acceptable de 30 FPS | Q29 | Non exécuté |
| AC-PERF11 | Fonctionnement à partir de 360 px CSS | Q21 | Non exécuté |
| AC-PERF12 | Conservation des zones tactiles de 44×44 px ou de leur alternative de sélection | Q20, Q23 | Non exécuté |
| AC-PERF13 | Deux fonds cartographiques actifs maximum pendant une transition | Q30, Q31 | Non exécuté |
| AC-PERF14 | Respect des budgets graphiques expérimentaux retenus | Q30 | Non exécuté |
| AC-PERF15 | Absence d’accumulation injustifiée des ressources | Q31 | Non exécuté |
| AC-PERF16 | Qualification des quatre paliers de destinations | Q26, Q29 | Non exécuté |
| AC-PERF17 | Dégradation graphique sans perte fonctionnelle | Q08, Q20, Q30 | Non exécuté |
| AC-PERF18 | Essais sur appareils physiques Android et iOS | Q21, Q29 | Non exécuté |
| AC-PERF19 | Diagnostics reproductibles et exportables | Q27, Q28, Q29, Q30, Q31, Q32, Q33, Q34, Q35 | Non exécuté |
| AC-PERF20 | Zéro erreur bloquante durant les parcours qualifiés | Q35, Q36 | Non exécuté |
| AC-CACHE01 | Aucun chargement intégral obligatoire de l’atlas | Q32 | Non exécuté |
| AC-CACHE02 | Carte mondiale utilisable indépendamment des cartes régionales | Q06, Q32 | Non exécuté |
| AC-CACHE03 | Chargement régional à la demande | Q32 | Non exécuté |
| AC-CACHE04 | Préchargement facultatif et limité | Q32 | Non exécuté |
| AC-CACHE05 | Priorité aux demandes explicites du joueur | Q32, Q34 | Non exécuté |
| AC-CACHE06 | Aucun préchargement automatique des régions verrouillées | Q32 | Non exécuté |
| AC-CACHE07 | Déduplication des demandes identiques | Q34 | Non exécuté |
| AC-CACHE08 | Annulation ou neutralisation des demandes obsolètes | Q34 | Non exécuté |
| AC-CACHE09 | Cache persistant des ressources compressées | Q33 | Non exécuté |
| AC-CACHE10 | Séparation du cache et de la mémoire graphique | Q30, Q33 | Non exécuté |
| AC-CACHE11 | Respect des budgets de stockage retenus | Q33 | Non exécuté |
| AC-CACHE12 | Nettoyage ciblé des ressources inutilisées | Q33 | Non exécuté |
| AC-CACHE13 | Conservation d’un ensemble de versions compatible | Q16, Q34 | Non exécuté |
| AC-CACHE14 | Détection des ressources invalides ou incompatibles | Q16, Q34, Q35 | Non exécuté |
| AC-CACHE15 | Fonctionnement hors ligne lorsque les dépendances sont disponibles | Q35 | Non exécuté |
| AC-CACHE16 | Gestion explicite des ressources absentes | Q35 | Non exécuté |
| AC-CACHE17 | Respect des objectifs de transition validés en D66 | Q28 | Non exécuté |
| AC-CACHE18 | Indépendance entre accessibilité fonctionnelle et cache | Q07, Q35 | Non exécuté |
| AC-CACHE19 | Diagnostics de chargement reproductibles | Q32, Q33, Q34, Q35 | Non exécuté |
| AC-CACHE20 | Aucune régression du Simulation Lab existant | Q36 | Non exécuté |

## Scénarios de test à reprendre

### WL01
S01 début largement verrouillé ; S02 progression initiale ; S03 intermédiaire ; S04 avancée ; S05 intégral ~1000 ; S06 forte densité ; S07 destination indisponible ; S08 territoire fragmenté ; S09 ville sans équipe. États principaux S01/S03/S05 ; scénario intermédiaire WL03 6/12.

### Interactions (T-INT01–12)
01 région ouverte ; 02 verrouillée ; 03 île ; 04 glissement depuis destination ; 05 pinch depuis deux destinations ; 06 zoom bord ; 07 limites ; 08 panneau équipes ; 09 rotation appareil ; 10 clavier seul ; 11 région vide ; 12 sélections successives pendant chargement.

### Densité (DEN01–12)
01 50 ; 02 250 ; 03 500 ; 04 ~1000 ; 05 Jamestown/Fort Adams ; 06 groupe multiple ; 07 région vide ; 08 groupe mixte ; 09 insulaire ; 10 concentration extrême ; 11 oscillation seuil ; 12 zoom maximal insuffisant.

### Cache (CACHE01–16)
01 ouverture sans cache ; 02 réouverture ; 03 première région ; 04 retour région ; 05 anticipation ; 06 annulation anticipation ; 07 sélections rapides ; 08 perte réseau ; 09 région cache hors ligne ; 10 région absente hors ligne ; 11 budget dépassé ; 12 mise à jour ; 13 ressource invalide ; 14 cache évincé ; 15 changement profil ; 16 non-régression Simulation Lab.

## Limites de la qualification documentaire

Le rapprochement exhaustif garantit 142 identifiants uniques et 36 contrôles référencés, pas la réalisation ni la complétude d’un futur plan de tests automatisé. Les seuils raster, les appareils exacts, le corpus élargi, la convention P95 et l’interprétation chiffrée de la cible 60 FPS restent à confirmer. Les critères AC16–18 impliquent des données et décisions de contenu WL02/WL06 : ne pas les déclarer conformes pour un corpus synthétique. Les mesures de réseau/cache devront expliciter la disponibilité des dépendances, pas seulement la présence d’un PNG.

## Sources et références

- [Commit de référence](https://github.com/JeanLamora75/BB/tree/4fdc0dea347963b810c256acf9357074cbc74398) ; branche `spike/world-lab-w05` (tête constatée à WL04.1, non revérifiée à WL04.10).
- [AGENTS.md](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/AGENTS.md) ; [Winston — SKILL.md](https://github.com/JeanLamora75/BB/blob/main/.agents/skills/bmad-agent-architect/SKILL.md).
- [W05 maître](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/W05-maitre.svg), [catalogue](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/catalogue-55-entites.json), [surfaces](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/surfaces-222.csv), [W06 clôture](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w06/CLOTURE.md).
- [WL01](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl01/WL01-cadrage-fonctionnel.md), [WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-referentiel-destinations.md), [CSV WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-destinations-50.csv).
- [package.json](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/package.json), [tsconfig](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/tsconfig.json), [serveur](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-server.mjs), [build offline](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-offline.mjs), [Service Worker](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/sw.js), [app Lab](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/app.mjs).
- ZIP local `BB-WL04-transmission-Winston(1).zip` : TRANSMISSION.md, archives.json, wl03-catalogue.json, C05-geometrie.json, C05-V2-harmonisation.json. Rapports relus lors de la consolidation ; pas de certification binaire.
- D01–D95 et critères AC-* : validations successives dans la conversation WL04, transcrites dans ce dossier.

