# Référentiels métier communs

Les JSON UTF-8 de data/references/ sont les sources métier (schemaVersion 1).
Les libellés sont gérés dans locales/{en,fr}/ et non dans les fichiers métier.
Les identifiants historiques et les engineId ne doivent jamais être réattribués.

Après une modification intentionnelle des référentiels, exécuter `pnpm references:generate` puis `pnpm check`, `pnpm build`, `pnpm test` et `pnpm test:data-studio`.
Le module TypeScript généré est dérivé, non éditable manuellement ; le build vérifie sa cohérence.
Le cache hors ligne existant inclut les modules JavaScript compilés.
Le catalogue graphique conserve ses sources spécialisées, avec contrôle d'appartenance des races.
Les profils actuels sont expérimentaux, pas des restrictions définitives de recrutement.
Les références historiques inconnues restent lisibles et exportables ; une nouvelle sauvegarde ou un import invalide est refusé jusqu'à correction explicite.

## Postes et équipements du Portrait Lab

Le sélecteur d'équipements intersecte les postes métier et les associations graphiques natives. Il affiche les libellés communs français (anglais en repli) et expose aussi les libellés anglais. Les nouvelles requêtes utilisent les identifiants métier. Les anciennes requêtes et lignes aléatoires conservent leurs identifiants graphiques historiques pour rester compatibles. Les ressources et leurs empreintes restent inchangées.

Les cinq associations existantes sont lineman / trois-quarts, blocker / bloqueur, blitzer / blitzer, thrower / lanceur et catcher / receveur. Les quatre catalogues ne comportent aucune association pour black-orc ou wardancer : ces postes sont signalés indisponibles, jamais assimilés automatiquement à un autre poste. Aucun profil sportif blocker n'est créé.

## Blessures

`data/references/injuries.json` contient les 18 blessures historiques. Les traductions sont dans `locales/{en,fr}/injuries.json`. `durationHours` reste nul tant que les durées ne sont pas définies. `missNextMatch` et `availability` restent compatibles avec les consommateurs existants. Le Data Studio reconstruit son dictionnaire historique depuis les sources communes ; aucune génération TypeScript sportive supplémentaire n'est nécessaire.
