# BB
Projet de jeu gacha inspiré de Blood Bowl, avec des équipes engagées dans plusieurs formats de compétition. Le cadrage fonctionnel est à réaliser.
- [Configuration BMAD](_bmad/README.md)
- [Cadrage initial](docs/cadrage.md)
- [Jira BB](https://lmn24.atlassian.net/jira/software/projects/BB/)

## Laboratoire de match — BB-CLEAN
Node.js 22 ou supérieur. Sur Windows, lancer `Test-BB-Lab-Portable.bat` depuis un clone complet de cette branche. Aucun gestionnaire de paquets nécessaire pour utiliser le build fourni. Voir le [guide de recette](_bmad-output/discovery-artifacts/BB-SPIKE-001/guide-recette-laboratoire.md). Pour développer : TypeScript 5.8.3 verrouillé, `pnpm install --frozen-lockfile`, `pnpm build`, `node scripts/bb-lab-check-build.mjs --generate`, `pnpm test`. Les règles du moteur restent en qualification.

## Production graphique — BB-GFX V2
BB-GFX V2 est le moteur de production graphique de référence du spike sur `main`. V1 reste conservée pour les contrôles de non-régression. Voir [la référence opérationnelle V2](docs/BB-GFX-V2-REFERENCE.md) pour les commandes, les limites, la qualification et la reprise.

## Application officielle — APP02 / APP03

Node.js 22 ou supérieur. Sur Windows, lancer `Start-BB.bat` ; en ligne de commande, `pnpm start` (ou `node scripts/bb-app-server.mjs`). Adresse locale par défaut : `http://127.0.0.1:3000` ; port configurable avec `BB_APP_PORT`. `pnpm test:app` vérifie le socle sans base de données. Sans configuration APP03, aucun accès privé n'est ouvert. Le Lab, World et Data Studio gardent leurs lanceurs respectifs. Voir [le contrat technique APP02](docs/architecture/application/application-technical-contract.md).

### Comptes APP03

Préparer les bases PostgreSQL de jeu dédiées et exécuter la migration versionnée selon le [contrat APP03](docs/architecture/application/authentication-contract.md). Les variables privées BB_AUTH_MIGRATION_URL et BB_AUTH_DATABASE_URL ne doivent pas être versionnées. Les comptes sont accessibles après migration et configuration du serveur ; le service de récupération e-mail reste désactivé sans transport configuré. Tests : `node --test tests/application-authentication.test.mjs tests/application-authentication-postgres.test.mjs`.
