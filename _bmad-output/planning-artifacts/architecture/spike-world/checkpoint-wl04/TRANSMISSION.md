# BB World Lab — Transmission Winston → Développeur / QA

Date : 9 décembre 2026 | Agent : Winston, Architecte BMAD v6.12.4 | Projet BB — spike.

Statut : WL04 validée et clôturée ; WL04-R01 autorisée et réconciliation effectuée. WL05 non autorisée, non démarrée.

## 1. Point de reprise

Winston seul agent actif. WL04.1–WL04.10 validées, D01–D95 acquises. WL04 publié au commit 1e8d3fec97ba751b88911317580a64fc25853ddc. WL04-R01 autorise exclusivement la réconciliation sur spike et l’actualisation de cette transmission. Aucun développement, modification main/Jira, conversion artistique ou test runtime. Ne pas lancer automatiquement un autre agent ou workflow.

Lire ce fichier puis WL04-ARCHITECTURE.md ; charger WL04-CONTRATS.md et WL04-QUALIFICATION.md par section nécessaire ; registre WL04-DECISIONS.md en cas d’arbitrage. WL04-TRACABILITE.csv est une exportation de la même matrice, pas une autre source normative. Les sources GitHub restent normatives pour W05/WL01/WL02 ; ce dossier est publié sur la branche dédiée.

## 2. Entrées et réserves

Commit `4fdc0dea347963b810c256acf9357074cbc74398`, branche `spike/world-lab-w05` (état constaté WL04.1 seulement). Main constaté à WL04.1 : `982e8b8b4fe1ff4ed1fa7b27a0bc882e3bc7cd77` ; ne pas présumer que c’est toujours sa tête. Blob maître `bfbb99474943bd144cf90d0a69814dfd9a62683f`. CSV WL02 blob constaté à WL04.1 : `8addd47bd141ab9e81735614e9026ca3dc0da8db`.

Contrôle local WL04.10 des rapports transmis : 12 régions, 222 surfaces, 8305 sommets, 54 territoires géométriques, 50 destinations ; 32 originaux, 6 révisions R1, 13 cartes C05-V2 ; 12/12 SHA-256 des PNG sources régionales concordent avec C05-V2 (comparaison de valeurs déclarées). Les empreintes historiques des PNG pilotes monde/Pacifique étaient absentes, C05 a enregistré les empreintes présentes. Aucune validation indépendante binaire ni topologique.

| Archive attendue (non jointe) | Octets déclarés | SHA-256 déclaré |
|---|---:|---|
| BB-WORLD-WL03-main.zip | 122636743 | `8597dbffe85ae68424b818cf8ae53046f271ac240225422a62438a80f336a6c5` |
| BB-WORLD-WL03-C05-V2-atlas.zip | 64148706 | `7010014c49ec318e5399a9d4ab8584da7c2799bbca2b437a8c43afbe16efcee6` |

Total déclaré : 186785449 octets. Archives ZIP historiques non présentes comme ZIP ; fichiers individuels publiés sur main et intégrés à spike par WL04-R01. L’archive main contient pilotes et assets ; C05-V2 contient atlas et n’est pas structurée pour dépôt direct. Contrôler les binaires à réception et les chemins ; ne pas décompresser aveuglément à la racine. Conserver séparément le ZIP de transmission Sally ; il contient les cinq documents/rapports sources et le prompt historique.

| Réserve | Action future | Responsable proposé | Impact |
|---|---|---|---|
| Intégrité binaire des ressources | Inventaire distant complet ; recalculer SHA-256 des PNG et autres fichiers selon SHA256SUMS-FINAL.txt | Amelia / QA | GATE 0 art partiellement bloqué |
| SVG régional et scripts de composition | 222 chemins identiques numériquement et mêmes territoires que W05 ; contrôler cadrages, rattachements régionaux détaillés et portabilité des scripts | Amelia avec Winston | GATE 1 art |
| 13 matrices et variantes | Extraire les transformations, valider points de contrôle et tolérance raster | Amelia / QA | GATE 1/3 |
| Contenu dynamique des PNG | Inspecter et si besoin recomposer fonds neutres à partir des sources, faire valider | Amelia / Sally / porteur | GATE 3 |
| Ancrages M/V/P/L | Contrôler alpha, marges et ancres, dériver | Amelia / Sally | GATE 3 |
| Compression et profils | Comparer candidats, poids, décodage, fidélité | Amelia / QA | GATE 3/4 |
| Matrice des appareils | Identifier Android/iOS physiques, réseau, accès sécurisé | QA | GATE 4/5 |
| Corpus 250/500/1000 | Obtenir données autorisées, distinguer fixtures et corpus | Mary / porteur | GATE 5 |
| Mesures, cache, non-régression | Exécuter Q27–36, régler détails SW et multi-onglets | Amelia / QA | GATE 4/5 |
| Paramètres QA restants | Confirmer convention P95, répétitions froides régionales, bande cible 60 FPS, tolérance raster | Winston / QA / porteur | Avant qualification concernée |

Pas de certification BB-GFX V2 ni d'essais interactifs/mobile dans WL03. Les critères de performance sont expérimentaux, non mesurés.

## 2 bis. WL04-R01 — audit du 9 décembre 2026

- Fusion à deux parents : `169ad6784f693b213220f8ad1d8b9537211da359` ; parents `1e8d3fec97ba751b88911317580a64fc25853ddc` (spike) et `47099ac054a45c20305916c61a12f50984b9ea51` (main). Ancêtre commun `982e8b8b4fe1ff4ed1fa7b27a0bc882e3bc7cd77`.
- Comparaison exhaustive des trois arbres Git non tronqués : 163 ajouts, zéro collision, zéro remplacement, zéro suppression. Arbre fusionné vérifié avant publication : 4202 entrées non-répertoires ; tous les fichiers antérieurs de spike et tous les ajouts main conservent leurs blobs et modes.
- W05 maître et WL02 inchangés ; snapshot CSV WL03 identique au blob WL02. Les 222 chemins nommés du SVG régional correspondent au maître par ID, territoire et suite numérique des commandes de chemin (y compris les six IDs suffixés). Ce contrôle ne constitue pas une nouvelle certification topologique ou raster.
- 32 originaux, 6 R1, 13 PNG C05-V2 ; 162/162 chemins du manifeste final présents. Les 51 SHA-256 déclarés des ressources principales concordent entre catalogue/rapport atlas et manifeste final. Les octets PNG n'ont pas été hachés indépendamment ; présence et concordance déclarative seulement. Les ZIP historiques restent absents.
- Scripts historiques présents ; la clôture WL03 précise que C01–C05 ne sont pas déclarés portables. replay.py couvre b06_v3, b07_v3, b08 et b08_corrections uniquement. Aucun script exécuté.
- GATE 0 : disponibilité distante levée, certification binaire et préparation runtime ouvertes. GATE 1–5 non qualifiées. Matrices des 13 cartes, contenus dynamiques, ancrages, variantes, appareils, corpus et performances restent à traiter. Aucun changement de D01–D95 ni de CT01–26.
- Sources : [fusion](https://github.com/JeanLamora75/BB/commit/169ad6784f693b213220f8ad1d8b9537211da359), [clôture WL03](https://github.com/JeanLamora75/BB/blob/169ad6784f693b213220f8ad1d8b9537211da359/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl03/CLOTURE-WL03.md), [manifeste final](https://github.com/JeanLamora75/BB/blob/169ad6784f693b213220f8ad1d8b9537211da359/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl03/SHA256SUMS-FINAL.txt).

## 3. Mission proposée à Amelia — WL05 (non démarrée)

Après autorisation explicite : activer exclusivement le développeur et lire son SKILL.md, personnalisations et AGENTS.md, sans charger l’historique ni un workflow non autorisé. Vérifier la branche et le commit avant modification ; convenir de la branche/PR et du périmètre. Ne pas modifier Jira. Respecter les entrées immuables et la direction artistique.

Séquence proposée, à valider au lancement WL05 :

1. GATE 0 : vérifier disponibilité des entrées, contrôler chemins/empreintes, identifier blocages. Ne pas déclarer l’art intégrable avant contrôles binaires, transformations et composition runtime ; les fichiers individuels sont présents.
2. GATE 1 : socle pur, référentiels, validation, caméra et transformations ; tests indépendants. Les matrices artistiques manquantes ne doivent pas être inventées.
3. GATE 2 : page indépendante et navigation minimale, scénarios, région, destination/équipes et défi simulé ; aucun appel moteur sportif ; démonstration de retour avec contexte. Un affichage technique de diagnostic éventuel est explicitement non artistique.
4. GATE 3 : intégrer les dérivés contrôlés, aligner, préserver marqueurs WL03, densités et accessibilité ; faire valider les preuves visuelles.
5. GATE 4 : profils, chargement, cache, concurrence, mesures et stabilité ; adaptations serveur/SW ciblées, non-régression.
6. GATE 5 : remettre les preuves et limites, préparer WL06/WL07 sans inventer des destinations ou lancer une phase sans autorisation.

Ne pas engager l’ensemble en une seule PR massive. Proposer incréments, validation intermédiaire et résultats effectivement vérifiés. Si une nouvelle décision N1/N2 est nécessaire, soumettre au porteur avant de changer les contrats. Les optimisations N4 sont conditionnées aux mesures.

## 4. Mission proposée à Murat — WL07 (non démarrée)

Après autorisation explicite et activation exclusive : utiliser WL04-QUALIFICATION.md et CSV. Conserver l’identifiant historique et les Q associés dans chaque preuve. Ne jamais assimiler les 36 Q à 36 tests simples. Exécuter la qualification aux quatre paliers et sur appareils physiques, avec statuts PASS/FAIL/BLOQUÉ/NON EXÉCUTÉ motivés, version du moteur/ressources, conditions, résultats bruts et liens vers preuves. Les contrôles partiellement couverts restent non conformes ou bloqués selon le cas. Remonter les écarts au porteur, ne pas corriger géographie, art ou seuils silencieusement.

## 5. Consigne de reprise à copier — développeur

« Active exclusivement Amelia, développeur BMAD v6.12.4 du projet BB. Nous sommes en spike. Lis le dossier WL04 validé, en commençant par TRANSMISSION.md, puis les seules sections nécessaires. Respecte AGENTS.md, les décisions D01–D95, CT01–26 et les critères Q/AC. Vérifie la tête de spike/world-lab-w05 issue de WL04-R01, le commit de fusion et les fichiers WL03 désormais présents ; termine les contrôles binaires et techniques. Commence exclusivement par le contrôle des entrées et la proposition du premier incrément WL05. Ne modifie ni géographie, ni régions, ni 50 destinations. Ne lance aucun autre agent ou workflow. Demande validation avant développement/publication selon le périmètre autorisé. Aucun Jira sans accord. Recherche externe sur autorisation préalable. »

## 6. Consigne de reprise à copier — QA

« Active exclusivement Murat pour la qualification de BB World Lab. Lis TRANSMISSION.md et WL04-QUALIFICATION.md du dossier validé, puis les preuves et contrats pertinents. Vérifie versions, 142 critères historiques, 36 contrôles Q et GATE 0–5. Ne déclare aucun test réussi sans preuve. Préserve les invariants et distingue blocages, objectifs expérimentaux et mesures. Aucun développement, modification GitHub/Jira ni autre agent/workflow sans autorisation. »

## 7. Validation attendue du porteur

WL04.10 validée et publiée ; WL04-R01 autorisée, sans autorisation de WL05. Le porteur devra autoriser séparément le lancement de WL05. L’architecture est clôturée avec réserves, mais le moteur n’est pas livré, les assets RUN ne sont pas produits et les portes QA ne sont pas franchies.

## Sources et références

- [Commit de référence](https://github.com/JeanLamora75/BB/tree/4fdc0dea347963b810c256acf9357074cbc74398) ; branche `spike/world-lab-w05` (tête constatée à WL04.1, non revérifiée à WL04.10).
- [AGENTS.md](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/AGENTS.md) ; [Winston — SKILL.md](https://github.com/JeanLamora75/BB/blob/main/.agents/skills/bmad-agent-architect/SKILL.md).
- [W05 maître](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/W05-maitre.svg), [catalogue](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/catalogue-55-entites.json), [surfaces](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/surfaces-222.csv), [W06 clôture](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w06/CLOTURE.md).
- [WL01](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl01/WL01-cadrage-fonctionnel.md), [WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-referentiel-destinations.md), [CSV WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-destinations-50.csv).
- [package.json](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/package.json), [tsconfig](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/tsconfig.json), [serveur](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-server.mjs), [build offline](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-offline.mjs), [Service Worker](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/sw.js), [app Lab](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/app.mjs).
- ZIP local `BB-WL04-transmission-Winston(1).zip` : TRANSMISSION.md, archives.json, wl03-catalogue.json, C05-geometrie.json, C05-V2-harmonisation.json. Rapports relus lors de la consolidation ; pas de certification binaire.
- D01–D95 et critères AC-* : validations successives dans la conversation WL04, transcrites dans ce dossier.

