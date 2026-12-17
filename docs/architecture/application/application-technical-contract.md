# BB — Contrat technique APP02

Version 1.0 — Amelia — 17 décembre 2026.
Références : [APP01](application-shell-contract.md), [APP05](application-shell-ux-contract.md).
Base de travail : main, 057479f564f20892594bb55aeb363313eaf6b272.

## 1. Serveur officiel
Node.js >=22, ES modules, aucun framework ni dépendance nouvelle. Le serveur
`server/application.mjs` est une fabrique HTTP testable ; `server/routes.mjs`
est le catalogue des routes publiques et privées APP01. Le lanceur
`scripts/bb-app-server.mjs` écoute exclusivement sur 127.0.0.1, port
`BB_APP_PORT` (3000 par défaut, 0 pour un port éphémère). APP02 ne qualifie
pas un déploiement réseau ou TLS. Le port 3007 du Lab et le port 3008 de
World ne sont pas modifiés. `Start-BB.bat`, `pnpm start` et
`node scripts/bb-app-server.mjs` démarrent le serveur officiel. Il ne
consomme aucun dist ni moteur à ce stade ; les commandes build, check,
build:world et les lanceurs historiques restent inchangés.

## 2. Routage et sécurité
- Les sept pages publiques APP01 sont accessibles en GET/HEAD. Le contenu
  est technique et indique explicitement les fonctions indisponibles ;
  APP04/APP06 fourniront les pages définitives.
- Les treize routes privées APP01 redirigent vers /login (302) sans
  session. APP02 refuse toute session, sans cookie magique ni bypass.
  APP03 fournira la résolution de session côté serveur ; /game
  orientera ensuite selon l'état réel du club vers onboarding ou office.
- /api/health (GET/HEAD) renvoie 200 et {status:"ok",stage:"APP02"} ;
  c'est exclusivement une sonde HTTP, pas une preuve de disponibilité DB.
  Toutes les autres routes /api sont fermées (401) quelle que soit la
  méthode. APP03 doit fournir 403 pour une session valide sans autorisation
  ainsi que CSRF, contrôles de propriété, validation serveur et révocation.
- Autres méthodes sur les routes non API protégées : 405 avec Allow.
  Route inconnue : 404. Erreur interne : 500 générique.
- Liste d'autorisation exacte : / et /static/app02.css lisent respectivement
  app/public/index.html et app/public/app02.css. Pas de service de la racine
  ni de mapping arbitraire URL/fichier ; le chemin réel doit correspondre
  au fichier autorisé. Les chemins ambigus (segments . et .., double
  slash, encodages %, antislash) sont rejetés avant normalisation.
- Aucun accès HTTP au Lab, Data Studio, admin, dist, src, data, assets,
  aux ressources privées ou aux fichiers de configuration. Cache-Control
  no-store, CSP restrictive, nosniff, no-referrer. Ne pas élargir cette
  liste sans validation et tests. APP07 ajoutera les seules ressources
  World nécessaires avec intégrité manifeste/tuiles, restrictions P2/T2
  et contrôles d'accès préservés.

## 3. Contrat de modules (à implémenter dans APP06)
Un module est un ES module chargé à la demande à partir d'un registre de
routes explicite (pas de chemin importé depuis l'utilisateur). Le registre
associe une route APP01 à une fonction de chargement ; les sous-menus
Club et Plus ne créent pas de routes privées concurrentes. Interface
proposée et normative pour la future intégration, non encore exécutée :

```ts
type ModuleContext = Readonly<{
  root: HTMLElement;
  signal: AbortSignal;
  navigate: (route: string) => void;
  // Client API partagé, défini à APP03 : aucun accès direct à PostgreSQL.
  request: (path: string, init?: RequestInit) => Promise<Response>;
}>;
type GameModule = {
  mount(context: ModuleContext): void | Promise<void>;
  unmount(): void | Promise<void>;
};
```

Le Shell est propriétaire de l'unique conteneur métier et des barres issues
d'APP05. Chaque montage reçoit un nouveau signal et un conteneur dédié ;
lors d'une navigation, le Shell annule les tâches en cours, attend le
démontage précédent, libère le conteneur, puis monte le nouveau module.
Un montage annulé ou en échec ne doit jamais pouvoir écraser le module actif ;
le module doit supporter un démontage après montage partiel et libérer tous
écouteurs, timers, observateurs et ressources, même en cas d'erreur.
Les styles sont limités au conteneur métier. Les liens directs, historique
et rechargements utilisent le routeur et le contrôle de session serveur.
Le contexte global est fourni par des services APP03 autorisés, pas par
un état client faisant autorité. Les états chargement, erreur, données
absentes, module indisponible et session expirée sont gérés par le Shell.
Aucun module ne duplique navigation ou authentification. Les fonctions
non disponibles ne simulent ni comptes, ni progression, ni effectifs.

## 4. Compatibilité et qualification
Les moteurs, ressources, référentiels, génération de joueurs/portraits,
World V3/Legacy, Data Studio, gitignore et lanceurs spécialisés restent
inchangés. APP02 n'intègre pas World ni ses scénarios pilotes.
Les tests tests/application-foundation.test.mjs couvrent l'accès public,
les routes privées, les méthodes, health, les refus de fichiers et
traversées, ainsi que les liens symboliques (sauf Windows).
Exécution locale ciblée sous Node 24.24.0 : cinq tests sur cinq réussis (node --test).
Le lanceur Node démarre sur port éphémère, health répond 200 ; port invalide refusé.
La commande pnpm test:app n'a pas abouti dans cet environnement partiel :
pnpm 11 a tenté une installation et refusé le script de build sharp ;
les tests Node directs, sans dépendance, ont réussi.
Le dépôt complet, la distribution locale V3 et Windows ne sont pas
disponibles dans l'environnement d'exécution : compilation générale,
lanceurs Windows et tests de non-régression des moteurs restent à
qualifier sur un clone complet. Ne pas déclarer ces contrôles acquis.
APP03 est la prochaine étape ; APP06 reste subordonné aux prérequis APP01.
