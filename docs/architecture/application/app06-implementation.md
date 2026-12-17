# Roughby — APP06
Amelia — branche dédiée, sans fusion sur main. Références APP01 à APP05 et maquettes validées.

## Livraison
- Identité Roughby/RB, palette commune, accueil public et formulaires APP03 conservant les routes et mécanismes de sécurité.
- Shell unique protégé côté serveur ; registre de modules explicite, navigation inférieure à cinq entrées sur PC et mobile paysage, sous-menus Club et Plus, cycle de vie annulable et états explicites.
- Bureau alimenté uniquement par /api/session et /api/clubs/:uuid ; absence de données métier signalée. Le nouveau compte reste en onboarding tant que la création métier du club n'est pas implémentée.
- Modules Équipe (composition, liste, fiche), Personnel, Finances et Infrastructures : navigation et structures opérationnelles ; aucune statistique, somme, fiche ou transaction inventée. Les données métier et actions ne sont pas reliées en l'absence de contrats/API correspondants.
- Ressources originales : assets/world/textures/parchemin-eprouve.svg et les cinq icônes de Sally dans assets/ui/icons/ (office, team, club, world, more). Alias publics exacts ; aucune exposition générale de fichiers.

## Illustrations différées
Les deux illustrations suivantes sont facultatives et pourront être livrées sans changement de code :
- assets/ui/public/hero-stadium.webp
- assets/ui/office/manager-office.webp

En leur absence : fonds CSS lisibles, réponse HTTP 404 pour l'alias facultatif ; pas de substitution par une image externe.

## Conservation des fonctions
Identifiants techniques, PostgreSQL, lanceurs historiques, moteurs World et génération joueurs/portraits inchangés. Intégration de World dans le Shell prévue en APP07. Aucune migration nécessaire pour APP06.

## Vérification
`node --test tests/application-foundation.test.mjs tests/application-authentication.test.mjs tests/application-authentication-postgres.test.mjs tests/application-management.test.mjs`

Résultat local : 19 réussites, 0 échec, 1 ignoré (PostgreSQL réel non configuré). Contrôles de syntaxe des modules et du serveur réussis. Les tests de modules utilisent un double DOM ; ils ne constituent pas une qualification visuelle. Binaire Chromium indisponible ; vérification visuelle PC/mobile paysage et clavier à effectuer sur clone complet avant validation UX définitive. Suite globale et moteurs historiques non exécutés dans cet environnement partiel.
