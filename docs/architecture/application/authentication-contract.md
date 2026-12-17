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

## PostgreSQL existant
Réutiliser exclusivement bb et bb_test, propriétaire bb_owner. Le schéma bb_game
est ajouté dans chacune des bases. Aucun nouveau CREATE DATABASE ni modification
des schémas Data Studio. Les rôles runtime bb_game_app et bb_game_test_app sont
distincts des rôles Data Studio, avec des secrets dérivés localement par HMAC
des identifiants existants, sans nouveau fichier de secrets.
Exécuter depuis la racine : `node scripts/data-studio/init-db.mjs`.
Le bootstrap existant vérifie le cluster et prépare les bases existantes,
puis appelle la migration APP03 transactionnelle, avec historique dans
bb_game.migrations. Une collision de schéma ou de rôle bloque la migration.
Le serveur utilise les identifiants locaux existants pour dériver sa connexion
runtime ; Start-BB.bat reste inchangé. BB_AUTH_DATABASE_URL reste une surcharge
optionnelle. Le serveur reste local, le mode production est refusé.
Le test réel utilise BB_AUTH_TEST_DATABASE_URL avec bb_game_test_app sur bb_test.
La qualification PostgreSQL réelle de cette correction reste à effectuer.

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
