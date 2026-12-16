# Générateur automatique de joueurs — Référentiel fonctionnel définitif

> **Révision normative R2 — 16 décembre 2026 (Amelia, décisions du propriétaire A01–A04).** La règle « Pas de portrait, pas de joueur » prévaut sur toute disposition contraire de la version initiale conservée intégralement ci-dessous. Voir §11. Les qualifications passées restent des preuves historiques, non des preuves du contrat R2.

John — Product Manager — BMAD 6.12.4 — BB — 15 décembre 2026.

**Qualification fonctionnelle clôturée : 38 décisions GEN-D01 à GEN-D38 validées par le propriétaire.** 50 critères de recette consolidés, à démontrer techniquement. 44 champs PostgreSQL, 8 stories, 3 lots, 4 campagnes groupées. Aucune implémentation ni nouvelle preuve technique revendiquée.

## 1. Périmètre et références

Créer un ou plusieurs joueurs via Data Studio → Sport → Joueurs, en sélectionnant race, poste, quantité et ratio masculin/féminin exact. Les identités et morphologies sont tirées au sort ; caractéristiques, compétences et coût sont strictement ceux du profil sportif. Prévisualiser puis confirmer le lot exact dans une transaction atomique.

Base technique figée : [48dfec72b8193c2b46c9c5383707b3c02a7fa389](https://github.com/JeanLamora75/BB/commit/48dfec72b8193c2b46c9c5383707b3c02a7fa389), branche source spike/por06-data-studio.

- [Schéma players](../../../data/schema/players-v1.sql), [documentation PL03](../../players-schema.md).
- [Morphologie PL07.1](../../races-morphology.md), [races](../../../data/references/races.json).
- [Identités PL07.2](../../../data/references/names/), commit original fba8ceed359c7ea8ba7bfdd59425cc43324cc34f.
- [Profils sportifs](../../../data/references/player_profiles.json), [postes](../../../data/references/positions.json), [compétences](../../../data/references/skills.json), référentiels géographiques existants et clé étrangère destinations(id).
- Services et preuves POR01 à POR06, [architecture PL07.3](../pl07-3/README.md), [matrice finale POR06](../por06/matrice-recette-finale.md).

POR07 et POR08 restent intégralement suspendus. Aucun rejeu historique injustifié, aucune modification de main ou Jira. La génération complète avait été exclue du chantier portraits par PL07.3-D113 ; elle fait l'objet du présent chantier distinct.

## 2. Décisions validées (38)

| ID | Décision validée |
|---|---|
| GEN-D01 | Race sélectionnée par l'utilisateur. |
| GEN-D02 | Poste sélectionné par l'utilisateur. |
| GEN-D03 | Génération d'un ou plusieurs joueurs. |
| GEN-D04 | Ratio masculin/féminin exact. |
| GEN-D05 | Prénom aléatoire selon la race et le sexe. |
| GEN-D06 | Nom aléatoire selon la race. |
| GEN-D07 | Âge aléatoire entre 20 et 25 ans inclus. |
| GEN-D08 | Taille triangulaire et poids corrélé avec variation de ±10 %, dans les limites morphologiques. |
| GEN-D09 | Naissance aléatoire sur toute la carte. |
| GEN-D10 | Caractéristiques sportives du profil de référence. |
| GEN-D11 | Compétences initiales du profil. |
| GEN-D12 | Valeur économique initiale du profil. |
| GEN-D13 | Génération automatique de la configuration graphique. |
| GEN-D14 | UUID unique automatique. |
| GEN-D15 | Joueurs créés sans équipe. |
| GEN-D16 | Joueurs standards et actifs. |
| GEN-D17 | Moral initial de 100 sur une échelle de 0 à 100. |
| GEN-D18 | Salaire non défini. |
| GEN-D19 | XP, réputation, fatigue et statistiques à zéro. |
| GEN-D20 | Aucune blessure ni séquelle initiale. |
| GEN-D21 | Aucun surnom ni rôle de capitaine initial. |
| GEN-D22 | Création sans portrait si celui-ci est indisponible, sans contourner l'homologation. |
| GEN-D23 | Génération différée explicite des portraits, individuelle ou par lot. |
| GEN-D24 | Homonymes autorisés. |
| GEN-D25 | Refus des combinaisons race/poste sans profil sportif. |
| GEN-D26 | Validation explicite de l'arrondi lorsque le ratio exact est impossible. |
| GEN-D27 | Prévisualisation et enregistrement atomique du lot après confirmation. |
| GEN-D28 | Tirages équiprobables pour l'âge, les noms et la naissance ; poids interpolé avec variation uniforme de ±10 %. |
| GEN-D29 | Quantité de 1 à 1 000 joueurs par opération, limite configurable. |
| GEN-D30 | Prévisualisation des joueurs réellement tirés, sans insertion préalable. |
| GEN-D31 | Nouveau tirage du lot complet possible avant confirmation. |
| GEN-D32 | Annulation sans création de joueur. |
| GEN-D33 | Protection contre les doubles validations et les réponses réseau perdues. |
| GEN-D34 | Refus d'une confirmation si les référentiels nécessaires ont changé. |
| GEN-D35 | Tirage uniforme parmi les destinations valides, sans restriction raciale. |
| GEN-D36 | Refus si un référentiel indispensable non graphique est absent ou invalide. |
| GEN-D37 | Mélange aléatoire des joueurs masculins et féminins avec conservation des effectifs exacts. |
| GEN-D38 | Compte rendu des créations, du ratio et des portraits restant à générer. |

## 3. Contrat des 44 champs PostgreSQL

Aucune extension de la table players requise. Respecter les contraintes et les valeurs par défaut natives ; ne pas inventer de profil sportif ou de référence.

| Champ | Valeur initiale |
|---|---|
| `id` | UUID automatique |
| `first_name` | Prénom aléatoire |
| `last_name` | Nom aléatoire |
| `race_id` | Race sélectionnée |
| `gender` | Ratio validé |
| `age` | Entier uniforme de 20 à 25 ans inclus |
| `height_cm` | Distribution triangulaire |
| `weight_kg` | Interpolation ±10 %, bornage |
| `birthplace_id` | Destination aléatoire |
| `nickname` | NULL |
| `position_id` | Poste sélectionné |
| `profile_id` | Profil de référence |
| `ma` | Référentiel |
| `st` | Référentiel |
| `ag` | Référentiel |
| `av` | Référentiel |
| `value` | Coût du profil |
| `skills` | Compétences du profil |
| `player_type` | regular |
| `team_id` | NULL |
| `status` | active |
| `morale` | 100 |
| `salary` | NULL |
| `xp` | 0 |
| `reputation` | 0 |
| `fatigue` | 0 |
| `niggling_injuries` | 0 |
| `injury_code` | NULL |
| `injury_until` | NULL |
| `is_captain` | false |
| `matches_played` | 0 |
| `touchdowns` | 0 |
| `completions` | 0 |
| `interceptions` | 0 |
| `casualties` | 0 |
| `mvp_awards` | 0 |
| `knockouts` | 0 |
| `kills` | 0 |
| `catches` | 0 |
| `ejections` | 0 |
| `portrait_config` | Configuration autorisée ou NULL |
| `portrait_path` | NULL |
| `created_at` | Horodatage SQL |
| `updated_at` | Horodatage SQL |

## 4. Précisions fonctionnelles validées

### Morphologie et tirages

Taille : distribution triangulaire utilisant min, mean (mode, valeur la plus probable), max de la race et du sexe. La moyenne statistique peut différer du mode si les bornes sont asymétriques. Poids : interpolation linéaire par morceaux reliant les trois points taille/poids min, mean, max ; variation uniforme de ±10 % sur le poids interpolé, puis bornage aux limites morphologiques. Les champs taille et poids sont des entiers. Sexe, âge et morphologie ne modifient pas le profil sportif. Tirages équiprobables pour l'âge (20–25 inclus), prénom, nom et destination ; aucune restriction raciale sur la naissance. Les homonymes sont autorisés.

### Parcours de création

Data Studio → Sport → Joueurs → Générer des joueurs. Sélection race, poste compatible, quantité et ratio ; validation des référentiels, génération du lot exact, prévisualisation sans insertion. Lorsque le ratio n'est pas représentable par des effectifs entiers, afficher la répartition entière la plus proche et exiger sa validation avant création. Mélanger aléatoirement les sexes tout en conservant les effectifs. Nouveau tirage du lot complet ou annulation possibles sans insertion. Confirmation : enregistrer exactement les joueurs prévisualisés, sans nouveau tirage, en transaction atomique ; refuser les référentiels devenus obsolètes et protéger durablement contre les doubles validations ou réponses réseau perdues. Compte rendu : nombre créé, répartition H/F, portraits restant à générer. La limite initiale configurable de 1 000 concerne une opération, non la population totale de BB.

### Portraits

Générer la configuration lors de la création lorsque le catalogue est homologué et la génération autorisée ; image composée à la demande conformément à l'architecture existante. Si catalogue candidat, absent ou erreur graphique contrôlée, créer le joueur sans portrait (portrait_config et portrait_path NULL), signaler le diagnostic pertinent et utiliser le substitut neutre existant à l'affichage. Ne jamais persister de configuration candidate ni substituer un catalogue masculin à un féminin absent. La génération différée explicite, individuelle ou par lot, préserve les autres données du joueur. Les quatre catalogues masculins candidats peuvent servir exclusivement aux qualifications expérimentales autorisées, sans persistance comme portraits homologués.

## 5. Critères d'acceptation (50)

Ces critères sont consolidés fonctionnellement, non déclarés techniquement conformes.

| ID | Critère d'acceptation |
|---|---|
| GEN-CA01 | Les races sont chargées depuis le référentiel. |
| GEN-CA02 | Seuls les postes disposant d'un profil compatible sont proposés. |
| GEN-CA03 | Une quantité valide de joueurs peut être sélectionnée. |
| GEN-CA04 | Les quantités nulles, négatives, fractionnaires ou hors limites sont refusées. |
| GEN-CA05 | Un lot composé exclusivement de joueurs masculins est possible. |
| GEN-CA06 | Un lot composé exclusivement de joueurs féminins est possible. |
| GEN-CA07 | Les effectifs H/F correspondent exactement à la répartition entière validée. |
| GEN-CA08 | Un ratio impossible à représenter exactement nécessite une confirmation de l'arrondi. |
| GEN-CA09 | Le prénom appartient au catalogue de la race et du sexe. |
| GEN-CA10 | Le nom appartient au catalogue de la race. |
| GEN-CA11 | Les homonymes sont autorisés. |
| GEN-CA12 | Chaque joueur possède un UUID distinct. |
| GEN-CA13 | L'âge est un entier compris entre 20 et 25 ans inclus. |
| GEN-CA14 | Le tirage des âges suit une distribution uniforme. |
| GEN-CA15 | La taille respecte les limites morphologiques. |
| GEN-CA16 | Le tirage des tailles respecte la distribution triangulaire validée. |
| GEN-CA17 | Le poids de référence est interpolé en fonction de la taille. |
| GEN-CA18 | La variation de poids respecte ±10 % avant bornage. |
| GEN-CA19 | Le poids final reste dans les limites morphologiques. |
| GEN-CA20 | La naissance correspond à une destination valide, sélectionnée sans restriction raciale. |
| GEN-CA21 | Le profil enregistré correspond à la race et au poste sélectionnés. |
| GEN-CA22 | MA correspond exactement au référentiel. |
| GEN-CA23 | ST correspond exactement au référentiel. |
| GEN-CA24 | AG correspond exactement au référentiel. |
| GEN-CA25 | AV correspond exactement au référentiel. |
| GEN-CA26 | Les compétences initiales correspondent exactement au profil. |
| GEN-CA27 | La valeur initiale correspond exactement au coût du profil. |
| GEN-CA28 | Le sexe, l'âge et la morphologie ne modifient pas les caractéristiques sportives initiales. |
| GEN-CA29 | Une combinaison race/poste sans profil est refusée. |
| GEN-CA30 | Les joueurs sont actifs, standards et sans équipe. |
| GEN-CA31 | Le moral initial est de 100. |
| GEN-CA32 | Le salaire, le surnom et les informations de blessure sont NULL. |
| GEN-CA33 | L'expérience, la réputation, la fatigue et les séquelles sont à zéro. |
| GEN-CA34 | Les dix compteurs de carrière sont initialisés à zéro. |
| GEN-CA35 | Aucun joueur généré n'est capitaine. |
| GEN-CA36 | Les horodatages et les contraintes des 44 champs SQL sont respectés. |
| GEN-CA37 | Une configuration procédurale autorisée est générée automatiquement lorsqu'elle est disponible. |
| GEN-CA38 | Une configuration candidate non homologuée n'est pas persistée. |
| GEN-CA39 | L'absence de catalogue graphique ne bloque pas la création du joueur. |
| GEN-CA40 | Une erreur graphique contrôlée laisse le joueur sans portrait et produit un diagnostic. |
| GEN-CA41 | Aucun catalogue masculin ne remplace automatiquement un catalogue féminin absent. |
| GEN-CA42 | La génération différée d'un portrait préserve les autres données du joueur. |
| GEN-CA43 | La prévisualisation ne crée aucune ligne PostgreSQL. |
| GEN-CA44 | L'annulation ou le nouveau tirage ne persiste aucun joueur abandonné. |
| GEN-CA45 | Le lot confirmé correspond exactement au lot prévisualisé. |
| GEN-CA46 | L'intégralité du lot est enregistrée dans une transaction atomique. |
| GEN-CA47 | Un double-clic ou une nouvelle tentative ne crée pas de doublon transactionnel. |
| GEN-CA48 | Une révision obsolète des référentiels empêche la confirmation. |
| GEN-CA49 | Les autorisations existantes sont respectées et les joueurs déjà enregistrés restent inchangés. |
| GEN-CA50 | Le compte rendu final indique les créations confirmées et les portraits indisponibles. |

## 6. Stories (8)

| Story | Objet | Critères associés |
|---|---|---|
| GEN-S01 | Formulaire et ratio H/F | CA01–08 |
| GEN-S02 | Génération d'identité | CA09–14, CA20 |
| GEN-S03 | Génération morphologique | CA15–19 |
| GEN-S04 | Attribution du profil sportif | CA21–29 |
| GEN-S05 | Initialisation PostgreSQL | CA30–36 |
| GEN-S06 | Intégration graphique | CA37–42 |
| GEN-S07 | Prévisualisation et confirmation atomique | CA43–49 |
| GEN-S08 | Compte rendu de création | CA50 |

## 7. Lots de développement (3)

| Lot | Objet | Stories | Périmètre | Critères |
|---|---|---|---|---|
| GEN-DEV01 | Moteur de génération | S02 à S06 | Identité, morphologie, profils sportifs, valeurs initiales et intégration du moteur graphique. | 34 critères associés (CA09–42). |
| GEN-DEV02 | Interface Data Studio et persistance | S01 et S07 | Formulaire, prévisualisation, nouveau tirage, annulation et confirmation transactionnelle. | 15 critères associés (CA01–08, CA43–49). |
| GEN-DEV03 | Qualification intégrée | S08 | Compte rendu final et consolidation des 50 critères avec les preuves acquises. | CA50 et recette transversale. |

GEN-DEV01 exclusivement en premier. Préparer les mécanismes nécessaires à la future prévisualisation exacte et à la persistance atomique sans commencer GEN-DEV02. GEN-DEV03 consolide les preuves nouvelles et acquises.

## 8. Campagnes groupées (4)

| Campagne | Périmètre | Principales preuves |
|---|---|---|
| GEN-C01 | Moteur de génération | Identités, distributions, limites, profils et valeurs initiales |
| GEN-C02 | Interface Data Studio | Ratio, prévisualisation, nouveau tirage, annulation et diagnostics |
| GEN-C03 | PostgreSQL | 44 champs, atomicité, double validation, intégrité des données |
| GEN-C04 | Portraits et intégration | Ressources disponibles ou absentes, homologation, génération différée et compte rendu |

Contrôles statistiques sur tirages reproductibles et critères définis avant les essais ; aucune création massive en base nécessaire pour les tests de distribution. Regrouper les essais nouveaux, éviter les campagnes CI redondantes et le rejeu systématique POR01–06 sans réduire la couverture.

## 9. Dépendances et restrictions

| Race | Identité | Morphologie | Profils sportifs | Portrait H/F |
|---|---|---|---|---|
| Humain | Disponible | Disponible | 4 | Candidat / incomplet |
| Orque | Disponible | Disponible | 4 | Candidat / absent |
| Elfe | Disponible | Disponible | 4 | Candidat / absent |
| Nain | Disponible | Disponible | 0 | Candidat / absent |

12 000 entrées d'identité (1 000 prénoms masculins, 1 000 féminins et 1 000 noms par race), 48 paramètres morphologiques, 12 profils sportifs, sept types de postes. Absence des profils sportifs nains : blocage limité à la génération automatique des nains, sans inventer de caractéristiques. Les restrictions graphiques ne bloquent pas la création des joueurs. Les protections natives POR01–06, dépendances métier POR05, réserves POR06/GAP28 et suspension POR07/POR08 sont préservées.

## 10. Transmission à Amelia

Activer exclusivement Amelia, développeur BMAD v6.12.4, projet BB. Consulter le présent référentiel intégral et préserver ses 38 décisions, 50 critères, 44 champs, 8 stories, 3 lots et 4 campagnes.

Commencer exclusivement GEN-DEV01 sur spike/player-generation, branche dédiée issue du commit POR06 de référence. Implémenter le moteur de génération conformément aux décisions validées : identité PL07.2, âge uniforme, morphologie PL07.1, naissance uniforme, profil sportif exact, initialisation des champs et configurations graphiques autorisées. Respecter les exceptions graphiques et profils absents. Préparer la future prévisualisation exacte et la transaction atomique sans commencer GEN-DEV02. Réutiliser les preuves, grouper les qualifications nouvelles et signaler les limitations réelles ; la faisabilité technique détaillée, notamment la protection durable contre les doubles insertions, reste à qualifier. Aucun rejeu historique injustifié, aucun autre agent, aucune reprise POR07/POR08, aucune modification main ou Jira.


## 11. Révision normative R2 — Portrait obligatoire

Base R1 immuable : [884b151e9fdbda81e2bcfb1c354ac4f0a0f4e321](https://github.com/JeanLamora75/BB/blob/884b151e9fdbda81e2bcfb1c354ac4f0a0f4e321/docs/architecture/player-generation/referentiel-fonctionnel.md). Les 38 identifiants GEN-D01–38, 50 identifiants GEN-CA01–50, 44 champs, 8 stories, 3 lots et 4 campagnes historiques sont conservés sans renumérotation. Cette révision a priorité sur le texte R1 pour les règles ci-dessous.

### Arbitrages du propriétaire

| ID | Décision validée |
|---|---|
| A01 | Pas de portrait, pas de joueur. Création partielle des seuls joueurs disposant d'un portrait. |
| A02 | Création partielle automatique après la confirmation habituelle du lot, sans confirmation supplémentaire ; compte rendu final. |
| A03 | Portrait effectivement composé et vérifié avant l'enregistrement. |
| A04 | Abandon de la génération différée ; joueurs existants préservés, y compris ceux sans portrait. |

### Contrat R2 applicable

| Décision R1 | Règle R2 |
|---|---|
| GEN-D04, D26, D37 | Ratio demandé et effectifs entiers validés au tirage ; le sous-lot admissible peut avoir un ratio différent après exclusions. Aucun nouveau tirage, remplacement de sexe ni compensation implicite. D26 reste obligatoire. |
| GEN-D13, D22 | Configuration procédurale en mode production, catalogue homologué de l'identité exacte, validation native, composition V2 effective et contrôle du résultat avant toute insertion. Catalogue candidat/absent, configuration invalide ou erreur de composition : joueur écarté avec diagnostic. Aucun substitut neutre ne vaut portrait admissible. |
| GEN-D23 | Retirée du périmètre des nouvelles opérations de génération ; pas d'action de rattrapage individuelle/par lot. Aucun effacement ni modification des joueurs historiques et aucune remise en cause des fonctionnalités portrait existantes hors générateur. |
| GEN-D27, D30 | Aperçu sans insertion ; confirmation des joueurs réellement tirés et admissibles, sans nouveau tirage. Transaction atomique pour le sous-lot admissible ; aucun joueur écarté ne doit être inséré. Un échec SQL du sous-lot entraîne son rollback intégral. |
| GEN-D33, D34 | Protections transactionnelles et de révision conservées, y compris les références graphiques actives ; pas de double insertion, ni de remplacement silencieux d'un portrait. |
| GEN-D38 | Compte rendu authentifié : quantité demandée, créations effectivement confirmées, effectifs H/F demandés et confirmés, nombre écarté et diagnostics graphiques. Zéro admissible = zéro insertion et résultat explicite, sans faux succès de création. Anciennes preuves et reçus préservés selon leur version. |

Le champ portrait_config est obligatoire **dans le parcours de génération automatique d'un nouveau joueur**, avec provenance autorisée et composition vérifiée ; portrait_path reste NULL pour le portrait procédural. Aucun changement de DDL ni de contrainte globale NOT NULL : les joueurs anciens et les autres parcours ne sont pas migrés. Le portrait composé n'implique pas l'enregistrement d'un nouvel asset graphique permanent. La dérogation POR03 concernant le fond natif opaque reste applicable. La composition de qualification technique ne constitue pas une nouvelle campagne artistique.

### Critères R2 modifiés ou à consolider

| ID | Règle d'acceptation R2 | Statut initial R2 |
|---|---|---|
| GEN-CA05, CA06 | Lot masculin ou féminin possible lorsque le catalogue exact est autorisé et tous les autres référentiels sont disponibles ; sinon refus des joueurs non admissibles, sans substitution. | À requalifier pour la persistance ; preuves de tirage R1 conservées. |
| GEN-CA07 | Effectifs tirés exacts selon le ratio entier validé ; effectifs confirmés égaux au sous-lot admissible, sans compensation. | À requalifier pour le sous-lot. |
| GEN-CA37 | Configuration de production automatiquement générée, validée et effectivement composée puis vérifiée avant insertion ; configuration exacte persistée. | Ouvert. |
| GEN-CA38 | Aucune configuration candidate et aucun joueur inadmissible ne sont persistés. | Protection R1 conservée ; branche négative R2 à démontrer. |
| GEN-CA39 | Catalogue absent ou non homologué : aucun joueur concerné créé, diagnostic explicite. | À requalifier (contrat inversé). |
| GEN-CA40 | Erreur graphique contrôlée : aucun joueur concerné créé, diagnostic explicite. | À requalifier (contrat inversé). |
| GEN-CA41 | Aucune substitution entre sexes ou races ; absence de catalogue exact bloque le joueur concerné. | Protection R1 conservée ; branche négative R2 à démontrer. |
| GEN-CA42 | Retiré par A04 ; identifiant et preuve partielle R1 conservés, non applicable à R2. | N/A, jamais comptabilisé comme PASS. |
| GEN-CA45 | Sous-lot confirmé identique aux joueurs admissibles de l'aperçu, sans nouveau tirage ni altération ; exclusions explicites. | À requalifier. |
| GEN-CA46 | Sous-lot admissible enregistré dans une transaction atomique ; rollback de ce sous-lot en cas d'échec SQL. | À requalifier. |
| GEN-CA50 | Rapport exact des demandes, créations confirmées, exclusions et effectifs ; récupération et authentification conformes à la version du reçu. | À requalifier. |

CA36, CA43–44 et CA47–49 : formulations et acquis R1 préservés ; vérifier les invariants aux frontières nouvelles du sous-lot et du reçu (pas de campagne historique rejouée). Les autres critères restent inchangés. GEN-S06 exclut la génération différée ; GEN-S07/S08 suivent le sous-lot admissible. Bilan R1 historique : 48 acquis, CA37 ouvert, CA42 partiel ; les 3 lots, WIN01–05, R47–49, RES01–03 et CA50-P01–P06 restent qualifiés dans leurs périmètres originaux. Bilan R2 : 49 critères applicables + CA42 N/A, aucune clôture globale tant que les nouveaux comportements ne sont pas démontrés. Ne pas présenter N/A comme une réussite ni comptabiliser automatiquement les anciennes preuves des règles modifiées.

### Intégration graphique et limites

HOM-HUM-M-01 : validation artistique du propriétaire datée du 15 décembre 2026 ; HOM-A01–A04 inchangés. Seul l'humain masculin est concerné ; 125 références artistiquement validées constituent le périmètre cible, non une autorisation technique de toutes leurs combinaisons. L'activation exige qualification des compatibilités et ressources exactes, manifeste, versions du moteur V2 et persistance native. B07/B07-v2 historiques restent lisibles ; seul B07-v3 est retenu pour les nouveaux portraits. Carnation et iris originaux, douze palettes capillaires, dérogation fond opaque, GAP12 et autres limites préservés. Autres identités restent candidates ou indisponibles. Aucun nouveau rendu artistique, aucun asset nouveau, aucun rejeu historique, aucun déploiement réel, aucune modification main ou Jira ; POR07/POR08 restent suspendus.

Le dossier [qualification-gen-dev03.md](qualification-gen-dev03.md) est une photographie historique inaltérée. Le suivi R2 est distinct : [qualification-hom-hum-m-01.md](qualification-hom-hum-m-01.md).


### Autorisation spécifique du 16 décembre 2026 — HOM-HUM-M-01

Le propriétaire autorise explicitement le tirage aléatoire parmi les 860 compositions démontrées du catalogue humain masculin, sans combinaison nouvelle non qualifiée. Toutes les 125 références et les 12 palettes demeurent présentes dans ce pool. Le contrat exact, les limites GAP12 et les protections graphiques historiques sont préservés. Seule cette identité reçoit une nouvelle référence homologuée ; aucun catalogue féminin ni autre race activé. Voir le [dossier HOM-HUM-M-01](qualification-hom-hum-m-01.md). Cette autorisation n'est pas une preuve d'insertion PostgreSQL ni une clôture CA37 R2.
