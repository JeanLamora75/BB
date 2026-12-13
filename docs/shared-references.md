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
