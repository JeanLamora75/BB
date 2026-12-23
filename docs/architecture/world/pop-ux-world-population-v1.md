# Roughby — Atelier de peuplement du monde — Contrat UX V1

Statut : neuf décisions UX validées par le responsable produit.
Auteur : Sally, UX Designer BMAD.
Référence : [contrat fonctionnel POP V1](pop-functional-world-population-v1.md).

## Principes transversaux
Interface française, noms anglais. Intégration dans le Data Studio existant, sans refonte graphique. Aucune nouvelle table, aucune IA externe, aucune modification du code dans cette mission. Réutiliser les composants, services, types de lieux, règles de composition et générateurs existants. Priorité à la simplicité et aux temps de réponse : pagination, détails à la demande, traitement collectif, recalcul ciblé, pas de persistance ou surveillance superflue. Tests sur le PC du responsable produit, pas de lancement volontaire de CI.

## UX-POP01 — Tableau de bord
Entrée Peuplement du monde sous Géographie. Quatre onglets : Localités, Profils, Référentiels, Historique. Indicateurs : nombre de localités, complètes, incomplètes, éléments manquants. Tableau avec nombres de stades, tavernes et clubs BOT, état du socle. Le socle impose au moins un stade, une taverne et un club BOT complet monoracial par localité, sans plafond. Distinguer déficit du socle et déficit du profil. Les clubs humains ne comptent pas dans le socle BOT. Les 340 localités annoncées sont à confirmer par les données réelles.

## UX-POP02 — Sélection
Recherche, filtres région, territoire, état, éléments manquants. Sélection individuelle et collective de tous les résultats filtrés, y compris hors page. Conserver la sélection au changement de filtre et indiquer les sélections masquées. Afficher les déficits du socle de la sélection. Autoriser les localités complètes pour enrichissement. Aucune écriture.

## UX-POP03 — Profils
Deux familles indépendantes, personnalisables, réutilisables : peuplement et puissance sportive. Création, modification, duplication, suppression sous réserve des dépendances. Profils de peuplement : types existants, quantités min/max et probabilité pour les types facultatifs, objectif BOT, priorité au socle. Application collective et ajustement individuel. Profils de puissance : paramètres réels du générateur de joueurs, sans nouvelle statistique ni rareté. Répartition des races entre clubs, jamais au sein d'un club. Pas d'effet rétroactif des modifications de profils.

## UX-POP04 — Référentiels
Bibliothèques JSON administrables depuis Data Studio, par type de lieu, race jouable et noms génériques de clubs. Compteurs disponibles/utilisés, alerte réserve faible, recherche, ajout individuel ou copier-coller en masse, modification, suppression des noms inutilisés, import/export JSON, contrôle préalable. Exclure doublons exacts, arbitrage humain des similarités. Ne jamais renommer rétroactivement les entités existantes. Bibliothèques initiales : 350 tavernes (400 recommandé), 400 stades, 150 noms par race jouable, 200 génériques ; autres catégories selon types réels. Noms anglais fantasy médiévale humoristique et brutale, sans suffixes numériques de secours. Génération locale sans appel IA/API. Seuils et règles de similarité à confirmer techniquement.

## UX-POP05 — Simulation
Configuration du périmètre, profils et mode : initialisation (localités vides), complément (défaut, idempotent), enrichissement (ajout volontaire). Préserver les données existantes. Simulation obligatoire avant génération des propositions : existant pertinent, créations, objectifs, joueurs prévus selon règles réelles, anomalies par localité. Calculer les déficits localement, sans compensation entre villes. Bloquer les propositions invalides, avertir si socle non atteint. Changement de paramètres invalide la simulation. Simulation et propositions sans insertion métier.

## UX-POP06 — Établissements
Liste filtrable et sélection multiple sur environ 2/3 de l'espace, fiche éditable sur 1/3. Nom, description, attributs existants. Régénérer nom ou établissement individuellement ou collectivement, retenir/exclure, restaurer proposition initiale. Protéger automatiquement les personnalisations manuelles contre la régénération collective, déverrouillage explicite. Recalcul ciblé des déficits après exclusion.

## UX-POP07 — Clubs et effectifs
Même organisation liste/fiche. Filtres localité, race, profil, état. Fiche club et effectif complet chargé à la demande, postes et caractéristiques réels. Modifier/régénérer nom sans modifier effectif ; changement race ou puissance entraîne régénération complète ; régénération individuelle sous réserve des règles de composition et faisabilité technique. Protection des personnalisations. Exclusion du club avec tous ses joueurs. Clubs strictement monoraciaux, effectifs conformes, aucun joueur existant modifié ou réaffecté. Insertion indivisible club/effectif.

## UX-POP08 — Validation
Récapitulatif des propositions retenues, nombres de lieux, clubs, joueurs et suppressions prévues (zéro). Validation individuelle, par catégorie, localité, sélection ou globale. Contrôle final de conformité et de l'état réel des données avant insertion. Autoriser validation partielle laissant un déficit avec avertissement explicite ; interdire insertion d'entités invalides. Propositions restantes disponibles pendant la session. Rapport distinguant succès et erreurs ; reprise sans doublon. Winston doit définir le périmètre transactionnel et la gestion minimale de session/reprise.

## UX-POP09 — Historique
Une ligne par opération : date, mode, localités, lieux, clubs, état ; rapport détaillé à la demande. Annulation complète du lot uniquement si aucun élément créé n'a été modifié, utilisé ou lié de manière incompatible. Contrôle des dépendances à la demande ; blocage motivé sinon. Réutiliser traçabilité existante ou JSON, sans nouvelle table. Si coût ou complexité disproportionnés, reporter l'annulation et conserver l'historique léger.

## Parcours et maquettes
Trois maquettes conceptuelles ont été présentées dans la conversation UX : tableau de bord/sélection, configuration/simulation, propositions/validation. Elles ne constituent pas une spécification graphique normative et ne sont pas incluses dans ce commit. Leurs chiffres, noms, postes, navigation et décor sont illustratifs ; notamment ne pas reproduire les effectifs fictifs ni les onglets divergents. Les neuf décisions textuelles et les composants réels du Data Studio priment. Simulation et propositions sont des étapes du parcours Localités, pas des onglets permanents supplémentaires. Ne pas imposer de bannière décorative ou de refonte du menu.

## Transmission architecture
Winston doit vérifier les schémas et services existants, la faisabilité des profils, référentiels, simulation, génération locale, transactions, idempotence, concurrence, reprise, historique et annulation facultative. Définir les contrats et un plan progressif minimal avec critères de non-régression et tests locaux. Ne pas inventer de nouvelles tables ni de paramètres métier. Toute difficulté incompatible avec les contraintes doit être soumise au responsable produit avant implémentation.
