# BB — Contrat d’architecture applicative (APP01)

Date : 2026-12-17. Responsable : Winston. BMAD 6.12.4. Statut : contrat autorisé pour publication sur main ; implémentation et qualification non réalisées.

## 1. Objectif et invariants

Un point d’entrée officiel pour le site public, l’authentification et le jeu. Après connexion, le bureau du manager est l’accueil permanent ; un compte dont le club n’est pas initialisé passe par l’onboarding. Les modalités de création du club restent à valider avec le PM. L’identité graphique et les dispositions PC/mobile paysage relèvent de Sally. Le Game Shell est une enveloppe fonctionnelle commune, pas un décor imposé.

Conserver Node.js >=22, ES modules, TypeScript, pnpm et PostgreSQL existants. Privilégier un monolithe modulaire ; aucun framework frontend supplémentaire imposé à ce stade. Ne pas réécrire les moteurs existants.

## 2. Routage public et privé

| Route | Responsabilité |
|---|---|
| / | Présentation du jeu, inscription et connexion |
| /register | Inscription |
| /login | Connexion |
| /forgot-password, /reset-password | Récupération du compte |
| /legal, /privacy | Informations légales |
| /game | Redirection selon session et initialisation |
| /game/onboarding | Initialisation du club |
| /game/office | Bureau permanent |
| /game/inbox | Courrier |
| /game/team | Équipe |
| /game/staff | Personnel |
| /game/finances | Finances |
| /game/facilities | Infrastructures |
| /game/world | World Map |
| /game/recruitment | Recrutement |
| /game/competitions | Compétitions |
| /game/match | Match |
| /game/settings | Paramètres |

Routes réservées : aucune obligation de développer tous les écrans immédiatement. Un visiteur non authentifié accédant au jeu est redirigé vers /login ; une API protégée répond 401 sans session, 403 sans autorisation. Après connexion, /game oriente vers onboarding ou office. Déconnexion : invalidation serveur et retour au site public. Les URL publiques sont indépendantes des chemins physiques. Navigation arrière, rechargement et liens directs doivent fonctionner ; les modules indisponibles ne simulent pas de progression.

## 3. Arborescence cible

```
app/
  public/         # présentation
  auth/           # formulaires
  shell/          # navigation, contexte global, cycle de vie
  onboarding/
  office/
  inbox/
  team/
  staff/
  finances/
  facilities/
  world/          # interface officielle existante
  recruitment/
  competitions/
  match/
  settings/
  shared/         # composants UI et design tokens
server/
  auth/           # comptes, sessions, contrôles d’accès
  api/            # routes et validation des entrées
  persistence/    # accès aux données et migrations
src/              # moteurs métier existants, dont world/ et data-studio/
assets/           # ressources
data/             # référentiels
scripts/          # compilation, lancement et outils
lab/              # bancs techniques isolés
tests/
docs/
dist/             # généré, non versionné
```

Arborescence progressive : ne créer que les dossiers utiles à l’étape en cours. Préserver les chemins existants et le gitignore. Vérifier les collisions avant création ; l’inventaire du dépôt n’est pas exhaustif.

## 4. Responsabilités et intégration des modules

Le serveur officiel distribue les pages et ressources autorisées, route les API sous /api et contrôle les accès. Les serveurs Lab (3007) et World (3008) restent utilisables pour la qualification ; ils ne sont pas exposés publiquement. Ne pas servir arbitrairement la racine du dépôt, les secrets, le Data Studio, les données privées ou les laboratoires. Le port officiel est configurable ; choix précis reporté à APP02.

Le Shell gère la navigation, la session, les informations globales du club, les notifications, les états chargement/erreur et l’adaptation des écrans. Les modules possèdent leur contenu et leur logique de présentation ; ils ne dupliquent pas l’authentification ni la navigation globale. Prévoir montage/démontage, libération des écouteurs et ressources, isolation CSS et chargement à la demande. Les interfaces techniques exactes seront fixées à APP02/APP05 avant implémentation. Les composants partagés ne dépendent pas des modules métier. Les moteurs src restent indépendants de l’UI ; les mutations de jeu passent par des services serveur autorisés, pas par un état client faisant autorité.

## 5. Authentification et persistance

Réutiliser l’infrastructure PostgreSQL après vérification des schémas et rôles existants. Séparer comptes, sessions, managers, clubs, effectifs, progression et référentiels ; migrations versionnées et environnement de test distinct. Identifiants stables, contraintes d’intégrité et transactions pour les mutations critiques. Ne pas réutiliser les privilèges administrateur Data Studio pour le jeu.

Exiger hachage de mots de passe avec une bibliothèque éprouvée (Argon2id ou équivalent adapté), sessions révocables côté serveur, cookies HttpOnly/Secure en production/SameSite, rotation à la connexion, expiration, protection CSRF des mutations, limitation des tentatives, validation serveur, requêtes paramétrées, contrôle de propriété des ressources et TLS en production. Réinitialisation par jeton à durée limitée et usage unique ; ne pas journaliser secrets ni mots de passe. Configuration et secrets hors Git. Les détails du fournisseur email, de l’hébergement et de la politique de session restent à décider à APP03. Aucun compte fictif présenté comme réel.

## 6. World Map

Réutiliser app/world/ et src/world/index.ts sans dupliquer moteur ni ressources. Respecter docs/architecture/world/int-wm01-wm02-integration-contract.md : V3 et routes par défaut, secours Legacy, contrôles d’intégrité manifeste/tuiles, restrictions P2/T2, données locales et lanceurs. Adapter le cycle de vie et les styles à l’enveloppe ; conserver les contrôles cartographiques nécessaires. Les scénarios pilotes restent isolés du jeu réel ; si l’état du club manque, neutraliser les actions non disponibles. Le serveur officiel doit reprendre les garanties de contrôle des chemins et des ressources World, sans élargissement arbitraire des accès.

## 7. Séquencement proposé (hors Jira)

- APP01 Winston : contrat.
- APP02 Amelia : serveur officiel, routage, contrat technique des modules.
- APP03 Amelia : comptes, sessions et persistance ; après APP02.
- APP04 Sally : conception du site public ; après APP01.
- APP05 Sally : conception du Shell et bureau ; après APP01, coordination APP02.
- APP06 Amelia : implémentation site public et Shell ; après APP02–05.
- APP07 Amelia : intégration World ; après APP06.
- APP08 Murat : qualification indépendante ; après APP07.

Ces identifiants sont provisoires et ne constituent pas des tickets Jira. Aucun autre agent ou workflow n’est activé par ce contrat. Les décisions fonctionnelles importantes restent soumises à validation. Exclure de ce socle économie, gacha, boutique, compétitions multijoueurs et réécriture des moteurs.

## 8. Critères d’acceptation du socle

- AC01 : point d’entrée public unique, présentation, inscription et connexion accessibles.
- AC02 : routes privées et API protégées ; contrôle d’accès intercomptes testé.
- AC03 : inscription, connexion, déconnexion, expiration et récupération de compte vérifiées ; aucun secret exposé.
- AC04 : orientation onboarding/office selon état réel ; bureau accessible depuis chaque module.
- AC05 : navigation directe, retour, rechargement et états d’erreur cohérents ; modules indisponibles explicites.
- AC06 : Shell commun utilisable sur PC et mobile paysage, validation UX réelle.
- AC07 : World intégrée sans duplication ni régression, V3/routes par défaut, intégrité et restrictions conservées.
- AC08 : Lab et Data Studio non exposés publiquement ; chemins interdits refusés.
- AC09 : persistance et migrations testées sur environnement distinct ; gitignore et données locales préservés.
- AC10 : compilation, tests ciblés et lancement existant sans régression ; preuves réelles consignées, réserves explicites.

## 9. État de l’audit

Lectures ciblées sur main : package.json, README.md, AGENTS.md, tsconfig.json, scripts/bb-lab-server.mjs, scripts/world/runtime/serve-pc.mjs, app/world/index.html, src/world/index.ts, scripts/data-studio/init-db.mjs et contrat World. Les deux serveurs spécialisés acceptent GET/HEAD et écoutent localement. Aucun framework frontend déclaré dans package.json. PostgreSQL dispose d’une initialisation applicative et test. Aucun système d’authentification joueur identifié ; les recherches ciblées n’ont retourné aucun résultat, ce qui ne prouve pas son absence. Inventaire non exhaustif ; aucun test exécuté. APP01 ne valide pas l’implémentation ni la sécurité effective. Toute évolution du contrat doit être explicite et versionnée.
