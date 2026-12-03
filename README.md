# BB
Projet de jeu gacha inspiré de Blood Bowl, avec des équipes engagées dans plusieurs formats de compétition. Le cadrage fonctionnel est à réaliser.
- [Configuration BMAD](_bmad/README.md)
- [Cadrage initial](docs/cadrage.md)
- [Jira BB](https://lmn24.atlassian.net/jira/software/projects/BB/)

## Laboratoire de match — BB-CLEAN
Node.js 22 ou supérieur. Sur Windows, lancer `Test-BB-Lab-Portable.bat` depuis un clone complet de cette branche. Aucun gestionnaire de paquets nécessaire pour utiliser le build fourni. Voir le [guide de recette](_bmad-output/discovery-artifacts/BB-SPIKE-001/guide-recette-laboratoire.md). Pour développer : TypeScript 5.8.3 verrouillé, `pnpm install --frozen-lockfile`, `pnpm build`, `node scripts/bb-lab-check-build.mjs --generate`, `pnpm test`. Les règles du moteur restent en qualification.

## Production graphique — BB-GFX V2
BB-GFX V2 est le moteur de production graphique de référence du spike sur `main`. V1 reste conservée pour les contrôles de non-régression. Voir [la référence opérationnelle V2](docs/BB-GFX-V2-REFERENCE.md) pour les commandes, les limites, la qualification et la reprise.
