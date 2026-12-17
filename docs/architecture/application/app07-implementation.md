# Roughby — APP07 : World Map dans le Shell
Amelia — 17 décembre 2026. Base APP06 : f2e2ce7fcc46526d0046234bcc4684547b75b112. Aucune fusion sur main, aucun Jira.

## Raccordement
- Le registre du Shell monte /game/world à la demande. Le document cartographique existant app/world/index.html est chargé dans un iframe même origine, titré et isolé (DOM, CSS, écouteurs et ressources). Le Shell garde ses barres supérieure et inférieure ; le contenu World peut défiler aux petites hauteurs. Le document existant est servi sans duplication, avec seulement une feuille d'intégration et le titre Roughby ; l'entrée standalone reste inchangée.
- AbortSignal : démontage immédiat, événement pagehide pour libérer les ressources existantes, puis retrait de l'iframe ; démontage idempotent. Aucun accès aux données du compte dans l'adaptateur.
- L'Atlas conserve ses contrôles, V3 et routes cochées par défaut, secours Legacy et consultation géographique uniquement. Aucun voyage, déblocage, défi, match ou état de club fictif. La requête lab=1 est refusée côté serveur ; Lab et scénarios restent isolés.
- Les ressources World ne sont servies que pour une session valide dont le club est initialisé. Les dépendances UI, JS compilé, routes historiques, ornements et textures font l'objet d'une liste précise. Les tuiles V3 sont contrôlées par le manifeste épinglé, son validateur existant, la taille et SHA-256 ; les ressources Legacy par le manifeste validé, leur inventaire, la taille et SHA-256. Chemins canoniques et refus de liens symboliques, aucune exposition des candidats P2/T2, du Lab, de Data Studio ou de fichiers arbitraires. CSP du Shell : frame-src self ; seule la page Atlas autorise les styles en ligne nécessaires au renderer et les images blob, avec scripts/connect self et frame-ancestors self.
- Aucun changement des moteurs, de la génération joueurs/portraits, des assets, des données locales, des lanceurs spécialisés, du gitignore ni de PostgreSQL.

## Lancement
Sur le clone complet, disposer des ressources RUN Legacy et du paquet V3 local qualifié (installation existante), puis `pnpm run build:world` ; lancer `Start-BB.bat` ou `pnpm start` comme précédemment. Aucun dist versionné. Si le build World manque, le document intégré affiche un état HTTP 503 indiquant la commande à exécuter. Sans club initialisé, l'orientation onboarding reste obligatoire (hors APP07).

## Vérification réalisée
- Compilation ciblée des six sources TypeScript World avec les options strictes du tsconfig, puis script build-presentation : succès. Le build général n'a pas été exécuté, car clone partiel.
- Tests applicatifs APP02/03/06/07 (foundation, authentication, authentication-postgres, management, world) : 22 réussis, 0 échec, 1 ignoré (PostgreSQL réel non configuré).
- `node --test tests/world-roads-*.test.mjs` : 87 réussis, 0 échec, 0 ignoré.
- Smoke HTTP avec le vrai JS World compilé et le référentiel local relu depuis GitHub : 9 réponses 200 attendues ; manifeste V3 absent : 404 attendu. Contrôles de syntaxe réussis.
- Tests APP07 couvrant session, onboarding, révocation, méthodes, refus Lab, défaut V3/routes, liste des 60 réseaux historiques, CSP, alias et chemins, manifestes/ressources corrompus et démontage de l'iframe. Les tests de montage utilisent un double DOM.

## Réserves APP08
Le paquet V3 qualifié et les images RUN binaires ne sont pas présents dans cet environnement partiel. Livraison sans preuve positive de chargement des tuiles V3 ou images Legacy réelles ; leur chemin et contrôle d'intégrité sont intégrés, mais la recette avec les fichiers installés demeure nécessaire. Chromium local non exploitable (binaire absent) : vérifier visuellement sur PC/mobile paysage, le clavier, les zooms/déplacements, les transitions WebP/V3/Legacy et la navigation arrière/rechargement dans le Shell. Lanceurs Windows, tests PostgreSQL réels et build général à qualifier sur clone complet. Ne pas considérer APP07 comme une qualification indépendante APP08.
