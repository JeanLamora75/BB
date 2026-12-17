# CLUB02 — Contrat d’architecture de création du club

Roughby (RB) — Winston — BMAD 6.12.4 — 17 décembre 2026.
Statut : validé par le propriétaire du produit, architecture cible non implémentée.
Références : [CLUB01](../../product/club01-club-creation-contract.md), commit cd7044794988b860ac8e4a8fa16c4dca51f16f34 ; [APP01](../application/application-shell-contract.md), [APP02](../application/application-technical-contract.md), [APP03](../application/authentication-contract.md).

## 1. Objectif et arbitrages validés
Réutiliser le serveur, PostgreSQL, l’authentification, les référentiels, R2, Data Studio et World Map existants. Aucun microservice ni moteur indépendant. Conserver les identifiants historiques BB.
A : rattachement direct joueur-club. B : configuration administrative unique modifiable. C : tirage uniforme des compositions valides. D : reprise sans nouveau tirage, portraits conformes obligatoires. E : ressources indéfinies non renseignées, fonctions dépendantes indisponibles. F : noms identiques autorisés, UUID unique.

## 2. Modèle
- bb_game.accounts : ajouter last_login_at et last_activity_at, timestamptz nullables.
- bb_game.managers : UUID, account_id unique, nom modifiable ; création pendant initialisation du club.
- bb_game.clubs : UUID, manager_id unique, name, short_name, race_id immuable, home_destination_id, current_destination_id, banner_config, primary_color, secondary_color, treasury (PO entières), created_at, initialized_at. Valider références côté serveur. Noms non uniques. Ressources indéfinies non renseignées.
- Table des joueurs existante : ajouter club_id nullable, index et FK vers clubs. Joueurs hors club autorisés. Aucun intermédiaire équipe ; team_id historique préservé sans changement de comportement. Pas de suppression implicite non maîtrisée des joueurs lors de suppression d’un club. Monoracialité et plafonds sont des invariants initiaux, pas des contraintes permanentes de recrutement.

## 3. Configuration administrative
Créer bb_game.club_initialization_config, singleton modifiable, paramètres JSONB strictement validés, date de modification et auteur si identité administrative disponible. Pas de gestion de versions administrables. Copier les paramètres dans chaque demande au démarrage ; aucune rétroactivité sur demandes engagées ou clubs existants.
Paramètres : ressources, races et postes admissibles, minima/maxima, taille, ratio de sexe, gratuité, types de destinations. Initialement 100 000 PO, 16 joueurs, 100 % masculins, coût zéro, village, monoracial. Fan Factor, réputation, personnel, infrastructures, inventaire et équipements non renseignés jusqu’à validation fonctionnelle. Refuser les configurations incompatibles avec référentiels et invariants CLUB01. Droits administratifs distincts des managers, aucun accès supplémentaire aux mots de passe/sessions.

## 4. Composition
Tirage uniforme côté serveur parmi toutes les compositions valides, avec source aléatoire appropriée. Au moins un joueur par poste admissible. Le poste ordinaire complète le total dans son plafond.
| Race | Ordinaire | Autres postes |
|---|---|---|
| human | lineman | thrower 1–2 ; catcher 1–4 ; blitzer 1–4 |
| elf | lineman | thrower 1–2 ; catcher 1–4 |
| dwarf | blocker | runner 1–2 ; blitzer 1–2 |
| orc | lineman | thrower 1–2 ; blitzer 1–4 |
Exclure wardancer, troll-slayer, black-orc de l’effectif initial sans supprimer leurs profils. Persister composition avant génération graphique.

## 5. Génération
Réutiliser src/data-studio/services/player-generation.mjs et player-generation-r2.mjs. Orchestrateur métier en lots mono-poste. Préserver identité, morphologie, caractéristiques, compétences, statistiques et portraits ; aucune variation sportive supplémentaire. Séparer préparation des joueurs et finalisation graphique. Persister UUID, identités, postes et caractéristiques avant finalisation ; reprendre sans nouveau tirage. Respecter conformité, intégrité et homologation R2 ; résultat partiel non valide.

## 6. Atomicité et reprise
Créer bb_game.club_initializations : identifiant, compte propriétaire unique, paramètres d’identité et implantation, copie configuration, composition, brouillons joueurs, références et preuves graphiques, état, dates, diagnostic technique. États pending, generating, failed, completed.
Phase préparation : vérifier session, race, village et absence de club initialisé ; réserver demande unique et figer paramètres ; préparer et persister joueurs ; produire portraits hors transaction SQL longue ; limiter concurrence, exclure traitements simultanés d’une demande, récupérer traitements interrompus après redémarrage.
Phase finale : une transaction PostgreSQL verrouille et vérifie demande, crée manager puis club, insère joueurs avec club_id, attribue ressources, vérifie effectif complet, renseigne initialized_at et marque demande completed. Annuler toutes écritures métier si erreur. Fichiers graphiques durables et vérifiés avant validation SQL ; nettoyage contrôlé des orphelins sans supprimer les ressources des demandes récupérables. Soumissions répétées et reconnexions idempotentes, aucun nouveau club, effectif ou tirage.

## 7. Connexion et activité
last_login_at à chaque authentification réussie. last_activity_at à la connexion ou activité authentifiée significative, mises à jour d’activité au maximum toutes les cinq minutes, SQL conditionnel atomique. Exclure statiques, sondes et requêtes anonymes. Aucun journal exhaustif. Préserver sécurité APP03.

## 8. Intégration
Compte issu de la session serveur, jamais d’un identifiant client faisant autorité. Sans club : onboarding ; en cours : suivi ; interrompu : reprise contrôlée ; initialisé : bureau permanent. Shell alimenté par données réelles.
Routes proposées GET /api/club-initialization (état), POST /api/club-initialization (création/reprise idempotente). Respecter CSRF, validation, propriété et session APP03. Aucun aperçu permettant de sélectionner/rejeter un tirage sportif.
World Map : réutiliser identifiants, valider village côté serveur, localisation initiale égale origine, aucun voyage ni progression simulée.
Data Studio : rubrique initialisation des clubs, persistance existante et droits minimaux.

## 9. Migration
PostgreSQL bb et bb_test, schéma bb_game. Migration additive, ne pas réécrire 001-auth.sql. Préserver joueurs, référentiels, graphiques, Data Studio, gitignore, World Map. Vérifier contraintes exactes joueurs, permissions SQL, migrations exécutées, interfaces de génération d’identité du club avant implémentation. Tester sur base de test avant principale.

## 10. Acceptation
AC01 un manager et club par compte ; AC02 rattachement direct des 16 joueurs ; AC03 composition et plafonds ; AC04 gratuité ; AC05 portraits R2 conformes ; AC06 singleton administrable ; AC07 non-rétroactivité ; AC08 aucun club partiel ; AC09 reprise sans nouveau tirage ni doublon ; AC10 concurrence et interruptions ; AC11 droits et propriété ; AC12 dates de connexion et activité ; AC13 bureau après initialisation complète ; AC14 implantation valide ; AC15 non-régression.

## 11. Suite proposée
CLUB03 Sally : UX création ; CLUB04 Amelia : administration paramètres ; CLUB05 Amelia : persistance et orchestration ; CLUB06 Amelia : intégration Shell et World ; CLUB07 TEA : qualification. Aucun agent supplémentaire activé ni ticket Jira créé.

## 12. Réserves
Architecture cible, pas preuve d’implémentation. Contraintes SQL exactes joueurs et interfaces d’identité graphique restent à confirmer. Qualification PostgreSQL réelle APP03 à vérifier. Aucun test exécuté par CLUB02. Aucun code ni migration modifiés.
