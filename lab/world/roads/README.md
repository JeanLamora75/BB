# WL08 — R01 Pacifique — prototype applicatif V0.1

Statut : spike ; qualification algorithmique réussie, validation visuelle et qualification applicative complète en attente. Aucun déploiement.

## Source et périmètre
- Référence : a8efb747d7aa7751bfdcca2298045280b4a53a1a (spike/world-map-capitals).
- Branche dédiée : spike/world-map-roads, créée depuis cette référence après constat d'absence distante.
- Corpus : lab/world/assets/geometry/pilot.mjs, R01 uniquement (WA, OR, CA, NV).
- Texture : RUN-R01-standard-map-default, maps/world-lab-run-v1/standard/map/R01-default.webp, SHA256 déclaré au manifeste : 12cd1234fb54b759117218db2849fae339f8554cbbcf20037e9cbd54f80f976c.
- Les quatre documents WL08 de John sont arrivés sur la branche pendant le développement. Ils ont été conservés et les décisions normatives ont été relues avant la finalisation. D43/D66 : les six traversées restent LM-L ; D44–D51 : chemins discontinus et zoom progressif ; D35 : passages interrégionaux candidats inactifs ; D52–D61 : métadonnées et protection renforcées. Les résultats préliminaires présentant une LM-M sont obsolètes.

## Implémentation
- generate-r01.mjs : visibilité sur les surfaces géométriques, chemins minimaux, sélection RP puis RS puis CH, simplification et coupe de coins sous contrôle des obstacles, recherche de ports et traversées, division des intersections terrestres, dédoublonnage par priorité de catégorie, contrôle final.
- ../assets/roads/R01.mjs : référentiel autonome, identifiants déterministes fondés sur les destinations et coordonnées, segments bidirectionnels.
- cli-r01.mjs : vérification ou écriture explicite seulement ; un nœud ou segment portant protected:true ou origin:manual, ou une exclusion dans protectedExclusions, interdit la régénération qui l'écraserait. Pas d'éditeur, pas de fusion automatique des corrections. Contrôle du format et garde-fou avant remplacement ; l'analyse de conflit et le calcul local sont différés.
- ../road-layer.mjs : couche SVG indépendante des textures ; matrice de la caméra existante ; pointer-events:none ; épaisseurs relatives 100/60/35 ; masquage ; pas de recalcul.
- ../renderer.mjs, ../app.mjs, ../index.html : intégration ciblée.
- Vue locale : destination/défi ou zoom régional à partir de ×2,2 (retour au niveau régional sous ×1,8). Hystérésis, seuils et épaisseurs absolues à éprouver visuellement. Les six traversées sont LM-L, conformément à D66 ; LM-M reste supportée par le filtre sans segment actif R01. Les chemins sont discontinus ; le maritime est rendu sous les routes terrestres. Affichage du candidat désactivé au chargement, activation volontaire par la case Réseau R01 (prototype).
- Pas de données explicites de relief ou de biome dans pilot.mjs ; aucune inférence à partir des textures.

## Mesures
28 destinations (4 M, 18 V, 6 P), 29 liaisons terrestres sélectionnées et 12 accès portuaires, 6 traversées, 12 ports, 8 carrefours, 15 points de forme, 63 nœuds, 75 segments (RP 11, RS 47, CH 11, LM-L 6, LM-M 0).
Toutes les traversées candidates de la mission ont été obtenues. Les six sont LM-L, y compris Seattle–Bellingham. La correction de catégorie ne modifie aucun tracé ni identifiant de segment.
Connexité : 28/28, tous les nœuds accessibles. Contrôles géométriques sur 75/75 segments réussis.

Degrés : 4/4 M, 13/18 V, 6/6 P dans leur intervalle cible ; 23/28 au total. Los Angeles, Spokane, Bellingham, San Luis Obispo : 1 ; Eugene : 5. Ne pas ajouter de détour uniquement pour satisfaire un quota. Ces écarts sont à examiner visuellement et ne sont pas déclarés définitivement acceptés.

Mesures de sinuosité et lissage désormais persistées dans report.ratios et report.smoothing ; recalcul strictement identique.
- RP : 3 liaisons, sinuosité min 1,0043, max 1,0281 (cible max 1,15).
- RS : 32 liaisons, accès portuaires inclus, min 1,0000, max 1,0603 (cible max 1,25).
- CH : 6 liaisons, accès portuaires inclus, min 1,0000, max 1,1187 (cible max 1,40).
- 20 coins non protégés candidats au lissage sur les liaisons retenues : 2 coupes valides, 18 conservés ; la sécurité géométrique prime. Aucun dépassement de sinuosité sur les 41 liaisons terrestres retenues.

## Passages interrégionaux (D35)
Cinq candidats géométriques sans route active : WA–ID, OR–ID, NV–ID, NV–UT (R02) et CA–NM (R03). Le dernier repose sur un contact partagé très court (0,3333 unité BB), donc à examiner particulièrement ; aucune desserte ni franchissabilité n'est certifiée. Les coordonnées sont dans report.interregionalCandidates. Aucun autre réseau régional n'est généré.

## Tests exécutés
Les 9 cas de tests enregistrés dans tests/world-roads-r01.test.mjs ont été exécutés depuis les fichiers distants dans un environnement JavaScript V8 avec assertions équivalentes et DOM simulé : 9/9 réussis. Comparaison exacte du texte du référentiel généré : identique. Ce n'est pas une exécution du lanceur node:test ni un test E2E dans un navigateur.
1. Identité/coordonnées des 28 destinations.
2. Catégories, unicité, bidirectionnalité, connexité, ports/carrefours.
3. Contrôle géométrique indépendant des 75 segments après consolidation.
4. Intersections terrestres divisées et recouvrements mutualisés.
5. Recalcul strictement identique depuis le corpus.
6. Visibilité des trois vues, masquage, absence en R02.
7. SVG simulé : proportions, pointer-events, caméra, masquage et restauration.
8. Protection des corrections, ajouts et exclusions volontaires.
9. Audit du lissage, de la sinuosité et des passages non activés.
Le garde-fou pur a été testé ; l'écriture atomique du CLI sur le système de fichiers n'a pas été testée dans cet environnement.

## Vérification locale
Depuis la racine du dépôt, sur la branche dédiée :
```powershell
node --test tests/world-roads-r01.test.mjs
node lab/world/roads/cli-r01.mjs --check
```
Le Lab importe dist/world/repository.js, navigation.js, simulation.js et density.js. Ces fichiers compilés ne sont pas disponibles via GitHub sur la référence ; les chemins src/world/repository.ts et src/world/navigation.ts ont aussi renvoyé 404. Le package.json de référence ne déclare pas build:world. Le serveur scripts/bb-lab-server.mjs de référence ne sert pas les fichiers JSON/WebP. Aucune restauration de runtime, modification de serveur ou fusion interbranche n'a été effectuée sans autorisation.
Le verdict E2E, la lecture de la texture réelle et l'absence de régression de navigation sur navigateur restent donc à qualifier. Aucun run push retourné pour le commit de tests ad5f6be65a80b5f2cd4c1b26941ed9646dc923dc. Les suites existantes et le test navigateur n'ont pas été exécutés. Critères D59 et D51 : candidat masqué par défaut ; pas de GO applicatif complet.

## Décision de clôture technique
GO algorithmique et référentiel R01 ; GO pour revue du code ; NO GO pour qualification visuelle complète et extension à R02–R12. Aucune modification de main ou Jira effectuée. Aucun moteur de déplacement, Data Studio ni PostgreSQL.
