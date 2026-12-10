# DS07 — Manifeste exhaustif de l'intégration sélective
10 décembre 2026 — Winston. Sélection validée par le porteur. Références figées : base 41e1f6de040690d10bfe49106901b052c2b242a9, source e9287fabf944c4547202d25ea928fe49c4aee581. Comparaison : https://github.com/JeanLamora75/BB/compare/41e1f6de040690d10bfe49106901b052c2b242a9...e9287fabf944c4547202d25ea928fe49c4aee581

A : 71 fichiers opérationnels ; B : 47 fichiers de pérennité ; C : 29 fichiers réservés au spike. A+B = 118 (115 ajouts et 3 modifications). Les seuls fichiers préexistants modifiés sont .gitignore, package.json et pnpm-lock.yaml. Aucun fichier historique supprimé. Ce manifeste est une liste d'autorisation positive, pas une règle d'inclusion de futurs fichiers. Les quatre documents checkpoint-ds07 ne sont pas inclus.

| Catégorie | Statut source | Chemin exact |
|---|---|---|
| B | added | `_bmad-output/planning-artifacts/architecture/spike-data-studio/checkpoint-ds05/01-cadrage.md` |
| B | added | `_bmad-output/planning-artifacts/architecture/spike-data-studio/checkpoint-ds05/02-architecture.md` |
| B | added | `_bmad-output/planning-artifacts/architecture/spike-data-studio/checkpoint-ds05/03-data-model.md` |
| B | added | `_bmad-output/planning-artifacts/architecture/spike-data-studio/checkpoint-ds05/04-admin-interface.md` |
| B | added | `_bmad-output/planning-artifacts/architecture/spike-data-studio/checkpoint-ds05/05-qualification.md` |
| B | added | `_bmad-output/planning-artifacts/architecture/spike-data-studio/checkpoint-ds06/06-integration.md` |
| B | added | `_bmad-output/test-artifacts/data-studio/DS-DEV07.1-matrice-qualification.md` |
| A | modified | `.gitignore` |
| A | added | `admin/data-studio/app.mjs` |
| A | added | `admin/data-studio/components/business-labels.mjs` |
| A | added | `admin/data-studio/components/content-language.mjs` |
| A | added | `admin/data-studio/config/localization.json` |
| A | added | `admin/data-studio/config/references.json` |
| A | added | `admin/data-studio/editors/effects.mjs` |
| A | added | `admin/data-studio/editors/events.mjs` |
| A | added | `admin/data-studio/editors/items.mjs` |
| A | added | `admin/data-studio/editors/laboratory.mjs` |
| A | added | `admin/data-studio/editors/localization.mjs` |
| A | added | `admin/data-studio/editors/objectives.mjs` |
| A | added | `admin/data-studio/editors/resolutions.mjs` |
| A | added | `admin/data-studio/editors/simulation.mjs` |
| A | added | `admin/data-studio/index.html` |
| A | added | `admin/data-studio/style.css` |
| A | added | `data/fixtures/ds05.json` |
| A | added | `data/schema/qualification.sql` |
| A | added | `data/schema/schema.sql` |
| C | added | `docs/data-studio/DS-DEV02.3-closure.md` |
| C | added | `docs/data-studio/DS-DEV02.4-node-postgres.md` |
| C | added | `docs/data-studio/DS-DEV02.5-schema.md` |
| B | added | `docs/data-studio/DS-DEV02.6-transactions.md` |
| B | added | `docs/data-studio/DS-DEV02.7-launch.md` |
| C | added | `docs/data-studio/DS-DEV03.1-admin.md` |
| C | added | `docs/data-studio/DS-DEV03.2-relations.md` |
| C | added | `docs/data-studio/DS-DEV03.3-csv.md` |
| B | added | `docs/data-studio/DS-DEV03.4-qualification.md` |
| C | added | `docs/data-studio/DS-DEV04.1-effects.md` |
| C | added | `docs/data-studio/DS-DEV04.2-resolutions.md` |
| C | added | `docs/data-studio/DS-DEV04.3-outcome-effects.md` |
| C | added | `docs/data-studio/DS-DEV04.4-simulation.md` |
| B | added | `docs/data-studio/DS-DEV04.5-qualification.md` |
| C | added | `docs/data-studio/DS-DEV05.1-events.md` |
| C | added | `docs/data-studio/DS-DEV05.2-objectives.md` |
| C | added | `docs/data-studio/DS-DEV05.3-items.md` |
| C | added | `docs/data-studio/DS-DEV05.4-laboratory.md` |
| B | added | `docs/data-studio/DS-DEV05.5-qualification.md` |
| C | added | `docs/data-studio/DS-DEV06.1-localization.md` |
| C | added | `docs/data-studio/DS-DEV06.2-manager.md` |
| C | added | `docs/data-studio/DS-DEV06.3-csv.md` |
| C | added | `docs/data-studio/DS-DEV06.4-integration.md` |
| B | added | `docs/data-studio/DS-DEV06.5-qualification.md` |
| C | added | `docs/data-studio/DS-DEV07.2-creation-dates.md` |
| C | added | `docs/data-studio/DS-DEV07.2-ergonomie-metier.md` |
| C | added | `docs/data-studio/DS-DEV07.2-ergonomie.md` |
| B | added | `docs/data-studio/DS-DEV07.2-metric.md` |
| B | added | `docs/data-studio/DS-DEV07.2-residual.md` |
| B | added | `docs/data-studio/DS-DEV07.3-non-regression.md` |
| B | added | `docs/data-studio/DS-DEV07.4-consolidation-finale.md` |
| C | added | `docs/data-studio/DS-DEV07.4-transmission-winston.md` |
| C | added | `docs/data-studio/postgres-acquisition.md` |
| C | added | `docs/data-studio/postgres-cluster.md` |
| C | added | `docs/data-studio/postgres-launcher.md` |
| C | added | `docs/data-studio/postgres-lifecycle.md` |
| C | added | `docs/data-studio/postgres-portable.md` |
| B | added | `docs/data-studio/postgres-root-migration.md` |
| A | added | `locales/en/events.json` |
| A | added | `locales/en/items.json` |
| A | added | `locales/en/laboratory.json` |
| A | added | `locales/en/objectives.json` |
| A | added | `locales/en/sponsors.json` |
| A | added | `locales/en/test.json` |
| A | added | `locales/fr/events.json` |
| A | added | `locales/fr/items.json` |
| A | added | `locales/fr/laboratory.json` |
| A | added | `locales/fr/objectives.json` |
| A | added | `locales/fr/sponsors.json` |
| A | added | `locales/fr/test.json` |
| A | modified | `package.json` |
| A | modified | `pnpm-lock.yaml` |
| A | added | `scripts/data-studio/apply-schema.mjs` |
| A | added | `scripts/data-studio/archive-core.mjs` |
| A | added | `scripts/data-studio/bootstrap-core.mjs` |
| A | added | `scripts/data-studio/cluster-core.mjs` |
| A | added | `scripts/data-studio/database-migration.mjs` |
| A | added | `scripts/data-studio/doctor-core.mjs` |
| A | added | `scripts/data-studio/init-db.mjs` |
| A | added | `scripts/data-studio/launch.mjs` |
| A | added | `scripts/data-studio/launcher-core.mjs` |
| A | added | `scripts/data-studio/lifecycle-core.mjs` |
| A | added | `scripts/data-studio/migrate-creation-dates.mjs` |
| A | added | `scripts/data-studio/migrate-lab-receipts.mjs` |
| A | added | `scripts/data-studio/postgres-archive.mjs` |
| A | added | `scripts/data-studio/postgres-config.mjs` |
| A | added | `scripts/data-studio/postgres-contract.mjs` |
| A | added | `scripts/data-studio/postgres-distribution.json` |
| A | added | `scripts/data-studio/postgres-doctor.mjs` |
| A | added | `scripts/data-studio/postgres-runtime.mjs` |
| A | added | `scripts/data-studio/prepare-data-studio.mjs` |
| B | added | `scripts/data-studio/qualify-admin.mjs` |
| B | added | `scripts/data-studio/qualify-browser.mjs` |
| B | added | `scripts/data-studio/qualify-laboratory.mjs` |
| B | added | `scripts/data-studio/qualify-localization.mjs` |
| B | added | `scripts/data-studio/qualify-mechanics.mjs` |
| B | added | `scripts/data-studio/qualify-residual.mjs` |
| B | added | `scripts/data-studio/qualify-transactions.mjs` |
| C | added | `scripts/data-studio/repair-r05-metric.mjs` |
| A | added | `scripts/data-studio/schema-core.mjs` |
| A | added | `scripts/data-studio/server.mjs` |
| A | added | `scripts/data-studio/transaction-fixture.mjs` |
| C | added | `scripts/data-studio/verify-r05-existing.mjs` |
| A | added | `src/data-studio/database.mjs` |
| A | added | `src/data-studio/services/csv.mjs` |
| A | added | `src/data-studio/services/effects.mjs` |
| A | added | `src/data-studio/services/events.mjs` |
| A | added | `src/data-studio/services/items.mjs` |
| A | added | `src/data-studio/services/laboratory.mjs` |
| A | added | `src/data-studio/services/localization-integration.mjs` |
| A | added | `src/data-studio/services/localization.mjs` |
| A | added | `src/data-studio/services/objectives.mjs` |
| A | added | `src/data-studio/services/references.mjs` |
| A | added | `src/data-studio/services/resolutions.mjs` |
| A | added | `src/data-studio/services/simulation.mjs` |
| A | added | `src/data-studio/services/translation-csv.mjs` |
| A | added | `src/data-studio/services/translation-manager.mjs` |
| A | added | `src/data-studio/transaction.mjs` |
| A | added | `Test-BB-Data-Studio.bat` |
| B | added | `tests/data-studio/csv.test.mjs` |
| B | added | `tests/data-studio/database-migration.test.mjs` |
| B | added | `tests/data-studio/database.test.mjs` |
| B | added | `tests/data-studio/effects.test.mjs` |
| B | added | `tests/data-studio/events.test.mjs` |
| B | added | `tests/data-studio/items.test.mjs` |
| B | added | `tests/data-studio/launcher.test.mjs` |
| B | added | `tests/data-studio/localization-integration.test.mjs` |
| B | added | `tests/data-studio/localization.test.mjs` |
| B | added | `tests/data-studio/objectives.test.mjs` |
| B | added | `tests/data-studio/postgres-archive.test.mjs` |
| B | added | `tests/data-studio/postgres-config.test.mjs` |
| B | added | `tests/data-studio/postgres-contract.test.mjs` |
| B | added | `tests/data-studio/postgres-runtime.test.mjs` |
| B | added | `tests/data-studio/prepare-data-studio.test.mjs` |
| B | added | `tests/data-studio/references.test.mjs` |
| B | added | `tests/data-studio/resolutions.test.mjs` |
| B | added | `tests/data-studio/schema.test.mjs` |
| B | added | `tests/data-studio/simulation.test.mjs` |
| B | added | `tests/data-studio/transaction.test.mjs` |
| B | added | `tests/data-studio/translation-csv.test.mjs` |
| B | added | `tests/data-studio/translation-manager.test.mjs` |

## Justification des groupes
A : racine, interface, services, 22 scripts opérationnels, 2 schémas + fixture, 12 catalogues. B : 7 qualify-*.mjs, 22 tests dédiés, 11 documents de qualification/démarrage/consolidation et 7 livrables DS05/DS06/qualification BMAD. C : 27 documents intermédiaires et deux scripts spécifiques aux fiches R05 (repair-r05-metric, verify-r05-existing). Ces deux scripts ont été lus : identifiants locaux codés en dur, pas d'utilité générique ; références dans les documents conservés à interpréter comme historiques vers le SHA source, pas comme instructions exécutables depuis main. Les documents intermédiaires écartés restent consultables sur le spike ; certains n'ont pas été relus intégralement.

## Dépendances critiques vérifiées
- BAT -> launch -> launcher-core, postgres-doctor, postgres-archive -> archive-core, postgres-config -> cluster-core, postgres-runtime -> lifecycle-core, postgres-contract -> postgres-distribution.json.
- prepare-data-studio -> init-db -> bootstrap-core -> database-migration ; apply-schema -> schema-core et les deux SQL ; migrations created_at et reçus de consommation appelées conditionnellement au démarrage.
- server -> interface admin et services ; references -> config/references.json ; laboratory -> transaction-fixture -> data/fixtures/ds05.json.
- configuration localization.json déclare le domaine test ; tests de localisation et d'intégration utilisent test.brawl ; garder les deux test.json.
- Les 22 tests ont été examinés pour leurs imports/références : aucune dépendance directe aux deux scripts R05 écartés identifiée ; les 7 bancs sont réutilisables, uniquement sur bb_test selon leurs gardes et protocoles, pas de lancement automatique.
- Examen statique ciblé, pas fermeture exhaustive de toutes les références dynamiques : certification finale de la candidate indispensable.

## Vérification attendue
Comparer chacun des 118 chemins et son blob au SHA source, mode de fichier et contenu compris ; vérifier les 29 exclusions et l'absence de tout autre changement. Si main a évolué, ne pas écraser ses contributions : suspendre en cas de collision/écart et soumettre une sélection ajustée. Pas de suppression de fichiers historiques. Aucun pgsql/, .bb-data-studio-runtime/, pgdata, credentials.json, archive, binaire, sauvegarde, secret, journal ni fichier généré. La présence d'un nom de fichier dans ce manifeste ne dispense pas du contrôle des secrets. Préserver le spike et ses objets historiques.
