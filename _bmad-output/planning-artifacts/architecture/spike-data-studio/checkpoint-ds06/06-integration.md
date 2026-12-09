# BB Data Studio — DS06 | Intégration architecturale consolidée

9 décembre 2026 — Winston, architecte BMAD v6.12.4 — Projet BB, spike.
Statut : DS06-D01 à DS06-D08 et arborescence validées par le porteur. Publication documentaire uniquement ; aucune réalisation autorisée.

## 1. Référentiel et portée
Les cinq documents de [DS05](../checkpoint-ds05/) conservent leur état historique validé. Le présent checkpoint actualise leurs mentions d'intégration non étudiée, d'arborescence indéfinie et de livraison locale. Il prévaut sur ces mentions, sans changer les 44 décisions DS précédentes. Total : 52 décisions DS validées. Les 122 principes I18N/EV01–EV04 restent une vision compatible de long terme, non un backlog de réalisation. EV05-V1 (40 tables et 40 propositions non validées), traduction en BDD, SQLite et administration principale par Excel/DBeaver sont écartés. Versionnement métier et linguistique, publication avancée et historisation exhaustive restent reportés.

## 2. Décisions validées
| ID | Décision |
|---|---|
| DS06-D01 | BB Data Studio appartient au dépôt GitHub BB existant. |
| DS06-D02 | Réutilisation du socle Node.js, TypeScript, pnpm et ES Modules. |
| DS06-D03 | Interface d'administration dans admin/data-studio/. |
| DS06-D04 | Logique applicative dans src/data-studio/. |
| DS06-D05 | Serveur et démarrage indépendants des Labs existants. |
| DS06-D06 | PostgreSQL commun aux données du spike et fichiers linguistiques dans locales/. |
| DS06-D07 | Préservation des Labs autonomes grâce aux échanges de données contrôlés. |
| DS06-D08 | Branche dédiée spike/data-studio et rangement des livrables conformément aux conventions BMAD existantes. |

## 3. Constat et architecture
Base de publication : main au commit 41e1f6de040690d10bfe49106901b052c2b242a9. L'audit ciblé précédent a constaté Node >=22, TypeScript 5.8.3, pnpm 10.11.0, ES Modules et tests Node ; interfaces de Labs HTML/CSS/JS natifs. PostgreSQL n'était pas déclaré dans le package.json observé. Ces constats ne constituent pas une certification du build ni une revue exhaustive des dépendances.

Data Studio est une application web interne, PC prioritaire, distincte de l'interface joueur. Frontend natif HTML/CSS/JS recommandé initialement, backend Node/TypeScript, PostgreSQL pour les données métier, JSON UTF-8 pour la localisation. Un gestionnaire générique, quatre éditeurs spécialisés, import/export CSV, localisation et Mechanics Lab isolé. Pas de framework supplémentaire ni ORM imposé. Le navigateur n'exécute aucun SQL libre ; les opérations passent par les services autorisés et les contraintes de BDD. Accès local initial recommandé, secrets hors dépôt et hors frontend. Serveur dédié ; ne pas exposer les répertoires sources ni les écritures administratives via le serveur portable.

GitHub reste source de vérité des fichiers, code, architecture et livrables BMAD ; PostgreSQL est source de vérité des données métier administrées pendant l'exécution du spike. Les fichiers JSON persistants font foi pour les traductions ; modalités de synchronisation avec GitHub à préciser. Les exports destinés aux Labs sont des instantanés dérivés, non des sources concurrentes. Pas de transaction SQL supposée couvrir les fichiers JSON.

## 4. Arborescence validée
Les chemins ci-dessous sont réservés pour la réalisation future ; ils ne sont pas créés par la publication documentaire. Les noms de fichiers techniques sont indicatifs.
```text
BB/
  admin/data-studio/
    index.html
    app.mjs
    style.css
    components/
    editors/
    config/
  src/data-studio/
    database.ts
    repositories/
    services/
    validation/
  data/
    schema/schema.sql
    seed/
    fixtures/
  locales/
    fr/
    en/
  scripts/data-studio/
    server.mjs
    init-db.mjs
  tests/data-studio/
  docs/data-studio/
  _bmad-output/
    planning-artifacts/architecture/spike-data-studio/
      checkpoint-ds05/
        01-cadrage.md
        02-architecture.md
        03-data-model.md
        04-admin-interface.md
        05-qualification.md
      checkpoint-ds06/
        06-integration.md
    test-artifacts/data-studio/
```
Distinguer code, référentiels d'initialisation, fixtures de test, données runtime et preuves. Ne créer que les fichiers nécessaires. Préserver les répertoires existants. Le test runner et la compilation devront être vérifiés : le glob actuel des tests à la racine ne couvre pas automatiquement les tests imbriqués ; le build portable ne doit pas incorporer le backend, ses secrets ou les dépendances PostgreSQL dans les ressources navigateur.

## 5. PostgreSQL et démarrage : candidats non figés
Une instance, base bb_spike, schéma public, pilote pg, SQL d'initialisation simple, sans ORM initial : recommandations, non choix techniques certifiés. Installation native ou Docker à décider. Connexion via backend, DBeaver facultatif pour la technique, CSV via interface. Commande pnpm admin et lanceur Test-BB-Data-Studio.bat envisagés, non existants au titre de DS06. Aucun service supplémentaire requis pour lancer les Labs existants. Les douze tables DS05 sont candidates et incomplètes ; les occurrences, inventaires, faits de match et notifications nécessitent un état de test minimal. Pas de DDL ni de migration dans ce checkpoint.

## 6. Compatibilité World Lab
WL04 maintient le World Lab comme visualiseur/simulateur joueur autonome, non éditeur. Data Studio ne modifie ni W05, ni WL02, ni WL03, ni les assets UX. Ne pas transférer WL02 dans PostgreSQL à ce stade. Une reprise future des destinations, après autorisation et qualification des quatre scénarios DS05, devra préserver identifiants, coordonnées, régions, rattachements et contrats World Lab ; aucun changement du gabarit maître. Les Labs pourront consommer des exports contrôlés et rester utilisables sans PostgreSQL ou Data Studio. Les sponsors, marchands et événements de destination restent des possibilités non validées du World Lab. Match Lab, Portrait Lab et World Lab doivent conserver leur fonctionnement et leurs builds autonomes.

## 7. Qualification et transmission
Les 24 contrôles DS05 sont à exécuter sur un prototype réel ; 0/24 exécutés. Couverture conceptuelle : 4/4. En complément, vérifier avant toute conclusion technique : compilation et découverte des tests Data Studio, démarrage indépendant, non-régression des Labs et de leurs builds portables, intégrité des exports et absence de modification des ressources géographiques, persistance des traductions, contrôles d'accès et absence de secrets publiés. Aucun résultat de test n'est revendiqué. La prochaine étape proposée est une transmission UX ciblée à Sally, puis cadrage de réalisation pour Amelia après autorisations distinctes. Pas de développement, activation d'autre agent, modification de main ou Jira dans DS06.

## 8. Sources et réserves
- https://github.com/JeanLamora75/BB/blob/main/package.json
- https://github.com/JeanLamora75/BB/blob/main/README.md
- https://github.com/JeanLamora75/BB/blob/main/docs/repository-layout.md
- https://github.com/JeanLamora75/BB/blob/main/AGENTS.md
- https://github.com/JeanLamora75/BB/blob/spike/world-lab-w05/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl04/WL04-ARCHITECTURE.md
- Les cinq livrables DS05 et les validations du porteur dans la conversation.

Audit précédent ciblé, non exhaustif ; lecture du répertoire des livrables d'implémentation de la branche World Lab en échec. Intégration effective de PostgreSQL, persistance des fichiers, formateur de messages, hébergement, build et dépendances restent à qualifier. Les contrôles complémentaires de la section 7 précisent les risques d'intégration ; ils ne constituent pas de nouvelles décisions numérotées.
