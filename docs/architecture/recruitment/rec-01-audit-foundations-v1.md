# REC-01 — Audit et fondations du recrutement

Version 1 — 23 décembre 2026 — Amelia (BMAD Dev)

Statut : décisions validées ; qualification d'exécution restante. Aucun code métier modifié.

## Références
- [Architecture](rec-arch-recruitment-v1.md)
- [UX](rec-ux-recruitment-v1.md)

## Décisions validées
| ID | Décision |
|---|---|
| REC-01-D01 | Aucune nouvelle table ni colonne PostgreSQL. |
| REC-01-D02 | Joueur libre si team_id et club_id sont tous deux NULL. |
| REC-01-D03 | Numéros de maillot reportés ; aucun numéro fictif. |
| REC-01-D04 | Réutiliser le générateur R2 sans modifier ses règles métier. |
| REC-01-D05 | Persister les brouillons de génération dans le JSON du marché. |
| REC-01-D06 | Un fichier JSON par race et environnement, hors Git ; paramètres configurables en JSON. |
| REC-01-D07 | Verrou consultatif PostgreSQL par race et écriture atomique JSON. |
| REC-01-D08 | Réutiliser command_receipts et player_generation_receipts. |
| REC-01-D09 | Réconcilier automatiquement marché et obligations de remplacement après interruption. |
| REC-01-D10 | Renouvellement en heures réelles, configurable dans Data Studio ; un seul rattrapage après arrêt ; remplacement indépendant du renouvellement périodique. |
| REC-01-D11 | bb pérenne ; bb_test temporaire, potentiellement supprimé après intégration du moteur de match. Configuration générique et séparation stricte tant que les deux existent. |

## Constats locaux
Les requêtes en lecture seule exécutées par le propriétaire sur bb_test confirment 46 colonnes dans public.players. team_id et club_id sont des UUID nullables ; salary est un entier nullable ; value est un entier obligatoire. race_id, position_id, ma, st, ag, av, skills, portrait_path et portrait_config existent. Aucune colonne shirt_number ni colonne contenant shirt ou jersey n'a été trouvée. La recherche locale dans server, src, app, data et scripts ne trouve shirt_number que dans app/team/team.mjs.

Les privilèges directs affichés sur public.players sont tous ceux du propriétaire bb_owner, et SELECT, INSERT, UPDATE pour bb_test. Aucun privilège direct affiché pour bb_game_test_app, bb_game_app ou bb_app dans bb_test. Les droits indirects et ceux de bb restent à qualifier. Les quatre rôles applicatifs ne sont ni superutilisateurs ni créateurs de bases ou rôles.

## Fondations techniques
- PostgreSQL reste la source de vérité de la disponibilité ; le JSON contient la sélection du marché et les états de reprise.
- Le serveur doit verrouiller club et joueur, vérifier disponibilité, race, trésorerie et capacité, débiter le recrutement, renseigner club_id, team_id et salary, et enregistrer le reçu dans une transaction unique. Aucun droit direct supplémentaire sur players pour le serveur Roughby ; utiliser des fonctions SQL sécurisées selon les mécanismes existants.
- Après commit, actualiser le JSON et déclencher le remplacement. Une interruption entre SQL et JSON doit être réconciliable sans double débit ni double génération. Les deux supports ne constituent pas une transaction atomique commune.
- Le brouillon R2 actuellement en mémoire et son verrou de processus ne suffisent pas à une reprise durable ou à une exclusion interprocessus. Réutiliser le générateur et les reçus, persister le brouillon avant validation, puis vérifier les reçus lors de la reprise.
- Réutiliser le modèle de planification des voyages ; ne pas modifier la génération, introduire de rareté ou refondre l'interface.

## Points de qualification ouverts
1. Définir et vérifier la récupération durable des obligations de remplacement, y compris entre commit SQL et écriture JSON, et leur accès interclubs sécurisé.
2. Vérifier la reprise R2 avant/après insertion et la stabilité des identifiants ; démontrer l'absence de doublons.
3. Qualifier chemin d'exécution, permissions, remplacement atomique et récupération des fichiers sous Windows ; vérifier les verrous entre processus et leur libération.
4. Vérifier les permissions effectives dans bb et bb_test, les fonctions sécurisées nécessaires, ainsi que les règles existantes de capacité, prix et salaire avant la transaction.
5. Tester concurrence, interruptions, renouvellement et séparation des environnements sur le PC du propriétaire.

## Suite
REC-02 marché partagé ; REC-03 transaction ; REC-04 remplacement ; REC-05 Data Studio ; REC-06 interface et recette finale. Ne pas considérer les points ouverts comme testés. Aucun test GitHub volontaire ; tests locaux PowerShell uniquement, résultats et validation du propriétaire avant progression de lot. Aucun changement Jira. REC-02 non commencé lors de la publication.
