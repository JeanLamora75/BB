# GEN-DEV01 — Moteur de génération

Statut : implémentation publiée, qualification moteur partielle (4/5), correctif CI ciblé à vérifier. Référentiel fonctionnel inchangé (38 décisions, 50 critères, 44 champs, 8 stories, 3 lots, 4 campagnes).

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
