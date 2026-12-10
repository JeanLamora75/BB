# DS-SP03.1 + DS-IMG03.1 — Migration additive coordonnée
Amelia — 10 décembre 2026 — qualification du premier lot uniquement.

## Références et périmètre
- [Dossier de transmission validé](https://github.com/JeanLamora75/BB/blob/425bcd886e639219c26a15fbb83263662bc0b9de/_bmad-output/planning-artifacts/architecture/spike-data-studio-images/DS-IMG-SP-transmission-amelia.md).
- Base main 689abd2db77041946f192c7fff8824333270661d ; branche spike/data-studio-sponsors-images ; code testé 7be32b3bf74b8f644367982ec29eb069ed7113d2.
- 7 colonnes TEXT NULL sans défaut, 4 contraintes CHECK, 0 nouvelle table. Inventaire attendu 11/22. Ni catalogue graphique, ni classification. Aucun changement de CRUD, UI, CSV, localisation, mécanique, assets ou Labs.
- SQL additif data/schema/sponsors-images-v1.sql ; schema.sql pour installation neuve ; scripts/data-studio/sponsors-images-core.mjs pour contrôle strict du contrat et transaction, migrate-sponsors-images-v1.mjs pour action manuelle après Go. prepare-data-studio.mjs et apply-schema.mjs refusent l'ancien schéma/état incompatible ; le lanceur ne migre pas automatiquement les données réelles. Deux bases = deux transactions ; reprise explicite après échec partiel. Aucun DROP ni UPDATE de lignes métier dans la migration.
- La commande manuelle exige --apply-after-backup et confirmation interactive. Ce garde technique ne prouve pas une sauvegarde restaurée ni ne remplace le Go du porteur. Ne pas l'exécuter sur le poste réel sans ces prérequis.

## Preuves CI relevées
|Run|Commit|Résultat attesté à la rédaction|
|---|---|---|
|[PostgreSQL 17 — 48608809199](https://github.com/JeanLamora75/BB/actions/runs/48608809199)|6ea3af66c88d8f13c08ca67567e8dd6f86a2e39b|Étapes Node qualification et PostgreSQL qualification terminées avec succès.|
|[PostgreSQL 18 — 48609168820](https://github.com/JeanLamora75/BB/actions/runs/48609168820)|7be32b3bf74b8f644367982ec29eb069ed7113d2|Étapes Node qualification et PostgreSQL qualification terminées avec succès. Suite historique générale en cours au relevé, non comptée comme réussie.|
La seconde qualification couvre le major PostgreSQL 18 du contrat BB sur Linux (pas la distribution Windows 18.7-3 réelle). Les tests emploient un service CI jetable, refusent tout cluster BB préexistant et le port BB 55433. Les données sont fictives.

|Vérification du lot|Résultat / limite|
|---|---|
|Installation neuve bb et bb_test|Réussie, contrôle des 11/22 tables et des 7 colonnes/4 contraintes.|
|Upgrade legacy des deux bases|Réussi sur le schéma historique exact et migrations métier/domaines existantes.|
|Rejeu idempotent|Réussi, pas de DDL supplémentaire si conforme.|
|Rollback après échec forcé|Réussi dans chaque base (permission manquante après DDL).|
|Empreintes SHA256 des anciennes lignes|Identiques avant/après sur fixtures items, sponsors, objectives, objective_rewards, resolutions, effects, outcomes, outcome_effects.|
|Contraintes noms et reach, FK sponsor|Réussies sur fixtures.|
|Blocage démarrage ancien/partiel|Tests de garde réussis ; pas de démarrage réel Windows.|
|Persistance après reconnexion avec rôles applicatifs|Réussie ; pas de preuve de redémarrage du serveur PostgreSQL ni de restauration physique du poste utilisateur.|
|Non-régression Data Studio (suite Node)|Étape réussie.|
|Non-régression historique générale|En cours au relevé ; consulter run exact. Aucun Lab modifié.|
|DS-FIX02 réel|Non exécuté, poste/cluster réels non accessibles, aucune preuve locale fournie pour ce lot, aucun Go de migration réelle.|
Aucun résultat non exécuté n'est compté comme réussite. Les 26 CA complets relèvent des étapes ultérieures.

## Décision de lot
Migration implémentée et qualification SQL/Node isolée réussie. Clôture finale conditionnée à la vérification de la suite historique générale ; Go migration réelle distinct, interdit en l'absence de preuve de sauvegarde restaurable et autorisation. Aucun début de DS-SP03.2 / DS-IMG03.2. Aucun changement de main ou Jira.

## Consolidation du 10 décembre 2026 — formulaires et CSV (DS-SP04 / DS-IMG04, périmètre technique)
Les sections précédentes décrivent l'état du premier lot à sa rédaction. Le porteur a depuis autorisé les formulaires et confirmé la réussite de la migration sur son PC ; aucun diagnostic post-migration ni preuve de restauration locale n'a été directement inspecté par Amelia. Aucun nouveau DDL après la migration des sept colonnes.
- Référence de conception : [transmission](https://github.com/JeanLamora75/BB/blob/425bcd886e639219c26a15fbb83263662bc0b9de/_bmad-output/planning-artifacts/architecture/spike-data-studio-images/DS-IMG-SP-transmission-amelia.md).
- [CI du correctif de migration](https://github.com/JeanLamora75/BB/actions/runs/48612540017), commit 69947f9828702f248636846a4d3e35dec3966f6a : 200 tests Data Studio, 1 intégration PostgreSQL 18.7 (séparée, ignorée dans suite Node), 304 historiques : 505 réussites, zéro échec.
- [CI intermédiaire 48614752693](https://github.com/JeanLamora75/BB/actions/runs/48614752693), commit 9c970c37f5c3aa05251b73beb769acbe292a94db : Node, PostgreSQL et parcours Chromium réussis. Les deux premiers essais avaient échoué dans l'outillage navigateur (runner Ubuntu incompatible, puis attente Playwright incompatible avec CSP). Corrections : Ubuntu 24.04, sélecteurs/polling sans relâcher CSP.
- [CI finale 48615015069](https://github.com/JeanLamora75/BB/actions/runs/48615015069), commit 6d664865c1a1f7052858c72a8fdd1a9994206efd : installation figée, Node : Réussi ; PostgreSQL + Chromium : Réussi ; historiques : En cours ; Windows : réussi (2 tests, zéro échec).
- Les changements depuis le run intermédiaire sont le lockfile produit par pnpm en CI, les tests WebP supplémentaires et le workflow Windows/frozen. Aucune modification du code applicatif entre 9c970c3 et 6d66486.
- Décodeur unique sharp 0.34.5 ajouté pour respecter DS-IMG-A04 (lecture et décodage complet borné PNG/WebP côté serveur, y compris import CSV). Validation structurelle seule insuffisante ; fixture PNG corrompue rejetée. Pas de nouvelle table, de pipeline, de génération, de catalogue. Playwright uniquement dans CI, pas une dépendance runtime. Après pull, installer via corepack pnpm install --frozen-lockfile ; aucune remigration requise.

|Contrôle technique|Preuve / statut|
|---|---|
|Création sponsor FR/EN, description/slogan, origine et logo, rayonnement|Parcours Chromium intermédiaire réussi sur PostgreSQL jetable, SQL et JSON temporaires relus|
|Duplication sponsor|Parcours réussi : nouveau code, clés indépendantes, logo partagé, aucun objectif copié|
|Création item et aperçu/fallback|Parcours réussi : icône sélectionnée, illustration absente -> icône, absence externe -> remplacement et référence conservée|
|CSV modèles/global/filtré|Parcours réussi : entêtes, lignes filtrées identiques ; encodeur commun|
|CSV historique|Parcours réussi : conservation logo, association icône lors modification prix, ancien format accepté|
|CSV format complet et conflit|Parcours réussi : dissociation explicite, référence inconnue refusée, aperçu périmé après disparition fichier => HTTP 409, prix inchangé|
|Contrôles fichiers|Tests Node et Windows : PNG/WebP, corrompu, animation, traversal, famille, MIME ; garde racines temporaires|
|Non-régression et protection relations|Run 48612540017 complet ; suite finale en cours ; empreintes fixtures et FK sponsor protégées|
|Restauration physique et validation visuelle sur PC réel|Non inspectées ; confirmation utilisateur de migration uniquement. Pas de certification exhaustive des 26 CA à partir de ces seules preuves.|

Verdict au dernier relevé : parcours technique navigateur réussi sur le code applicatif final (run intermédiaire), installation et tests Windows validés sur commit figé ; CI finale PostgreSQL/Chromium réussi, historiques en cours. Pas de GO définitif de publication avant succès intégral du run final. Aucun changement main/Jira, aucune opération sur bases locales ni assets utilisateur par Amelia.

## Clôture technique — 10 décembre 2026
Le run final [48615015069](https://github.com/JeanLamora75/BB/actions/runs/48615015069), commit applicatif 6d664865c1a1f7052858c72a8fdd1a9994206efd, est terminé avec conclusion success pour les deux jobs. Ce relevé remplace les statuts provisoires ci-dessus.

|Suite|Réussites|Échecs|
|---|---:|---:|
|Data Studio Node|200|0|
|PostgreSQL 18.7 et Chromium (intégration)|1|0|
|Historique général|304|0|
|Windows (tests ciblés)|2|0|
|Total des exécutions|507|0|

Le test d'intégration PostgreSQL ignoré intentionnellement dans la suite Node est exécuté avec succès séparément. Les deux tests Windows recouvrent des cas de la suite Node ; le total représente des exécutions et non des scénarios distincts.

Preuves isolées de préservation des anciennes lignes : bb 11 tables SHA256 904738b747a816f31d112667031d141d359e7fe89793500126681fda3147d3fc ; bb_test 22 tables SHA256 2cea36ce0049d9cfd1d96ce44ca20aa3681ce11d6cebadd7cf3e96c784f30154. Parcours navigateur et CSV confirmé dans les logs du job 149397360560. Le job Windows 149397360205 confirme l'installation figée et les deux tests ciblés.

Verdict : GO publication sur main, qualification technique migration/formulaires/CSV clôturée. Autorisation explicite du porteur obtenue sous condition de succès des tests, désormais satisfaite. Base main vérifiée à 689abd2db77041946f192c7fff8824333270661d ; branche sans retard ; seuls rapports documentaires modifiés depuis le code testé. Publication par fast-forward non forcé avec contrôle de la référence attendue. Aucune nouvelle migration, aucun changement Jira. La restauration physique du poste utilisateur, le diagnostic post-migration réel et la validation visuelle locale ne sont pas certifiés indépendamment ; la migration locale est déclarée réussie par le porteur. Ne pas assimiler cette clôture technique à une certification exhaustive indépendante de chacun des 26 CA. Aucun fichier graphique produit. Après mise à jour locale : corepack pnpm install --frozen-lockfile, puis lancement normal ; aucune remigration si les deux bases sont conformes.
