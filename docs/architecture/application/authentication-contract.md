# BB — Contrat technique APP03
Version 1.0 — Amelia — base APP02 d0d3eff78486cc5791248674a75d7c59b720bc15.
Références : [APP01](application-shell-contract.md), [APP02](application-technical-contract.md), [APP05](application-shell-ux-contract.md).

## Décisions
Identifiant e-mail normalisé, vérification e-mail différée (champ email_verified_at nullable,
aucune adresse annoncée vérifiée), session absolue de 168 heures, nom du manager
pendant onboarding. Aucun manager ou club fictif créé par l'inscription.
La création métier du club et la vérification effective de l'adresse e-mail
relèvent d'étapes ultérieures. Aucun fournisseur d'e-mail imposé.
Mot de passe : 12 à 128 caractères (512 octets maximum), scrypt-v1 salé
(16 octets aléatoires, N=32768, r=8, p=3, sortie 32 octets), limite de deux
hachages simultanés. Aucune nouvelle dépendance.

## Infrastructure PostgreSQL isolée
L'audit de src/data-studio/database.mjs et scripts/data-studio/bootstrap-core.mjs
confirme le cluster local et les rôles bb_owner/bb_app/bb_test du Data Studio.
Réutiliser le moteur PostgreSQL et le pilote pg déjà présent, mais ne pas
réutiliser ces rôles, leurs fichiers de secrets ni leurs bases bb/bb_test.
Deux nouvelles bases, quatre rôles sans privilèges globaux ni appartenance :
- bb_game : propriétaire bb_game_owner ; compte de service bb_game_app.
- bb_game_test : propriétaire bb_game_test_owner ; service bb_game_test_app.
L'administration locale doit créer ces rôles/bases sur le cluster existant.
Aucune provision ni mutation de ce cluster n'a été exécutée à distance.
Les URLs de connexion sont fournies explicitement par environnement, jamais
versionnées ; hôtes loopback uniquement, identités exactes, aucun paramètre URL.
Les comptes de service ne doivent avoir accès à aucune autre base BB ; le
contrôle d'identité refuse un rôle privilégié ou membre d'un autre rôle.
En cas de doute, arrêter et vérifier les droits plutôt que les élargir.

### Préparation locale (administrateur du cluster)
À exécuter une seule fois après contrôle de l'absence de collisions, via psql
sur le cluster BB existant. Ne pas exécuter sur un cluster tiers ou modifier
les rôles historiques ; si une base ou un rôle existe, vérifier son identité.
Les commandes \password demandent le secret sans le mettre dans le dépôt.

```sql
CREATE ROLE bb_game_owner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE bb_game_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE bb_game_test_owner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE bb_game_test_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
\password bb_game_owner
\password bb_game_app
\password bb_game_test_owner
\password bb_game_test_app
CREATE DATABASE bb_game OWNER bb_game_owner;
CREATE DATABASE bb_game_test OWNER bb_game_test_owner;
REVOKE ALL ON DATABASE bb_game FROM PUBLIC;
REVOKE ALL ON DATABASE bb_game_test FROM PUBLIC;
GRANT CONNECT ON DATABASE bb_game TO bb_game_app;
GRANT CONNECT ON DATABASE bb_game_test TO bb_game_test_app;
```

Ne pas transmettre les mots de passe dans le chat. Fournir l'URL privée du
propriétaire via BB_AUTH_MIGRATION_URL, puis lancer
`node scripts/bb-auth-migrate.mjs app` ; pour le test, fournir l'URL de
bb_game_test_owner et lancer `node scripts/bb-auth-migrate.mjs test`.
Utiliser le port réel du cluster local. La migration 001 est transactionnelle,
verrouillée et versionnée par checksum ; une collision/incompatibilité bloque.
Elle établit le schéma bb_game, les cinq tables, les index et les droits
minimaux. Le compte runtime ne peut écrire dans managers ou clubs, ni créer
de tables. Les migrations suivantes doivent être explicites et versionnées.

### Démarrage
Fournir BB_AUTH_DATABASE_URL avec l'URL du rôle bb_game_app vers bb_game, puis
`node scripts/bb-app-server.mjs` ou Start-BB.bat depuis le même environnement.
L'URL de migration (plus privilégiée) ne doit pas être transmise au serveur.
Sans URL runtime, APP02 reste accessible mais toutes les routes privées restent
fermées. Si une URL est configurée et invalide, le démarrage échoue.
Le serveur conserve l'écoute locale 127.0.0.1 et BB_APP_PORT. Le mode production
est refusé : HTTPS, Secure cookies, politique de proxy, messagerie et limites
distribuées devront être qualifiés avant exposition publique.

## HTTP et contrat APP06
GET/HEAD /login, /register, /forgot-password, /reset-password affichent des
formulaires techniques (pas le design APP04). POST sur ces routes accepte
uniquement application/x-www-form-urlencoded, maximum 8192 octets.
POST /logout révoque la session et redirige vers /. L'inscription ne
crée que le compte et redirige vers /login ; aucun pseudo requis. Les emails
dupliqués ne sont pas un nouveau compte. Connexion valide : nouveau jeton,
rotation de la session précédente, redirection vers /game.
GET /game : redirection vers onboarding si aucun club initialisé, office sinon.
L'office et les autres écrans métier restent des états indisponibles explicites.
GET ou HEAD /api/session : contexte réel du compte (accountId, email, emailVerified,
managerId, clubId, clubInitialized, next). GET /api/clubs/:uuid : données du
club détenu par la session uniquement ; 403 pour tout autre club. API sans
session : 401. Toute mutation métier non implémentée reste bloquée.

Sessions : token opaque de 256 bits, seulement SHA-256 en DB, expiration
absolue côté serveur et cookie HttpOnly, SameSite=Strict, pas de Domain,
Path=/, Max-Age=604800. La version locale HTTP n'est pas une configuration
production. Reset : SHA-256 du jeton, 30 minutes, usage unique transactionnel,
révocation de toutes les sessions. Les mutations exigent l'origine locale
exacte, cookie CSRF aléatoire et valeur formulaire correspondante. Le serveur
authentifié refuse les hôtes non locaux. Les limites en mémoire sont bornées
par minute, par adresse et par action/identifiant, plus un plafond global ;
les limites sont réinitialisées au redémarrage (qualification production à faire).
Requêtes SQL paramétrées, verrou de ligne sur les comptes pour éviter une
course entre connexion et récupération, aucune donnée de compte ni secret
journalisé. Les chemins et ressources autorisés APP02 sont conservés.
Les accès métier futurs doivent vérifier la propriété des ressources pour
chaque opération serveur ; ne pas accepter un accountId fourni par le client.

## Récupération
Le transport de messagerie est injectable : BB_AUTH_MAILER_MODULE doit être
le chemin absolu d'un module local de confiance exportant async
sendPasswordReset({to,resetUrl}). Sans transport, la récupération retourne
503 explicitement. Les liens ne sont pas affichés ni journalisés par BB.
Le transport réel et le domaine HTTPS public sont à valider séparément.
La réponse est générique pour un e-mail inconnu ; la durée de traitement
peut encore différer selon la livraison. Une stratégie de file de livraison
et d'anti-énumération doit être qualifiée avant publication.

## Qualification
Sous Node.js 24.24.0 : 13 tests recensés, 12 réussis, zéro échec et un test
PostgreSQL réel sauté. Tests HTTP et cryptographiques directs Node.js, double de persistance isolé
uniquement dans les tests. Les tests APP02 restent exécutables sans DB.
Le test PostgreSQL réel est conditionnel à BB_AUTH_TEST_DATABASE_URL (rôle
bb_game_test_app), après migration test. Il couvre transactions concurrentes
de reset, révocation, expiration et interdiction d'écriture métier.
Commande : node --test tests/application-foundation.test.mjs tests/application-authentication.test.mjs tests/application-authentication-postgres.test.mjs.
Il n'y a pas de serveur PostgreSQL ni de cluster BB disponible dans l'environnement
de réalisation : migration SQL et transactions réelles non qualifiées ;
le test d'intégration est sauté explicitement, pas déclaré réussi.
Le lancement Windows, la compilation complète et les moteurs existants
restent à qualifier sur clone complet. Aucun fichier moteur, Data Studio,
World Map, lanceur historique ou gitignore modifié. Pas de mise en production.
