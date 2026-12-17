# Roughby — APP06.1 à APP06.4
Amelia — branche dédiée, sans fusion. Références APP01 à APP05 et maquettes validées.
- Identité Roughby/RB, palette commune, accueil public et formulaires APP03 conservant les routes et mécanismes de sécurité.
- Shell unique protégé côté serveur ; registre de modules explicite, navigation inférieure à cinq entrées, sous-menus Club et Plus, cycle de vie annulable et états explicites.
- Bureau alimenté uniquement par /api/session et /api/clubs/:uuid ; absence de données métier signalée. Le nouveau compte reste en onboarding tant que la création métier du club n'est pas implémentée.
- Ressource originale réutilisée : assets/world/textures/parchemin-eprouve.svg, exposée uniquement par alias exact ; pas de copie des maquettes ni création graphique non homologuée.
- Identifiants techniques, PostgreSQL, lanceurs historiques, moteurs World et génération joueurs/portraits inchangés. Intégration de World dans le Shell prévue en APP07.
- Réserves : illustration panoramique et illustration immersive du bureau non livrées (aucun asset de production adapté confirmé), qualification visuelle PC/mobile paysage et navigation clavier réelle à effectuer sur clone complet. Pas de fonctionnalité fictive. Les icônes de navigation sont des symboles textuels provisoires ; labels explicites.
- Tests ciblés : node --test tests/application-foundation.test.mjs tests/application-authentication.test.mjs tests/application-authentication-postgres.test.mjs. Contrôle PostgreSQL réel conditionnel ; tests navigateur local non exécutables (binaire Chromium absent). Ne pas assimiler cette branche à une validation UX finale.
