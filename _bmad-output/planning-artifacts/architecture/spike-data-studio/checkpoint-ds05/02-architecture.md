# BB Data Studio — 02 | Architecture et registre des décisions

## Architecture logique
Interface web interne → backend de validation et services métier → PostgreSQL (données métier) et fichiers JSON persistants (traductions). Les Labs consomment ces données via des interfaces contrôlées. Le navigateur n'exécute pas de SQL arbitraire. Architecture applicative modulaire, sans obligation de services séparés. Les configurations de formulaires sont des fichiers du projet, pas des tables d'administration supplémentaires.

Les formulaires et imports utilisent les mêmes validations. PostgreSQL protège l'intégrité relationnelle et les transactions ; le backend contrôle les règles complémentaires. Les simulations utilisent un état de test séparé, jamais les référentiels comme état mutable de jeu. Les accès internes doivent être limités aux opérations autorisées ; la gestion avancée des rôles est reportée, pas la protection élémentaire de l'accès.

## Registre consolidé — 44 décisions validées
Les formulations ci-dessous sont synthétiques et préservent les identifiants validés. Les détails d'implémentation restent ouverts.

| ID | Décision |
|---|---|
| DS-D01 | Application web interne spécifique à BB. |
| DS-D02 | PostgreSQL centralise les données métier. |
| DS-D03 | Composant générique pour les référentiels simples. |
| DS-D04 | Éditeurs spécialisés pour les mécaniques complexes. |
| DS-D05 | Imports et exports CSV intégrés. |
| DS-D06 | Traductions dans des fichiers JSON éditables. |
| DS-D07 | Contrôle des relations et dépendances. |
| DS-D08 | Développement limité aux besoins démontrés du spike. |
| DS01-D01 | Interface principalement destinée au PC. |
| DS01-D02 | Gestionnaire générique commun aux référentiels simples. |
| DS01-D03 | Fichiers de configuration des champs. |
| DS01-D04 | Types de champs réutilisables et extensibles progressivement. |
| DS01-D05 | Duplication, activation et suppression contrôlée. |
| DS01-D06 | Contrôles métier par backend et PostgreSQL. |
| DS02-D01 | Relations 1:1, 1:N et N:M. |
| DS02-D02 | Sélection des relations par libellé. |
| DS02-D03 | Consultation des dépendances depuis les fiches. |
| DS02-D04 | Import/export CSV pour les référentiels concernés. |
| DS02-D05 | Codes métier dans les CSV. |
| DS02-D06 | Prévisualisation et validation avant import. |
| DS02-D07 | Ajout ou mise à jour sans suppression implicite. |
| DS02-D08 | Contrôles communs aux formulaires et imports. |
| DS03-D01 | Quatre éditeurs : effets, résolutions, événements, objectifs. |
| DS03-D02 | Réutilisation des référentiels PostgreSQL. |
| DS03-D03 | Paramètres présentés en champs compréhensibles. |
| DS03-D04 | Plusieurs effets possibles par résultat. |
| DS03-D05 | Fonction de simulation dans chaque éditeur. |
| DS03-D06 | Forçage des événements et résultats dans le Lab. |
| DS03-D07 | Tests sans altération des référentiels. |
| DS03-D08 | Uniquement les comportements nécessaires aux expérimentations. |
| DS04-D01 | Traductions JSON indépendantes de PostgreSQL. |
| DS04-D02 | Fichiers par langue et domaine. |
| DS04-D03 | Clés linguistiques stables. |
| DS04-D04 | Éditeur générique de traductions, intégré aussi aux fiches. |
| DS04-D05 | Import/export CSV des traductions. |
| DS04-D06 | Textes dynamiques, variables et pluriels. |
| DS04-D07 | Détection des manques et langue de repli. |
| DS04-D08 | Deux langues de test ; cible 10 à 12. |
| DS05-D01 | Quatre scénarios de qualification initiaux. |
| DS05-D02 | Environnement de test commun. |
| DS05-D03 | Jets aléatoires et forcés. |
| DS05-D04 | 24 contrôles pour le futur prototype. |
| DS05-D05 | Règles de démonstration non définitives. |
| DS05-D06 | Élargissement du modèle seulement sur besoin démontré. |

## Arbitrages techniques à instruire
Frameworks et conventions existantes BB, emplacement des fichiers et persistance, environnement PostgreSQL, mécanisme d'accès interne, choix du formateur de messages. Aucun choix de technologie supplémentaire n'est imposé. L'arborescence réelle n'a pas été auditée pour cette consolidation.

## Références à consulter
- https://www.postgresql.org/docs/current/ddl-constraints.html
- https://www.postgresql.org/docs/current/tutorial-transactions.html
- https://unicode-org.github.io/icu/userguide/format_parse/messages/
