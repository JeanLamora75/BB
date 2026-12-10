# DS-DEV02.4 — Intégration Node.js / PostgreSQL

Décision du 10 décembre 2026 : bb est la base cible, bb_test la base de qualification. Cette décision remplace les anciennes dénominations bb_spike et bb_spike_test dans les livrables historiques DS05/DS06 et les documents du socle. Installation unique BB/pgsql/, port 55433, rôles bb_owner, bb_app, bb_test inchangés. Pilote pg 8.16.3, aucun ORM.

Preuve Windows fournie : le premier init-db.mjs a créé les anciennes bases et validé les connexions authentifiées et l'absence de CONNECT croisé. Après synchronisation GitHub Desktop, démarrer Test-BB-Data-Studio.bat et laisser le serveur actif ; fermer les autres clients SQL, puis lancer node scripts/data-studio/init-db.mjs dans une seconde fenêtre. Le bootstrap identifie le cluster existant, prend le verrou consultatif, vérifie les noms et propriétaires, refuse les collisions et connexions actives, renomme les anciennes bases dans une transaction, puis vérifie les connexions cibles. Le module database-migration.mjs est intégré au script existant ; pas de commande supplémentaire. Aucun DROP ni réinitialisation. Si les noms cibles existent déjà sans anciennes bases, le renommage ne fait rien. Les droits et données sont préservés par le renommage. Les nouveaux droits sur les tables restent à définir en DS-DEV02.5.

Validation réelle du renommage à effectuer sur Windows. Les tests ajoutés simulent les requêtes SQL ; ils ne constituent pas une preuve d'exécution DDL sur PostgreSQL. Les anciens noms ne doivent subsister que dans la migration, ses tests et les documents historiques.

## Clôture validée le 10 décembre 2026
Le porteur a exécuté init-db.mjs après migration : bb_app / bb, bb_test / bb_test, Bases disponibles. Cette preuve valide les connexions pg et le contrôle CONNECT croisé du script. DS-DEV02.4 clôturé par le porteur. Les tests du dernier renommage n'ont pas été exécutés côté agent ; aucune qualification métier revendiquée.
