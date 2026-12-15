# GEN-DEV01 — Moteur de génération

Statut : GEN-DEV01 clôturé dans son périmètre moteur ; huit sous-tests acquis cumulés ; quatre critères résiduels explicitement isolés. Référentiel fonctionnel inchangé (38 décisions, 50 critères, 44 champs, 8 stories, 3 lots, 4 campagnes).

## Contrat interne
- loadGenerationSnapshot(db, raceId) : lecture des référentiels partagés validés, noms natifs et destinations PostgreSQL (SELECT seul), validation des profils et limites SQL, empreinte SHA-256 de l'instantané figé.
- planRatio : effectifs entiers les plus proches, confirmation explicite si ratio non représentable ; quantité initiale 1–1000 configurable par appel interne.
- generatePlayerBatch : tirages, mélange H/F, UUID stables, 42 valeurs hors horodatages SQL, lot figé, diagnostics par joueur, empreinte de révision. Aucun INSERT, aucune route et aucune interface.
- refreshGeneratedPortrait : prépare une configuration sur une fiche sans portrait, sans mutation ni persistance. L'association individuelle/par lot reste à intégrer ; aucun remplacement silencieux.

Morphologie : inverse de la CDF triangulaire, mode mean, interpolation par morceaux à partir de la taille entière, variation uniforme ±10 %, arrondi et bornage. Cas dégénérés pris en charge. Tirages reproductibles en tests via source aléatoire injectée ; UUID natifs indépendants. Ratio entier en pourcentage, arrondi à l'entier supérieur en cas de demi-entier (règle technique de départage, à documenter dans l'interface future).

## Qualification ciblée
qualification/player-generation-dev01.test.mjs : ratio et refus, 1000 joueurs en mémoire, champs et profils, échantillon statistique reproductible, morphologie dégénérée, restrictions graphiques natives et échec contrôlé. La CI nouvelle ne rejoue pas POR01–06.

## Limites
- CA09–36 : tests moteur, destinations de test fournies par adaptateur SELECT ; pas de PostgreSQL réel ni horodatages vérifiés à ce stade.
- CA37 : branche positive présente via service natif et validation production, non démontrable sur les catalogues actuels (aucun homologué). CA38–41 : campagne native ciblée et échec injecté. CA42 : préparation non mutante uniquement ; association réelle différée.
- Aucun profil nain. Pas de persistance de candidat. Le service existant est appelé une fois par sexe pour le catalogue et, si homologué, par joueur pour la génération/validation ; débit de cette branche non qualifié.
- GEN-DEV02 : interface, persistance atomique, contrôle de révision au commit, idempotence durable et autorisations de route non commencés. Les UUID et l'empreinte préparés ne constituent pas une preuve d'idempotence.
- GEN-DEV03, POR07/POR08 non engagés. Aucun changement de schéma, main ou Jira.

## CI 49633168265 — constat et correction
Commit b9093877aa21a0479c3e8bca89d8f73f51a49e15 ; job 152859528591, échec, quatre sous-tests réussis. Le cinquième obtient PORTRAIT_GENERATOR_UNAVAILABLE pour les deux sexes au lieu de NOT_HOMOLOGATED et CATALOGUE_UNAVAILABLE. Le service masque stderr Python ; le log ne démontre pas directement l'exception racine. Inspection : studio_generation importe Composer qui importe psutil ; la CI installe requirements-contracts.txt sans psutil, contrairement aux qualifications POR06 et au runtime portable (7.0.0). Correction limitée au workflow : ajouter psutil==7.0.0, vérifier explicitement l'import natif (traceback visible en cas d'échec), exécuter uniquement le cinquième sous-test. Aucun changement de moteur, d'assertions ou de seuils. Les quatre sous-tests acquis ne sont pas rejoués.

## Matrice CA09–42 (preuve initiale, avant correctif)
A = acquis dans le périmètre moteur testé ; P = partiel ; O = ouvert/conditionnel. A ne vaut pas recette applicative ou production.
| Critère | Statut | Preuve / réserve |
|---|---|---|
| GEN-CA09 | A | Appartenance prénom humain H/F sur 1000 tirages. |
| GEN-CA10 | A | Appartenance nom humain sur 1000 tirages. |
| GEN-CA11 | P | Aucun filtre d'homonymes dans le code ; collision intentionnelle non testée. |
| GEN-CA12 | A | 1000 UUID distincts en mémoire. |
| GEN-CA13 | A | Âges entiers 20–25. |
| GEN-CA14 | A | 6 classes d'âge, échantillon reproductible 1000, seuils préétablis. |
| GEN-CA15 | A | Bornes humaines H/F vérifiées sur 1000 tirages. |
| GEN-CA16 | A | 20000 tirages symétriques, concentration centrale et moyenne. |
| GEN-CA17 | P | Interpolation au mode et cas dégénéré testés ; segments hors mode non isolés. |
| GEN-CA18 | P | Variation supérieure au mode vérifiée après arrondi ; amplitude complète avant bornage non mesurée. |
| GEN-CA19 | A | Bornes de poids humaines H/F. |
| GEN-CA20 | P | Trois destinations simulées, fréquence et appartenance vérifiées ; référentiel SQL réel non testé. |
| GEN-CA21 | P | Profil humain lineman explicite, autres profils orques/elfes valeurs vérifiées ; identité de tous les profils non assertée. |
| GEN-CA22 | P | MA exact humain lineman et 8 profils orques/elfes ; autres profils humains non couverts. |
| GEN-CA23 | P | ST : même couverture. |
| GEN-CA24 | P | AG : même couverture. |
| GEN-CA25 | P | AV : même couverture. |
| GEN-CA26 | P | Compétences : même couverture. |
| GEN-CA27 | P | Coût : même couverture. |
| GEN-CA28 | A | Valeurs invariantes sur 1000 humains des deux sexes et profils orques/elfes testés. |
| GEN-CA29 | A | Poste inconnu et nain refusés. |
| GEN-CA30 | A | Actif, standard, sans équipe. |
| GEN-CA31 | A | Moral 100. |
| GEN-CA32 | A | Salaire, surnom, blessure NULL. |
| GEN-CA33 | A | XP, réputation, fatigue, séquelles à zéro. |
| GEN-CA34 | A | Dix compteurs à zéro. |
| GEN-CA35 | A | Capitaine false. |
| GEN-CA36 | P | 42 valeurs comparées aux 44 colonnes ; horodatages et contraintes SQL réelles différés. |
| GEN-CA37 | O | Aucun catalogue homologué, branche positive non démontrable. |
| GEN-CA38 | P | Configurations NULL ; refus natif spécifique non démontré (runtime indisponible). |
| GEN-CA39 | P | Lot de deux créé en mémoire malgré indisponibilité ; diagnostic catalogue absent non démontré. |
| GEN-CA40 | P | Indisponibilité observée et diagnostic générique ; injection d'erreur après assertion échouée non exécutée. |
| GEN-CA41 | P | Aucune configuration substituée dans le lot ; chemin natif non qualifié. |
| GEN-CA42 | O | Test de préparation différée non atteint ; association réelle hors moteur. |

Les preuves A sont limitées aux cas exécutés ; pas de recette exhaustive des catalogues, des distributions ou des 12 profils. GEN-DEV01 reste ouvert jusqu'au verdict du correctif. GEN-DEV02 non commencé ; aucune écriture PostgreSQL, aucune modification main ou Jira, POR07/POR08 suspendus.

## CI 49634043774 — correctif validé
Commit 5a778cd1db74da23a31532b8e5ab6a59586b0c26, job 152862713757, SUCCESS. Installation psutil==7.0.0, import studio_generation, vérification syntaxique et unique sous-test "native production portrait restrictions and deferred patch" réussis (pass 1, fail 0). Les quatre sous-tests précédents sont conservés sans rejeu. Aucun défaut nouveau constaté ; aucun changement de code nécessaire.

### Actualisation de la matrice
Les statuts CA09–36 du tableau initial restent inchangés. Pour CA37–42, le verdict suivant remplace le verdict initial :
| Critère | Statut | Preuve / réserve |
|---|---|---|
| GEN-CA37 | O | Aucun catalogue homologué ; cas positif dépendant de l'homologation. |
| GEN-CA38 | A | Refus NOT_HOMOLOGATED natif et configuration NULL. |
| GEN-CA39 | A | CATALOGUE_UNAVAILABLE natif, lot conservé en mémoire. |
| GEN-CA40 | A | Erreur injectée, diagnostic PORTRAIT_GENERATOR_UNAVAILABLE, configuration NULL. |
| GEN-CA41 | A | Absence de substitution dans le lot mixte natif. |
| GEN-CA42 | P | Préparation différée sans mutation réussie ; association réelle individuelle/par lot reportée. |

Bilan des 34 critères : 19 acquis ciblés, 14 partiels, 1 ouvert. Les preuves A ne valent pas recette exhaustive ni production.

### Seules preuves complémentaires proposées avant clôture moteur
Une campagne additive ciblée, sans relancer les cinq sous-tests acquis :
1. CA11 : forcer des homonymes, vérifier UUID distincts et absence de rejet.
2. CA17–18 : valeurs déterministes hors mode sur les deux segments, variation aux deux extrêmes et bornage ; vérifier également les bornes dégénérées pertinentes non couvertes.
3. CA21–27 : trois profils humains non couverts, vérifier également les identifiants race/poste/profil des autres combinaisons par cas ciblés (sans répéter les assertions sportives déjà acquises).
Ces compléments sont des lacunes de preuve, non des défauts de code observés. CA20 et CA36 : validation des destinations et horodatages/contraintes PostgreSQL réels reportée aux lots d'intégration. CA37 : homologation graphique externe ; CA42 : persistance différée reportée à l'intégration. Pas de profil nain disponible. Aucun nouveau test lancé dans cette vérification ; aucune modification de main/Jira, aucun GEN-DEV02, POR07/POR08 suspendus.

## Campagne complémentaire P01–P03 — publiée, verdict CI attendu
Nouveau fichier `qualification/player-generation-dev01-residual.test.mjs`, workflow isolé `player-generation-dev01-residual.yml`. Aucun changement du moteur, du référentiel fonctionnel, des cinq tests acquis ni de leur workflow. Aucun appel graphique natif ni accès PostgreSQL réel dans cette campagne : adaptateurs locaux en mémoire, exclusivement pour isoler les preuves demandées.

| Preuve | Critères | Assertions nouvelles |
|---|---|---|
| P01 | CA11 | Deux homonymes forcés, mêmes noms et prénoms de référence, UUID v4 distincts. |
| P02 | CA17–18 | Deux segments hors mode, valeurs numériques attendues aux variations basse, centrale et haute (limite haute approchée), bornage aux deux extrêmes, mode aux bornes et taille constante. |
| P03 | CA21–27 | Identifiants exacts des 12 combinaisons, valeurs sportives des trois profils humains jusque-là non testés, deux sexes. |

Tous les acquis ciblés sont conservés sans rejeu. Rectification arithmétique du bilan précédent, sans changement de verdict individuel : la matrice initiale comptait 16 A, 16 P, 2 O ; après le correctif graphique elle compte 20 A, 13 P, 1 O (et non 19/14/1). Les dix critères visés restent partiels jusqu'au verdict. Si P01–P03 réussissent : 30 A, 3 P (CA20, CA36, CA42), 1 O (CA37).

Dépendances isolées : CA20 destinations PostgreSQL réelles ; CA36 horodatages et contraintes SQL réelles ; CA37 catalogue homologué absent ; CA42 association différée réelle. Aucun GEN-DEV02, POR07/POR08, main ou Jira.

## Clôture GEN-DEV01 — CI 49635842143
Commit 7342d7b35872c3a458d5ac2a919505434ebe7232, job 152869137524, SUCCESS le 15 décembre 2026 à 20:09 UTC. P01, P02 et P03 réussis (3 pass, 0 fail, 0 skipped). Aucun défaut constaté, aucune correction du moteur, aucun rejeu des cinq tests acquis. Bilan cumulé : huit sous-tests réussis.

### Matrice finale CA09–42
Les verdicts ci-dessous remplacent les bilans intermédiaires sans effacer leurs preuves. A = acquis dans le périmètre moteur testé ; P = partiel, intégration restante ; O = ouvert, dépendance externe.
| Critère | Statut | Preuve / réserve |
|---|---|---|
| GEN-CA09 | A | Appartenance prénom humain H/F, 1000 tirages. |
| GEN-CA10 | A | Appartenance nom humain, 1000 tirages. |
| GEN-CA11 | A | P01 : homonymes forcés, deux UUID v4 distincts. |
| GEN-CA12 | A | 1000 UUID distincts en mémoire. |
| GEN-CA13 | A | Âges entiers 20–25. |
| GEN-CA14 | A | Six classes d'âge, échantillon reproductible. |
| GEN-CA15 | A | Bornes humaines H/F. |
| GEN-CA16 | A | Distribution triangulaire sur 20000 tirages symétriques. |
| GEN-CA17 | A | P02 : deux segments, mode aux bornes et taille constante. |
| GEN-CA18 | A | P02 : variations basse, centrale et haute approchée, avant bornage pour les cas intérieurs. |
| GEN-CA19 | A | Bornage vérifié, complété par P02 aux extrêmes. |
| GEN-CA20 | P | Tirage sur destinations simulées ; destinations SQL réelles à qualifier. |
| GEN-CA21 | A | P03 : identité race/poste/profil des douze combinaisons. |
| GEN-CA22 | A | MA : couverture des douze profils par cumul des tests initiaux et P03. |
| GEN-CA23 | A | ST : couverture des douze profils par cumul des tests initiaux et P03. |
| GEN-CA24 | A | AG : couverture des douze profils par cumul des tests initiaux et P03. |
| GEN-CA25 | A | AV : couverture des douze profils par cumul des tests initiaux et P03. |
| GEN-CA26 | A | Compétences : couverture des douze profils par cumul des tests initiaux et P03. |
| GEN-CA27 | A | Coût : couverture des douze profils par cumul des tests initiaux et P03. |
| GEN-CA28 | A | Valeurs sportives invariantes dans les cas moteur testés. |
| GEN-CA29 | A | Poste inconnu et nain refusés. |
| GEN-CA30 | A | Actif, standard, sans équipe. |
| GEN-CA31 | A | Moral 100. |
| GEN-CA32 | A | Salaire, surnom, blessure NULL. |
| GEN-CA33 | A | XP, réputation, fatigue, séquelles à zéro. |
| GEN-CA34 | A | Dix compteurs à zéro. |
| GEN-CA35 | A | Capitaine false. |
| GEN-CA36 | P | 42 valeurs hors horodatages ; insertion SQL, contraintes et horodatages réels à qualifier. |
| GEN-CA37 | O | Aucun catalogue homologué ; cas positif dépendant de l'homologation. |
| GEN-CA38 | A | Refus natif NOT_HOMOLOGATED, configuration NULL. |
| GEN-CA39 | A | CATALOGUE_UNAVAILABLE natif, lot conservé en mémoire. |
| GEN-CA40 | A | Erreur injectée et diagnostic, configuration NULL. |
| GEN-CA41 | A | Absence de substitution dans le lot mixte natif. |
| GEN-CA42 | P | Préparation différée non mutante ; association réelle à qualifier. |

Total : 30 A, 3 P, 1 O, soit 34 critères. Les acquis demeurent circonscrits aux cas testés. Aucun verdict global de production ou d'intégration PostgreSQL n'est revendiqué. Les profils sportifs nains restent absents. POR07/POR08 restent suspendus.

GEN-DEV01 est clôturé sur ce périmètre moteur. GEN-DEV02 non commencé ; voir [transmission](transmission-gen-dev02.md). Aucun changement du référentiel fonctionnel, du moteur, des tests ou des workflows dans le commit de clôture. Aucun nouveau test lancé, aucun rejeu, aucune modification main ou Jira.
