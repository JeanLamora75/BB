# WL08 — R01 Pacifique — prototype applicatif V0.1

Statut : spike ; qualification algorithmique réussie, validation visuelle et qualification applicative complète en attente. Aucun déploiement.

## Source et périmètre
- Référence : a8efb747d7aa7751bfdcca2298045280b4a53a1a (spike/world-map-capitals).
- Branche dédiée : spike/world-map-roads, créée depuis cette référence après constat d'absence distante.
- Corpus : lab/world/assets/geometry/pilot.mjs, R01 uniquement (WA, OR, CA, NV).
- Texture : RUN-R01-standard-map-default, maps/world-lab-run-v1/standard/map/R01-default.webp, SHA256 déclaré au manifeste : 12cd1234fb54b759117218db2849fae339f8554cbbcf20037e9cbd54f80f976c.
- Les règles transmises dans la mission constituent la référence fonctionnelle utilisée ; le dossier des 70 décisions de John n'a pas été retrouvé sur une branche dédiée préexistante. Pas de réconciliation individuelle de ces décisions.

## Implémentation
- generate-r01.mjs : visibilité sur les surfaces géométriques, chemins minimaux, sélection RP puis RS puis CH, simplification et coupe de coins sous contrôle des obstacles, recherche de ports et traversées, division des intersections terrestres, dédoublonnage par priorité de catégorie, contrôle final.
- ../assets/roads/R01.mjs : référentiel autonome, identifiants déterministes fondés sur les destinations et coordonnées, segments bidirectionnels.
- cli-r01.mjs : vérification ou écriture explicite seulement ; une correction portant protected:true sur un nœud ou segment interdit la régénération qui l'écraserait. Pas d'éditeur, pas de fusion automatique des corrections.
- ../road-layer.mjs : couche SVG indépendante des textures ; matrice de la caméra existante ; pointer-events:none ; épaisseurs relatives 100/60/35 ; masquage ; pas de recalcul.
- ../renderer.mjs, ../app.mjs, ../index.html : intégration ciblée.
- Vue locale interprétée comme destination/défi du modèle de navigation existant ; aucun seuil de zoom supplémentaire. LM-M si l'une des destinations desservies est une métropole, LM-L sinon : convention provisoire à valider. Les couleurs, tirets, épaisseurs absolues et rayon de visibilité de 45 unités sont des paramètres techniques provisoires.
- Pas de données explicites de relief ou de biome dans pilot.mjs ; aucune inférence à partir des textures.

## Mesures
28 destinations (4 M, 18 V, 6 P), 29 liaisons terrestres sélectionnées et 12 accès portuaires, 6 traversées, 12 ports, 8 carrefours, 15 points de forme, 63 nœuds, 75 segments (RP 11, RS 47, CH 11, LM-L 5, LM-M 1).
Toutes les traversées candidates de la mission ont été obtenues. Seattle–Bellingham est LM-M ; les cinq autres sont LM-L.
Connexité : 28/28, tous les nœuds accessibles. Contrôles géométriques sur 75/75 segments réussis.

Degrés : 4/4 M, 13/18 V, 6/6 P dans leur intervalle cible ; 23/28 au total. Los Angeles, Spokane, Bellingham, San Luis Obispo : 1 ; Eugene : 5. Ne pas ajouter de détour uniquement pour satisfaire un quota. Ces écarts sont à examiner visuellement et ne sont pas déclarés définitivement acceptés.

Mesures supplémentaires par instrumentation non persistante du générateur : résultat sérialisé identique au référentiel après retrait des métriques d'audit.
- RP : 3 liaisons, sinuosité min 1,0043, max 1,0281 (cible max 1,15).
- RS : 32 liaisons, accès portuaires inclus, min 1,0000, max 1,0603 (cible max 1,25).
- CH : 6 liaisons, accès portuaires inclus, min 1,0000, max 1,1187 (cible max 1,40).
- 20 coins non protégés candidats au lissage sur les liaisons retenues : 2 coupes valides, 18 conservés ; la sécurité géométrique prime. Aucun dépassement de sinuosité sur les 41 liaisons terrestres retenues.

## Tests exécutés
Les 7 cas de tests enregistrés dans tests/world-roads-r01.test.mjs ont été exécutés dans un environnement JavaScript V8 avec assertions équivalentes et DOM simulé : 7/7 réussis. Ce n'est pas une exécution du lanceur node:test ni un test E2E dans un navigateur.
1. Identité/coordonnées des 28 destinations.
2. Catégories, unicité, bidirectionnalité, connexité, ports/carrefours.
3. Contrôle géométrique indépendant des 75 segments après consolidation.
4. Intersections terrestres divisées et recouvrements mutualisés.
5. Recalcul strictement identique depuis le corpus.
6. Visibilité des trois vues, masquage, absence en R02.
7. SVG simulé : proportions, pointer-events, caméra, masquage et restauration.
Le garde-fou de protection et l'écriture atomique du CLI sont implémentés, mais leur exécution sur le système de fichiers n'a pas été testée dans cet environnement.

## Vérification locale
Depuis la racine du dépôt, sur la branche dédiée :
```powershell
node --test tests/world-roads-r01.test.mjs
node lab/world/roads/cli-r01.mjs --check
```
Le Lab importe dist/world/repository.js, navigation.js, simulation.js et density.js. Ces fichiers compilés ne sont pas disponibles via GitHub sur la référence ; les chemins src/world/repository.ts et src/world/navigation.ts ont aussi renvoyé 404. Le package.json de référence ne déclare pas build:world. Le serveur scripts/bb-lab-server.mjs de référence ne sert pas les fichiers JSON/WebP. Aucune restauration de runtime, modification de serveur ou fusion interbranche n'a été effectuée sans autorisation.
Le verdict E2E, la lecture de la texture réelle et l'absence de régression de navigation sur navigateur restent donc à qualifier. Aucun run push ni statut CI retourné pour le commit de tests 847a1316fb350c9e68c273bbaf0e5e85959bf608.

## Décision de clôture technique
GO algorithmique et référentiel R01 ; GO pour revue du code ; NO GO pour qualification visuelle complète et extension à R02–R12. Aucune modification de main ou Jira effectuée. Aucun moteur de déplacement, Data Studio ni PostgreSQL.
