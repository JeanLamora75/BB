# WL04 — Architecture consolidée du BB World Lab

Date : 8 décembre 2026 | Agent : Winston, Architecte BMAD v6.12.4 | Projet BB — spike.

Statut : WL04.1–WL04.9 validées par le porteur ; WL04.10 préparée, soumise à validation. Aucun développement ni publication autorisés.

## 1. Objet et limites

Visualiseur et simulateur de l’expérience joueur, pas un éditeur, pas un moteur de match, pas de progression réelle, économie/gacha, effectifs, comptes/sauvegardes, administration ou multijoueur. Carte mondiale entière visible au cadrage initial, sans brouillard ni villes ; 12 régions accessibles/verrouillées. Carte régionale : États, frontières, destinations directement sélectionnables ; aucune étape État. Destination et équipes dans le même état fonctionnel, défi simulé. Retour sans perte du contexte, zoom/pan/recentrage, panneaux adaptatifs. Noms américains provisoires, corpus séparé. Direction comics médiéval-fantastique/portulan de Sally préservée.

Invariants N1 : W05, 222 surfaces, 8305 sommets recensés, 55 entités dont 54 géométriques, DC sans géométrie, 12 régions et 50 destinations inchangées. Aucun remplacement de lieu dans WL04 ; Mary pourra proposer des ajustements en WL06 seulement après autorisation. Objectifs N3 : paliers 50/250/500/1000, budgets et performance à qualifier. N2 : contrats obligatoires ; N4 : optimisations conditionnelles. Un échec de performance ne permet pas de contourner N1.

## 2. Socle technique observé

Au commit de référence, package.json : TypeScript 5.8.3, Node >=22, pnpm 10.11.0, ES Modules, scripts build/check/test/lab. tsconfig : strict ES2022, NodeNext, src → dist, lib ES2022 sans DOM. Lab HTML/CSS/JS natif, workers existants pour simulation sportive. Serveur `scripts/bb-lab-server.mjs` écoute 127.0.0.1 et sert uniquement HTML/CSS/JS/MJS sous lab/dist, Cache-Control no-store. Build offline collecte ces extensions, calcule SHA-256 et écrit offline-assets.js. SW actuel : install addAll des chemins, skipWaiting, activation clients.claim, suppression anciennes versions bb-lab-v1, lecture cache-first des chemins connus sans query. Ces constats sont issus des lectures WL04.1/2/8, pas une nouvelle vérification de main.

Décisions : page World Lab indépendante sur infrastructure partagée, moteur hybride image + SVG + HTML, aucun framework/service/base supplémentaire. Calculs purs TypeScript ; adaptateur navigateur JS. Aucun chargement de moteur sportif en World Lab ni d’atlas lors de l’ouverture Simulation Lab. Adapter serveur pour servir uniquement les ressources autorisées, MIME corrects, protection traversal et cohérence de version ; ne pas ouvrir les sources de production au serveur. Tester accès physique mobile via environnement autorisé et contexte sécurisé. Pas de modification effective.

## 3. Architecture logique

```text
W05 / W06    WL02    WL03 catalogue / sources / preuves
      \         |         /
       préparation hors runtime + vérification + manifestes
                         |
           WorldRepository   AssetLoader
                 |              |
           WorldSimulation      |
                 |              |
Navigation <--- MapInteraction   |
     |             |             |
     +---------- MapCamera       |
                    |            |
                MapDensity       |
                    +------------+
                          |
                     MapRenderer
                          |
            Mode joueur / Mode laboratoire
WorldDiagnostics observe les étapes, sans gouverner la navigation.
```

Les sept composants principaux et la responsabilité MapDensity sont détaillés CT10–18 ; Navigation est l’orchestration centralisée. Aucun microservice ni obligation de classe par composant. Données immuables, art, simulation et état de session séparés. Les calculs ne mutent pas les entrées. Le rendu représente les décisions de simulation, ne les produit pas. Référentiels versionnés et contrôlés.

## 4. Rendu et ressources

Six couches logiques : (C01) maître, (C02) fond artistique, (C03) frontières, (C04) accès/focus/sélection, (C05) marqueurs/noms, (C06) interface. C05 absent du monde. Fusion sélective des textures, reliefs et ornements statiques ; frontières et états dynamiques séparés. Le nombre de couches n’impose pas le nombre de textures. Le fond raster peut contenir des traits décoratifs mais ne détermine pas les hitboxes. Conserver possibilités de contrôle Lab lorsque sources disponibles.

GEO maître ; SRC originaux ; REV R1 ; REF C05-V2 ; RUN dérivés optimisés. Préserver fichiers et organisation WL03, utiliser révisions préférées, dériver sans écraser. Pipeline déterministe hors runtime ; versions outils, paramètres, empreintes source/sortie, dimensions/poids, contrôle art et géométrie. WebP candidat pour fonds, PNG préservé, SVG géométrie, variantes sans perte si nécessaire ; choix final après comparaison. Pas de tuiles, CDN, LFS, WebGL ni nouveau stockage externe prématurés. Les PNG de preuve peuvent inclure marqueurs/labels : inspecter, recomposer des fonds neutres si nécessaire et faire valider par porteur ; aucune recomposition dans WL04.

## 5. Caméra, gestes et densités

Référentiel maître unique (1448×1086), quatre espaces ; matrices affines inversibles par carte, cadrage Contain, échelle uniforme, ancrage du zoom, bornage du pan, contexte centre maître + zoom relatif par vue. Pas de rotation. DPR n’affecte pas les coordonnées de gameplay. Les 13 transformations raster restent bloquées, voir CT19.

SVG natif pour régions, complément géométrique pour contrôles/ambiguïtés. 222 surfaces n’impliquent pas 222 boutons. Régions multi-surfaces partagent ID ; micro-surfaces accessibles par région ou liste. Territoires informatifs joueur, inspection Lab. Priorité commandes > destinations/groupes > régions > inspection > fond ; décor non interactif. Pointer Events souris/toucher/clavier ; sélection relâchement, seuils et limites CT20, annulation après pan/pinch. Taille visuelle et cible CSS indépendantes de la position maître ; 44×44, accès alternatif pour ambiguïtés. Listes clavier, focus, texte pour verrouillage. Panneau latéral PC / inférieur mobile.

MapDensity : filtrage par région puis fenêtre + marge, projection CSS, collisions zones réelles, groupes temporaires déterministes, recontrôle groupes/singles ; zoom ciblé ou liste, pas de succession de zooms obligatoire. Hystérésis et priorité des noms CT21 ; états mixte/ouvert/fermé. Aucun changement de coordonnées ou de rattachement. Cas critique Jamestown/Fort Adams (4,03 unités SVG). Commencer comparaison directe, 124 candidats = 7626 paires ; mesurer avant grille/worker. Conserver l’accès à tous les membres.

## 6. Performance, ressources et cache

Mobile-first, un moteur ; Éco/Standard/HD, auto + manuel, plafonds CT24. Réduire animations puis densité de libellés puis résolution si nécessaire, sans perte fonctionnelle. Synchroniser mises à jour rAF, réutiliser DOM, transformer groupe SVG, séparer lectures/écritures, mesurer textes, éviter reconstruction complète. Une carte principale, deux fonds pendant transition ; relâcher références sans promettre libération GPU. Cache compressé distinct de mémoire décodée.

Monde en priorité : moteur/manifeste/géométrie régionale/fond monde/états. Corpus et symboles différables ; équipes à la demande ; aucune carte régionale ni original obligatoire au démarrage. Chargement régional à la demande, feedback immédiat, activation seulement quand scène compatible prête. Préchargement borné après monde utilisable, une demande simultanée, budget mobile cumulé 800 Ko, exclure verrouillés/HD/réseau contraint. Annulation, déduplication, dernière intention valide seule active.

SW partagé à faire évoluer : conserver namespace bb-lab-v1-* ; namespaces candidats bb-world-core-v1-*, bb-world-geo-v1-*, bb-world-assets-v1-* ; cache-first versionnés, manifeste réseau d’abord avec secours cohérent ; ne pas mettre l’atlas entier dans addAll. Ne pas supprimer ressources d’une version encore utilisée par une session, y compris multi-onglets. Activation sûre à concevoir et qualifier ; les mécanismes skipWaiting/clients.claim actuels sont un risque, pas un choix définitif. LRU ciblé, ressources protégées, quota/éviction explicites. Pas d’IndexedDB pour images au premier spike. Hors ligne partiel : monde/région seulement si toutes dépendances compatibles disponibles, états verrouillés indépendants.

## 7. Arborescence d’intégration proposée et validée D93

```text
assets/world/{textures,mountains,forests,destinations,ornaments}/  # patrimoine WL03 annoncé
scripts/world/catalogues/wl03.json
scripts/world/spike/                         # scripts Sally à préserver
scripts/world/runtime/                       # futurs outils RUN
src/world/{contracts,repository,camera,density,simulation,navigation}.ts
lab/world/{index.html,app.mjs,renderer.mjs,interaction.mjs,asset-loader.mjs,diagnostics.mjs,style.css}
lab/world/assets/{geometry,maps,markers}/
lab/world/assets/manifest.json
lab/sw.js                                    # existant, évolution future
scripts/bb-lab-offline.mjs                    # existant, évolution future
scripts/bb-lab-server.mjs                     # existant, évolution future
tests/world-*.test.mjs
_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/ # immuable
_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl03/ # SVG régional annoncé
_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl04/ # destination proposée du dossier
_bmad-output/test-artifacts/world/            # preuves WL03 et futures preuves
```

Emplacements WL03 annoncés mais non contrôlés sur main. Ne pas déplacer ni créer sans autorisation. Archive C05-V2 non structurée pour dépôt direct, ne pas décompresser à la racine. Le chemin checkpoint-wl04 est proposé pour la sauvegarde future, pas un fichier distant existant.

## 8. Feuille de route et traçabilité

D01–D95 : voir WL04-DECISIONS.md. CT01–26 : WL04-CONTRATS.md. Les 142 critères historiques et 36 contrôles Q : WL04-QUALIFICATION.md et CSV compagnon. Les portes GATE 0–5 et limites de qualification sont obligatoirement transmises. Aucun développement ouvert ni test runtime exécuté.

## 9. Réserves et arbitrages

Archives binaires manquantes, publication main non confirmée, transformations exactes et ancres à établir, fonds dynamiques à inspecter, intégration artistique et compression à qualifier, pas de certification BB-GFX V2. Appareils physiques, corpus élargis et mesures manquants. Contrat statistique D92 : P95 et minimum 30 FPS ; « proche de 60 » nécessite bande chiffrée si utilisée comme seuil de réussite ; choix de percentile et répétitions froid régionales à confirmer. Les détails de mise à jour multi-onglets et sécurité distribution restent à concevoir dans WL05. Aucune hypothèse non vérifiée n’est assimilée à une preuve.

## Sources et références

- [Commit de référence](https://github.com/JeanLamora75/BB/tree/4fdc0dea347963b810c256acf9357074cbc74398) ; branche `spike/world-lab-w05` (tête constatée à WL04.1, non revérifiée à WL04.10).
- [AGENTS.md](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/AGENTS.md) ; [Winston — SKILL.md](https://github.com/JeanLamora75/BB/blob/main/.agents/skills/bmad-agent-architect/SKILL.md).
- [W05 maître](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/W05-maitre.svg), [catalogue](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/catalogue-55-entites.json), [surfaces](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/surfaces-222.csv), [W06 clôture](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w06/CLOTURE.md).
- [WL01](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl01/WL01-cadrage-fonctionnel.md), [WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-referentiel-destinations.md), [CSV WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-destinations-50.csv).
- [package.json](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/package.json), [tsconfig](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/tsconfig.json), [serveur](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-server.mjs), [build offline](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-offline.mjs), [Service Worker](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/sw.js), [app Lab](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/app.mjs).
- ZIP local `BB-WL04-transmission-Winston(1).zip` : TRANSMISSION.md, archives.json, wl03-catalogue.json, C05-geometrie.json, C05-V2-harmonisation.json. Rapports relus lors de la consolidation ; pas de certification binaire.
- D01–D95 et critères AC-* : validations successives dans la conversation WL04, transcrites dans ce dossier.

