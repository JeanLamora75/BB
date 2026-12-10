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
