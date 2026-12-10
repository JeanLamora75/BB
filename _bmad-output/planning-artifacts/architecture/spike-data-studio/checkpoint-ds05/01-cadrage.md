# BB Data Studio — 01 | Cadrage du spike

**Statut :** consolidation conceptuelle après validation de DS05-D01 à D06. Aucun prototype technique certifié.

## Finalité
Permettre au concepteur de BB de créer, consulter et modifier les référentiels et de tester des mécaniques sans écrire de SQL ni manipuler directement PostgreSQL. L'outil est interne, transversal aux Labs, distinct de l'interface joueur. Il ne constitue pas le moteur final du jeu.

## Périmètre
- Application web spécifique à BB, prioritairement PC ; gestionnaire générique des référentiels simples.
- Relations contrôlées, recherche, filtres, tris, duplication simple, activation si pertinente, suppression protégée.
- Import/export CSV via l'interface ; Excel facultatif ; DBeaver réservé aux interventions techniques.
- Quatre éditeurs : effets, résolutions, événements, objectifs. Simulation isolée des données de référence.
- Traductions en fichiers JSON, français et anglais pour les tests, cible de 10 à 12 langues.
- Quatre scénarios de référence : bagarre, potion, talisman et sponsor ; 24 contrôles de qualification.

## Hors périmètre et arbitrages
Les orientations récentes priment sur les propositions antérieures incompatibles. Les 40 tables EV05-V1 et les 40 décisions proposées à cette étape n'ont jamais été validées. Elles ne sont pas un backlog. Le catalogue de 12 tables reste candidat et non exhaustif.

Les traductions en tables (locale, localization_key, localization_translation, localization_revision) sont abandonnées au profit de fichiers ; les clés stables restent utiles. SQLite est écarté au profit de PostgreSQL. DBeaver et Excel ne sont plus l'interface principale. Le report initial de Data Studio est annulé : une interface spécifique légère est désormais retenue. DM01–DM08 n'ont pas fait l'objet d'une validation collective ; seules leurs dispositions compatibles avec les décisions ultérieures sont reprises.

Sont différés : versionnement métier et linguistique, immutabilité historique des définitions par version, publication atomique de catalogues versionnés, historique exhaustif, archivage avancé, partitionnement, microservices, Event Sourcing intégral, administration avancée des utilisateurs, traduction automatique, workflow de traduction, imports multi-tables automatiques, simulation permanente du monde, dés symboliques et règles complexes. Les contraintes d'intégrité et la protection contre les applications ou versements multiples restent nécessaires aux tests. Le suivi Git normal du code et des fichiers n'est pas assimilé au versionnement métier reporté.

Les 122 principes I18N/EV01–EV04 validés antérieurement restent un contexte de long terme dans la mesure où ils sont compatibles avec les arbitrages ci-dessus ; ils ne sont pas tous des exigences du spike. Voir 02 pour le registre normatif du périmètre actuel.

## État et suite
DS01 à DS05 : conception validée par le porteur du projet. Qualification conceptuelle favorable ; 0/24 contrôles techniques exécutés. Aucun choix de framework, d'hébergement ou de chemin de dépôt définitif. Avant réalisation : examiner de manière ciblée l'architecture BB, préciser les interfaces de données minimales, puis transmettre les besoins UX et techniques aux agents concernés avec autorisation.

Source de vérité documentaire du projet : https://github.com/JeanLamora75/BB ; backlog : https://lmn24.atlassian.net/jira/software/projects/BB/. Ce dossier est une livraison locale, non déposée sur GitHub.
