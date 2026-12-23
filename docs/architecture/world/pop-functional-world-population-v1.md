# Atelier de peuplement du monde — contrat fonctionnel V1

Projet BB / Roughby — John, Product Manager BMAD — 23 décembre 2026

## Objectif
Peupler progressivement les localités avec des lieux et des équipes BOT complètes, sous contrôle humain, en réutilisant les référentiels et générateurs existants. Périmètre annoncé : 340 localités, à vérifier en base. Interface et documentation en français ; noms générés en anglais.

## Décisions validées

### POP-01 — Atelier hybride
Intégration au Data Studio. Sélection individuelle ou collective de localités, notamment par région. Paramétrage, simulation à blanc, génération de propositions, prévisualisation, ajustement, validation humaine et insertion. Aucune insertion définitive avant validation.

### POP-02 — Profils réutilisables
Profils de peuplement enregistrables : objectifs de quantité par type de lieu, probabilités de présence, nombre cible de clubs BOT, choix ou pondération des races entre équipes, profils de puissance. Dérogations par localité. Prise en compte du contenu existant. Population géographique utilisable uniquement si disponible dans le modèle existant.

### POP-03 — Lieux
Génération par type, quantité et probabilité, à partir des types et attributs existants. Nom anglais, description et rattachement géographique ; autres attributs selon le modèle actuel. Prévisualisation, modification, régénération et exclusion individuelles. Les lieux doivent être exploitables par les mécanismes existants. Les minima obligatoires POP-09 priment sur les probabilités.

### POP-04 — Référentiels de noms
Fichiers JSON versionnés, indépendants du moteur et administrables depuis le Data Studio, avec import/export et contrôle des doublons exacts et des similarités. Signaler les noms proches pour arbitrage humain. Noms distinctifs rédigés individuellement, structures variées, univers médiéval fantastique et sportif. Suivi des noms disponibles et utilisés. Référentiels par type de lieu et par race, plus noms génériques. Nom de localité éventuellement ajouté selon modèle configurable.

Volumes initiaux proposés : tavernes 350 (400 recommandé après POP-09, réserve de 60), auberges 250, forges 150, marchés 150, stades 400, temples 150, équipes génériques 200, équipes 150 par race jouable. Les catégories autres que stade et taverne sont à confronter au référentiel réel ; volumes non obligatoires à ajuster selon besoin. Aucun corpus n'est livré par ce document.

### POP-05 — Équipes complètes
Réutiliser le générateur de joueurs existant. Chaque équipe BOT est strictement monoraciale : tous ses joueurs appartiennent à sa race. La pondération raciale concerne uniquement la distribution des équipes entre localités. Profils de puissance réutilisables pilotant les paramètres existants, sans nouvelle statistique ni rareté. Respect des postes, tailles d'effectif et règles existantes. Nom distinctif, localité, identité visuelle et budget si supportés par le modèle. Prévisualiser le club et tous ses joueurs ; création atomique du club et de l'effectif.

### POP-06 — Peuplement progressif
Modes initialisation (localités sans contenu), complément (atteindre les objectifs en tenant compte de l'existant, mode par défaut) et enrichissement (ajout volontaire). Le socle POP-09 s'applique aux localités peuplées ; une équipe BOT est un minimum, jamais un maximum. Objectif supérieur configurable et dérogation individuelle, sans plafond arbitraire. Les équipes humaines ne comptent pas dans l'objectif BOT. Aucune suppression ni modification automatique du contenu existant. Relance du mode complément sans recréer les éléments déjà présents. Simulation à blanc avant génération : créations attendues, exclusions et anomalies.

### POP-07 — Administration et contrôle
Quatre onglets proposés et validés : Localités (état, sélection, objectifs), Profils (peuplement et puissance), Référentiels (noms, descriptions, doublons), Historique (rapports et opérations). Indicateurs de couverture et localités à compléter. Prévisualisation, régénération individuelle, validation partielle, rapport d'exécution. Annulation sécurisée d'un lot uniquement pour les éléments non modifiés et non utilisés en jeu ; refuser les suppressions dangereuses. Réutiliser la traçabilité existante ou des rapports JSON ; faisabilité de l'annulation à vérifier par l'architecte, sans nouvelle table dédiée.

### POP-08 — Autonomie
Génération locale, sans IA externe, API payante ni connexion Internet nécessaire à l'exécution. Corpus initiaux préparés en amont et enrichissables par import. Signaler l'insuffisance de noms plutôt que générer des suffixes numériques artificiels ou des répétitions. Noms en anglais, interface et documentation en français.

### POP-09 — Socle minimal
Chaque localité doit disposer après peuplement d'au moins un stade, une taverne et une équipe BOT complète monoraciale. Pour 340 localités : au moins 340 stades, 340 tavernes, 340 équipes BOT, soit 1 020 entités hors joueurs et autres lieux. Comptabiliser l'existant ; plusieurs stades, tavernes ou équipes sont possibles. Les autres établissements restent facultatifs et configurables. Ne pas confondre objectif de peuplement et contrainte structurelle irréversible.

## Critères d'acceptation fonctionnels
- AC01 : sélectionner une ou plusieurs localités et appliquer un profil réutilisable avec dérogations.
- AC02 : afficher avant génération le déficit par rapport aux objectifs et au socle, en excluant les équipes humaines du comptage BOT.
- AC03 : proposer des lieux et des équipes conformes aux référentiels et règles métier existants ; aucune équipe multiraciale.
- AC04 : permettre inspection, modification, régénération et rejet des propositions avant insertion ; signaler si la sélection ne permet pas d'atteindre le socle, sans annoncer un peuplement complet.
- AC05 : après validation, créer les éléments retenus sans écraser l'existant ; club et effectif atomiques.
- AC06 : relancer le mode complément sans doublonner les éléments déjà présents.
- AC07 : administrer les référentiels JSON, contrôler les doublons et signaler l'épuisement des noms.
- AC08 : consulter le rapport du lot et empêcher une annulation qui supprimerait du contenu modifié ou utilisé.
- AC09 : fonctionner localement sans IA externe ; noms anglais.

## Contraintes et points à vérifier
GitHub source de vérité des fichiers ; Jira source de vérité du backlog. Ne pas introduire de nouvelle table : Winston doit vérifier les mécanismes existants et signaler tout blocage avant implémentation. Vérifier les types de lieux, les races, la distinction BOT/humain, les générateurs, le modèle de rattachement et la traçabilité réels. Aucun schéma ni code n'a été audité pour ce contrat ; exemples antérieurs illustratifs. Tests sur le PC de l'utilisateur, pas de lancement volontaire de tests GitHub. Les éventuels déclenchements automatiques CI dépendent de la configuration du dépôt.

## Transmission
Sally : concevoir les parcours et écrans cohérents avec le Data Studio actuel, faire valider les décisions UX. Winston : architecture après validation UX. Amelia : implémentation progressive. Murat : validation métier et non-régression locale.
