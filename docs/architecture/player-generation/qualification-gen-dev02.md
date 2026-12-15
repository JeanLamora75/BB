# GEN-DEV02 — Interface et persistance

Implémentation publiée ; preuves serveur, PostgreSQL et Chromium acquises dans leur périmètre testé. GEN-DEV02 reste ouvert pour CA47, CA48 et CA49. GEN-DEV01 et ses huit groupes de tests préservés, aucune modification du moteur.

- Formulaire modal Data Studio, catalogue réel, postes compatibles, quantité, ratio et confirmation de l'arrondi ; prévisualisation des 42 valeurs hors horodatages.
- Routes POST locales protégées par le jeton administratif existant ; brouillon serveur unique en mémoire, annulation et nouveau tirage explicites.
- Reçu signé lié au lot, UUID et empreinte de 42 valeurs ; verrou consultatif PostgreSQL par lot, transaction atomique, vérification des lignes existantes sur répétition. Aucun changement de schéma.
- Limite : reçu signé avec secret de session ; après redémarrage, ancien reçu refusé, pas de récupération causale intersession. Les UUID empêchent la réinsertion du même lot ; la reprise d'un lot après redémarrage et modifications ultérieures des joueurs n'est pas démontrée. CA47 reste à qualifier précisément.
- Révision : destinations verrouillées pendant transaction, instantané des fichiers relu avant et après insertions. Modification externe des fichiers entre dernière lecture et COMMIT non exclue ; CA48 à qualifier avec cette limite.
- Aucun catalogue homologué, aucune persistance de candidat. CA37 et CA42 préservés.
- CI ciblée : PostgreSQL 18 et Chromium, CA01–08, CA43–49, CA20 et CA36. Fixtures géographiques SQL isolées ; rôle propriétaire de qualification, qualification des droits applicatifs réels restant à compléter. Aucun verdict technique avant exécution.
- GEN-DEV03/CA50 non commencés ; aucun rejeu historique, aucune modification main ou Jira.

## Vérification exclusivement CI 49638738480

Commit d6bc024572e445b0b4b6f736b8020c34e3de7cfa ; job 152879471720. Lors de deux consultations dans cette étape, exécution toujours en cours. Initialisation des conteneurs, checkout, Node.js, Python et installation PNPM réussis ; installation des dépendances Python et Chromium non encore confirmée lors de la lecture des étapes. Aucun résultat de recette GEN-DEV02 disponible, aucun défaut d'exécution constaté. Ne pas assimiler la réussite des prérequis à la qualification des critères.

### Matrice des 17 critères (verdict en attente)
| Critère | Preuve attendue / limite |
|---|---|
| GEN-CA01 | Catalogue réel et liste des races dans Chromium. |
| GEN-CA02 | Filtrage des postes et refus de la race naine sans profil. |
| GEN-CA03 | Quantité valide, lot prévisualisé. |
| GEN-CA04 | Refus de 0, -1, 1,5, 1001. |
| GEN-CA05 | Lot exclusivement masculin. |
| GEN-CA06 | Lot exclusivement féminin. |
| GEN-CA07 | Effectifs exacts du lot mixte. |
| GEN-CA08 | Refus sans confirmation de l'arrondi ; contrôle Chromium. |
| GEN-CA20 | Destinations SQL isolées, appartenance et révision ; couverture de la carte réelle et absence de restriction raciale à préciser. |
| GEN-CA36 | Comparaison des 42 valeurs et des deux horodatages natifs ; contraintes via erreur injectée. |
| GEN-CA43 | Nombre de lignes inchangé après prévisualisation. |
| GEN-CA44 | Annulation et remplacement du brouillon sans insertion. |
| GEN-CA45 | Comparaison exacte UUID et valeurs prévisualisées/persistées. |
| GEN-CA46 | Échec forcé sur le deuxième joueur, rollback total. |
| GEN-CA47 | Répétition du reçu dans la même session ; réserves ci-dessous. |
| GEN-CA48 | Refus après ajout d'une destination ; réserves ci-dessous. |
| GEN-CA49 | Jeton absent, origine interdite, reçu altéré et ligne préexistante intacte ; réserves ci-dessous. |

### Réserves techniques approfondies (analyse du code, non résultats CI)
- CA47 : les UUID et la transaction protègent le lot contre les doubles insertions ; la signature HMAC dépend d'un secret aléatoire du processus. Un ancien reçu est inutilisable après redémarrage. Le rapprochement repose en outre sur l'empreinte des valeurs actuelles des joueurs, qui peuvent légitimement évoluer après création. Une preuve de reprise causale durable nécessite un état de confirmation indépendant des fiches modifiables, lié au lot et enregistré atomiquement, avec authentification et récupération après interruption. Démontrer les confirmations concurrentes, la perte effective de réponse après COMMIT, le redémarrage et la reprise après modification légitime d'un joueur. La répétition séquentielle du même reçu ne suffit pas.
- CA48 : verrou SHARE sur destinations pendant la transaction et double lecture de l'instantané. Les référentiels JSON ne participent pas à la transaction PostgreSQL ; une modification externe après le dernier contrôle et avant COMMIT reste possible. Qualifier les changements des référentiels sportifs, noms et morphologies ainsi que la concurrence sur les destinations ; définir un mécanisme de coordination des écritures de référentiels et de la confirmation, ou circonscrire explicitement les modifications externes non couvertes. Aucun verrouillage supplémentaire implémenté dans cette étape.
- CA49 : contrôles HTTP de jeton, origine et intégrité du reçu présents. La campagne utilise bb_owner et non les droits minimaux bb_app/bb_test. Qualifier les quatre routes sans jeton et avec jeton invalide, les accès avec rôle applicatif natif autorisé, les opérations interdites à ce rôle et l'intégrité des joueurs préexistants. La preuve du propriétaire de qualification ne suffit pas à démontrer les permissions de production.

Les 30 acquis GEN-DEV01 et huit groupes de tests préservés ; 17 critères GEN-DEV02 en attente (CA20 et CA36 conservent leurs preuves moteur partielles), CA37 et CA42 inchangés, CA50 hors périmètre. Aucun changement de code ni de workflow, aucun test supplémentaire ni rejeu historique, aucun GEN-DEV03, aucune modification main ou Jira.

## Verdict final CI 49638738480

Commit d6bc024572e445b0b4b6f736b8020c34e3de7cfa, job 152879471720, FAILURE. Deux preuves réussies : catalogue/ratio/annulation/nouveau tirage/révision destination ; PostgreSQL 44 champs/rollback/rejeu/autorisations/ligne existante. Chromium échoue ligne 11 : Race, locator exact introuvable (et non valeur différente). Hypothèse ciblée : nom accessible du select implicite instable avec options ; attribution explicite aria-label aux contrôles. Attente du dialogue et du catalogue, attente explicite de disparition de l'ancien UUID lors du nouveau tirage pour éliminer une course dans le test. Aucune modification du moteur ou de la persistance. CI correctrice limitée à Chromium et contrôle final de ses deux insertions ; les preuves API déjà réussies ne sont pas rejouées. Le test original reste accessible au commit de preuve.

### Matrice consolidée (17)
A = acquis ciblé ; P = partiel. Aucun statut de production.
| Critère | Statut | Preuve / réserve |
|---|---|---|
| GEN-CA01 | P | Catalogue serveur 4 races ; affichage Chromium non démontré. |
| GEN-CA02 | P | Nain refusé côté serveur ; filtre visuel à prouver. |
| GEN-CA03 | P | Quantité valide serveur ; saisie navigateur à prouver. |
| GEN-CA04 | A | Refus serveur des 4 quantités invalides. |
| GEN-CA05 | A | Lot masculin exclusif. |
| GEN-CA06 | A | Lot féminin exclusif. |
| GEN-CA07 | A | 4 hommes sur 7 après validation. |
| GEN-CA08 | P | Refus serveur sans confirmation ; contrôle navigateur à prouver. |
| GEN-CA20 | A | Destinations SQL réelles de qualification, appartenance et tirage sans filtre racial dans le moteur ; pas la carte de production. |
| GEN-CA36 | A | 44 champs, horodatages natifs et contrainte forcée en PostgreSQL 18.7. |
| GEN-CA43 | A | Prévisualisation sans insertion. |
| GEN-CA44 | A | Annulation et remplacement sans insertion côté serveur. |
| GEN-CA45 | A | Comparaison exacte UUID et 42 valeurs SQL. |
| GEN-CA46 | A | Rollback du lot sur échec du deuxième INSERT. |
| GEN-CA47 | P | Répétition séquentielle du reçu réussie ; concurrence, réponse perdue réelle, redémarrage et évolution des fiches restent à prouver. |
| GEN-CA48 | P | Refus après ajout destination réussi ; révisions JSON et coordination concurrente restantes. |
| GEN-CA49 | P | Jeton absent, origine interdite, reçu altéré et ligne préexistante intacte ; rôle applicatif minimal et autres routes à qualifier. |

Total 10 A, 7 P. Cumul global 40 acquis ciblés sur 50, 7 partiels GEN-DEV02, CA42 partiel, CA37 et CA50 ouverts. Les huit groupes GEN-DEV01 et 30 acquis restent inchangés. Les erreurs SQL target/metric de l'aperçu général sont hors périmètre, aucune modification. GEN-DEV03 non commencé.

## CI 49639550690 — Chromium réussi
Commit 0c1566d9560de1fc701f9573aa30c3b27d1db24a, job 152882419032, SUCCESS le 15 décembre 2026 à 20:28 UTC. Les deux marqueurs PASS sont « GEN02 Chromium compatible posts, explicit rounding, redraw and confirmation » et « GEN02 browser-only persisted count and sentinel ». Le workflow ciblé a exécuté le parcours navigateur, confirmé deux insertions et préservé le joueur sentinelle. Aucun défaut nouveau constaté. Aucun correctif supplémentaire, aucun rejeu des groupes serveur/PostgreSQL précédemment acquis.

### Matrice consolidée (17 critères)
A = acquis ciblé, P = partiel. Les preuves sont cumulatives, circonscrites aux scénarios effectivement exécutés.
| Critère | Statut | Preuve |
|---|---|---|
| GEN-CA01 | A | Catalogue serveur de quatre races, sélecteur Chromium et sélection humaine/naine. |
| GEN-CA02 | A | Nain refusé côté serveur, prévisualisation désactivée pour nain dans Chromium, parcours humain valide. |
| GEN-CA03 | A | Quantité valide côté serveur et saisie Chromium de 2 et 3. |
| GEN-CA04 | A | Quatre quantités invalides refusées par le serveur. |
| GEN-CA05 | A | Lot exclusivement masculin. |
| GEN-CA06 | A | Lot exclusivement féminin. |
| GEN-CA07 | A | Effectifs exacts 4/7. |
| GEN-CA08 | A | Refus serveur sans confirmation, case d'arrondi exigée dans Chromium. |
| GEN-CA20 | A | Destinations PostgreSQL réelles de qualification ; pas une recette de la carte de production. |
| GEN-CA36 | A | 44 champs et horodatages natifs, contrainte SQL forcée. |
| GEN-CA43 | A | Prévisualisation sans insertion. |
| GEN-CA44 | A | Annulation/remplacement côté serveur, nouveau tirage Chromium. |
| GEN-CA45 | A | UUID et 42 valeurs SQL identiques au lot prévisualisé. |
| GEN-CA46 | A | Rollback complet sur le deuxième INSERT. |
| GEN-CA47 | P | Répétition séquentielle du reçu acquise ; reprise causale durable restante. |
| GEN-CA48 | P | Refus de la révision destination acquise ; coordination JSON et concurrence restantes. |
| GEN-CA49 | P | Refus HTTP testés et sentinelle intacte ; rôle applicatif minimal et couverture des quatre routes restantes. |

14 A, 3 P. Global : 44 A, 4 P (CA42, CA47–49), 2 O (CA37, CA50), soit 50. Les 30 acquis GEN-DEV01 et huit groupes de tests restent préservés.

### Seules preuves résiduelles GEN-DEV02
- R47 : preuve de confirmation durable indépendante des valeurs modifiables des joueurs et du secret éphémère, atomique avec les insertions. Qualifier confirmation concurrente, perte effective de réponse après COMMIT, reprise après redémarrage avec session authentifiée, reprise après modification légitime, rollback sans preuve de succès et absence de doublons. Une nouvelle preuve de persistance peut nécessiter un registre distinct et une migration autorisée ; aucune modification des 44 champs n'est présupposée.
- R48 : qualifier refus après modification des noms, profils sportifs et morphologie entre aperçu et confirmation, concurrence géographique et coordination des modifications via les services natifs jusqu'au COMMIT. Documenter explicitement la frontière de confiance des modifications directes externes aux services ; ne pas prétendre qu'un verrou PostgreSQL couvre les fichiers JSON.
- R49 : qualifier les quatre routes avec jeton absent/invalide, origine étrangère, reçu altéré et session autorisée ; exécuter les parcours nécessaires avec rôle PostgreSQL applicatif natif de qualification (bb_test), vérifier les opérations interdites et la préservation des fiches existantes. Ne pas étendre les privilèges sans justification. Les preuves en bb_owner restent acquises mais ne valent pas preuve des droits minimaux.

Ces trois réserves demandent un travail ciblé ultérieur ; aucune solution architecturale n'est publiée dans ce commit documentaire. CA37 (homologation), CA42 (association différée réelle) et CA50 (GEN-DEV03) demeurent hors périmètre de cette étape. Aucun nouveau test lancé, aucune modification du moteur, de l'interface, des workflows, de main ou Jira. POR07/POR08 suspendus.

## Implémentation résiduelle R47–R49 (verdict attendu)
- Migration isolée `data/schema/player-generation-receipts-v1.sql` : table append-only pour le rôle applicatif, UUID de lot, empreinte du reçu aléatoire, digest, UUID des joueurs et horodatage. Aucune modification de players. Appliquer en tant que bb_owner sur bb_test puis bb uniquement après sauvegarde restaurable, vérification du cluster et GO explicite ; pas d'application automatique sur bases réelles. Le lanceur reconnaît exclusivement cette table supplémentaire avec contrôle propriétaire/type, noms des colonnes et droits. Inspection détaillée du contrat SQL et migration portable restent à qualifier ; absence de registre signalée au lanceur, confirmation échoue sans insertion. 
- Confirmation : registre et joueurs dans la même transaction, verrou consultatif par lot, reçu indépendant du secret éphémère et des valeurs modifiables des joueurs. Reçu brut conservé dans sessionStorage uniquement lors de confirmation incertaine ; reprise explicite dans le même onglet après rechargement. Pas de récupération d'un aperçu non confirmé après redémarrage ni de récupération si le reçu est perdu. Session administrative locale toujours requise.
- Coordination : file process-wide commune avec l'écriture native races jusqu'au COMMIT ; verrou SHARE destinations ; double lecture des instantanés. Les modifications directes externes aux services et les processus multiples non coordonnés ne sont pas protégés par cette file ; noms et profils sont des fichiers sans éditeur natif identifié. Frontière de confiance : déploiement mono-processus, modifications de fichiers externes interdites pendant confirmation. 
- Campagne unique R47-P01–P05, R48-P01–P04, R49-P01–P03, PostgreSQL 18 et rôle bb_test effectif. P02 jette le corps de réponse après réception des en-têtes (pas une coupure réseau avant en-têtes). P04 vérifie les verrous natifs séparément, pas un scénario complet de concurrence jusqu'au COMMIT. Qualification de la reprise navigateur et du lanceur réel non revendiquée. Le workflow historique passe en déclenchement manuel pour empêcher son rejeu automatique.
- 44 acquis préservés ; aucun verdict R47–49 avant CI. CA37, CA42 et CA50 inchangés. Aucun GEN-DEV03, main ou Jira.
