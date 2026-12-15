# GEN-DEV02 — Interface et persistance

**Clôture technique GEN-DEV02 dans le périmètre natif qualifié sous Linux : 17/17 critères acquis.** Campagnes R47–R49 (12/12) et RES01–03 (3/3) réussies. Qualification technique portable Windows WIN01–05 réussie (5/5) dans le périmètre des noyaux natifs et de la restauration de qualification ; aucun déploiement réel autorisé. GEN-DEV01 et ses huit groupes de tests préservés, aucune modification du moteur. Les descriptions initiales ci-dessous sont historiques ; le verdict final en fin de document fait autorité.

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

## CI 49641566817 — verdict R47–R49
Commit cfde1e649e3d4ce6f5e03b9227e1162f9563c1ee, job 152889592931, SUCCESS le 15 décembre 2026 à 20:37 UTC. Les douze marqueurs PASS sont présents ; les cinq erreurs PostgreSQL permission denied sont les refus attendus. Aucun défaut nouveau constaté dans la campagne, aucune correction de code et aucun rejeu historique.

| Preuve | Verdict | Portée exacte |
|---|---|---|
| R47-P01 | A | Deux confirmations concurrentes, une seule insertion du lot et un seul reçu. |
| R47-P02 | A ciblé | Corps de réponse abandonné après réception des en-têtes HTTP et COMMIT ; pas une coupure avant en-têtes. |
| R47-P03 | A ciblé | Arrêt et recréation du serveur Data Studio dans le même processus Node, nouveau jeton, ancien reçu reconnu via PostgreSQL ; pas un redémarrage OS/processus complet. |
| R47-P04 | A | Reçu reconnu après modification légitime du surnom. |
| R47-P05 | A | Échec forcé du deuxième INSERT : aucun joueur ni reçu supplémentaire. |
| R48-P01 | A | Modification du catalogue des noms refusée avant confirmation. |
| R48-P02 | A | Modification du coût du profil sportif refusée. |
| R48-P03 | A | Modification morphologique refusée. |
| R48-P04 | A ciblé | File native et verrou SHARE destinations vérifiés séparément ; pas une concurrence réelle avec confirmation jusqu'au COMMIT. |
| R49-P01 | A | Quatre routes : jeton absent/invalide, origine étrangère ; reçu altéré refusé. |
| R49-P02 | A | Exécution sous bb_test effectif, connexion distincte du propriétaire. |
| R49-P03 | A | DELETE/TRUNCATE players et UPDATE/DELETE/TRUNCATE registre refusés ; sentinelle intacte. |

### Matrice actualisée
Les 14 acquis précédents GEN-DEV02 (CA01–08, CA20, CA36, CA43–46) et les 30 acquis GEN-DEV01 sont préservés.
- CA47 : P — mécanisme durable côté serveur acquis dans les cas exécutés ; reprise navigateur après perte effective de réponse et nouveau processus à démontrer.
- CA48 : P — refus des instantanés obsolètes et verrous séparés acquis ; coordination intégrée jusqu'au COMMIT à démontrer.
- CA49 : A ciblé — rôle applicatif bb_test effectif et protections HTTP/SQL démontrés. Ne vaut pas homologation des permissions du déploiement réel bb_app ni certification de la migration portable.

GEN-DEV02 : 15 A, 2 P sur 17. Global : 45 A, 3 P (CA42, CA47, CA48), 2 O (CA37, CA50), sur 50. CA37, CA42 préservés. Les huit groupes de tests GEN-DEV01 restent acquis.

### Trois preuves résiduelles distinctes
- RES01 (CA47) : Chromium réel, interruption de livraison de la réponse avant en-têtes visibles du navigateur après COMMIT vérifié ; nouveau processus Data Studio, nouvelle session authentifiée dans le même onglet et récupération par sessionStorage ; confirmer les mêmes UUID sans doublon et effacement du reçu local uniquement après résultat reconnu. Refus d'un reçu falsifié ou absent ; expliciter le cas reçu perdu / aperçu non confirmé expiré. Ne pas rejouer P01–P05 isolément.
- RES02 (CA48) : concurrence orchestrée pendant une véritable confirmation, avec barrières déterministes avant COMMIT ; écriture native de morphologie et écriture SQL de destination sur connexions distinctes bloquées jusqu'à fin de transaction, puis libérées ; changement préalable rejeté sans insertion ni reçu. La file JS est mono-processus ; les fichiers modifiés directement ou par des processus externes ne sont pas protégés par cette coordination, ne pas annoncer une atomicité inter-systèmes. Préserver la frontière de confiance documentée.
- RES03 (migration et périmètre de déploiement CA49) : vérifier migration isolée via parcours portable natif sur bases de qualification, identité du cluster et sauvegarde/Go, installation sur bb_test puis bb de qualification, inventaire strict (table supplémentaire autorisée seule, types, contraintes, propriétaire, ACL, rejet de table inattendue ou registre incompatible), lancement réel après migration et refus contrôlé de confirmation en son absence. Vérifier les droits séparés bb_app/bb_test, notamment absence de privilèges croisés ; ne pas modifier players. Aucun déploiement réel autorisé. L'inspecteur actuel vérifie noms de colonnes, propriétaire/type de relation et droits mais pas le contrat complet des types et contraintes. Le script SQL isolé vérifie identité base/rôle/propriétaire et présence de players, pas lui-même l'identifiant cluster ni le Go ; ces garde-fous restent à intégrer/qualifier dans le parcours portable.

GEN-DEV02 non clôturé. Aucune nouvelle CI déclenchée ; commit uniquement documentaire. Aucune modification main/Jira, aucun GEN-DEV03, POR07/POR08 suspendus.

## Campagne complémentaire RES01–RES03
Publication ciblée, verdict CI attendu. RES01 : Chromium avec interception de la réponse confirmée hors page et abort avant livraison au fetch de la page, processus enfant Node arrêté et recréé au même port, récupération sessionStorage avec nouveau jeton, mêmes UUID et effacement après succès. RES02 : transaction réelle interrompue au seuil du COMMIT par injection de la couche db en qualification, écriture morphologique native et UPDATE SQL concurrent observé dans pg_stat_activity, puis libération. RES03 : deux bases isolées, validation du cluster, refus sans GO/identité, migration explicite, inventaire strict et contrôle des types/contraintes/ACL ; migration absente signalée par 409 sans insertion. CLI portable native avec confirmation interactive et session possédée. Les tests utilisent PostgreSQL Linux 18, pas l'exécutable portable Windows ni le lanceur complet ; la sauvegarde restaurable est une attestation explicite dans la CLI, pas une preuve de dump/restauration dans cette campagne. La qualification de ces aspects restera distincte. Aucune migration réelle. Aucun changement de players ni de moteur ; 45 acquis et 12 preuves R47–R49 préservés, pas de rejeu historique, CA37/42 préservés, GEN-DEV03 non commencé.

## Vérification CI 49644484474 — résultat provisoire
Commit c8537bec200af221561385e8c89e766e8830b2ad, job 152900029660. Deux consultations : exécution toujours en cours. Conteneurs, checkout, Node/Python et PNPM réussis lors de la lecture des étapes ; qualification RES01–03 non encore disponible. Aucun nouveau défaut constaté, aucun correctif de code ni rejeu. Les verdicts précédents restent : 45 A, 3 P (CA42, CA47, CA48), 2 O (CA37, CA50), GEN-DEV02 15 A/17. Douze preuves R47–R49 préservées.
### Dépendances distinctes du déploiement portable
Même si la campagne Linux réussit, ne pas assimiler RES03 à une qualification Windows complète : restent à démontrer l'exécution du parcours interactif sur distribution portable Windows, l'identité du cluster effectivement lancé, la sauvegarde et restauration réelles sur données isolées, le lancement natif après migration et les ACL/permissions des deux bases. Aucune migration réelle autorisée. RES01 et RES02 ne seront consolidées qu'après lecture des marqueurs de réussite et de leur portée exacte ; GEN-DEV02 non clôturé. Aucun GEN-DEV03, aucune modification main ou Jira.

## Verdict final CI 49644484474
Commit c8537bec200af221561385e8c89e766e8830b2ad, job 152900029660, FAILURE le 15 décembre 2026 à 20:52 UTC. Dépendances et syntaxe réussies. Échec avant les preuves RES01–03 : PostgreSQL refuse COPY TO avec chemin relatif du marqueur .bb-cluster-id (relative path not allowed for COPY to file). Correctif limité à la fixture CI : lecture de data_directory du serveur, chemin absolu Linux, échappement SQL, contrôle de relecture du marqueur par pg_read_file. Aucun changement de code métier ou de migration. La nouvelle campagne ciblée doit exécuter RES01–03 pour la première fois ; aucun rejeu des preuves acquises. 45 A, CA47/48 partiels, CA37/42 préservés, GEN-DEV02 non clôturé. WIN01–05 restent distincts. Aucun déploiement réel, main/Jira inchangés, GEN-DEV03 non commencé.

## Verdict CI 49645988482
Commit ecbc241f77f4318542301c76977a10881f9b3ec2, job 152905493543, FAILURE le 15 décembre 2026 à 21:00 UTC. Dépendances et syntaxe réussies ; création du marqueur par COPY avec chemin absolu réussie. Assertion de relecture ligne 35 : valeur réelle gen-final-ci suivie de LF, valeur attendue gen-final-ci ; btrim sans second argument ne retire pas LF. Correctif exclusif de la fixture : même normalisation explicite LF/CR/espace/tabulation que assertMigrationIdentity natif, sans modification de l'identité ni du code métier. Aucune preuve RES01–03 exécutée ; la nouvelle CI ciblée ne rejoue aucune preuve acquise. 45 A, CA47/48 partiels, CA37/42 préservés, GEN-DEV02 ouvert, WIN01–05 isolés. Aucun changement de players, aucun déploiement réel, main/Jira inchangés, GEN-DEV03 non commencé.

## Verdict CI 49646521118
Commit d617e92808bb0a62a2bccd7fc7436c51ab357eaa, job 152907366801, FAILURE le 15 décembre 2026 à 21:03 UTC. Dépendances et syntaxe réussies ; marqueur absolu créé et relu avec normalisation native. Échec avant RES01–03 à la ligne 38 : SQLSTATE 42701, icon_file déjà présente dans items. Vérification du schéma source : schema.sql contient déjà les sept colonnes et quatre contraintes du contrat sponsors/images ; sponsors-images-v1.sql est une migration historique non applicable à une base neuve. Correctif exclusif : retirer cette migration redondante de la liste de préparation CI ; maintenir inspectPlayers et ses contrôles natifs sans assouplissement. Aucun changement de DDL, code métier ou players. Les 45 acquis et 12 preuves R47–R49 restent préservés ; CA47/48 partiels, CA37/42 inchangés, WIN01–05 isolés, GEN-DEV02 ouvert. Aucun rejeu historique, aucun déploiement réel, main/Jira inchangés, GEN-DEV03 non commencé.

## Verdict final CI 49647182600 — clôture technique GEN-DEV02
Commit b5884bd28ebefc9feedcda217abdf2498a1bf864, job 152909731867, SUCCESS le 15 décembre 2026 à 21:07 UTC. Toutes les étapes réussies, trois marqueurs PASS vérifiés. Les correctifs successifs de la fixture (chemin absolu du marqueur, normalisation LF/CR/espace/tabulation, retrait de migration historique sponsors/images sur base neuve) sont confirmés. Aucun nouveau défaut constaté, aucun changement de code ni nouveau test nécessaire dans le périmètre qualifié.

| Preuve | Verdict | Portée exacte |
|---|---|---|
| RES01 | A | Chromium : interception de la réponse confirmée hors page puis abort avant livraison au fetch de la page ; nouveau processus Node au même port, récupération sessionStorage après rechargement, mêmes UUID, suppression du reçu après succès, compte et sentinelle vérifiés. Pas une panne matérielle ni une perte du stockage navigateur. |
| RES02 | A | Confirmation effective et barrière avant COMMIT, écriture morphologique native en attente et UPDATE destination sur connexion distincte bloqué (pg_stat_activity), compte/registre non visibles avant COMMIT, libération après transaction. Frontière mono-processus ; aucun verrou sur modifications directes externes aux services. |
| RES03 | A ciblé Linux | PostgreSQL 18 sur deux bases isolées : refus sans autorisation ou identité valide, absence de registre refusée sans insertion, migration pair, types/contraintes/propriétaire/ACL et inventaire vérifiés, table inconnue et registre altéré refusés. Pas de restauration effective ni exécution du lanceur portable Windows. |

### Matrice définitive GEN-DEV02
| Critère | Verdict final | Preuve |
|---|---|---|
| CA01 | A | Chromium, catalogue réel. |
| CA02 | A | Chromium, postes compatibles. |
| CA03 | A | Chromium, quantité valide. |
| CA04 | A | Refus serveur quantités invalides. |
| CA05 | A | Lot masculin. |
| CA06 | A | Lot féminin. |
| CA07 | A | Effectifs mixtes exacts. |
| CA08 | A | Arrondi explicite serveur/Chromium. |
| CA20 | A | Destinations PostgreSQL isolées, pas recette carte réelle. |
| CA36 | A | 44 champs natifs et contraintes. |
| CA43 | A | Aperçu sans insertion. |
| CA44 | A | Annulation et nouveau tirage. |
| CA45 | A | Lot prévisualisé et persisté identique. |
| CA46 | A | Atomicité et rollback. |
| CA47 | A | R47-P01–P05 + RES01. |
| CA48 | A | R48-P01–P04 + RES02 dans la frontière native. |
| CA49 | A | R49-P01–P03 + RES03 Linux, déploiement réel exclu. |

17 A/17 GEN-DEV02 ; 30 acquis GEN-DEV01 préservés ; total global 47 A, 1 P (CA42), 2 O (CA37, CA50), soit 50. Douze preuves R47–R49 et trois preuves complémentaires conservées. CA37 (homologation graphique) et CA42 (association différée réelle) restent inchangés. CA50/GEN-DEV03 non commencés.

### Dépendances distinctes du déploiement portable — non acquises
- WIN01 : exécution réelle de la migration CLI sur distribution portable PostgreSQL Windows isolée.
- WIN02 : vérification de l'identité du cluster portable effectivement lancé.
- WIN03 : preuve de sauvegarde restaurable par restauration effective ; l'attestation interactive seule ne suffit pas.
- WIN04 : démarrage natif complet après migration.
- WIN05 : permissions applicatives séparées bb_app/bb_test et ACL Windows dans le parcours portable.
Ces cinq preuves ne sont pas assimilées à RES03 Linux ; aucune homologation Windows ni autorisation de déploiement réel. La qualification technique native GEN-DEV02 est clôturée dans son périmètre démontré, non le déploiement portable. Aucun changement de players, aucun rejeu historique, aucun nouveau test, aucune modification main ou Jira. POR07/POR08 restent suspendus.

## Campagne portable Windows WIN01–WIN05 (verdict attendu)
Campagne unique windows-2022 GitHub-hosted, garde stricte GITHUB_ACTIONS/GEN_WIN_CI/architecture/racine neuve, distribution native EnterpriseDB 18.7-3 et SHA256 verrouillé. Réutilise prepareBinaries, prepareCluster, createPostgresRuntime, prepareDataStudio, launch et startDataStudio. WIN02 identité native authentifiée + vérification SQL du cluster. WIN03 sauvegarde custom pg_dump des deux bases isolées avant migration, restauration dans deux bases temporaires puis comparaison des fiches et des 44 champs ; pg_dump/pg_restore extraits uniquement pour la qualification depuis l'archive vérifiée, sans modifier l'extracteur natif. WIN01 migration via le même noyau d'autorisation que la CLI après restauration réelle ; refus sans GO. WIN04 redémarrage via launcher-core, préparation réelle, HTTP Studio et arrêt contrôlé. WIN05 connexions effectives bb_app/bb_test, droits append-only, refus d'accès croisé, ACL native des credentials altérée puis rétablie. Le dialogue interactif CLI et le préparateur graphique portable ne sont pas exécutés : la CI teste les noyaux natifs, pas le parcours utilisateur complet. Aucune sauvegarde de données réelles, aucun déploiement. Verdict des cinq preuves en attente ; 47 acquis, 12 R47–R49 et 3 RES préservés, GEN-DEV01/02 natifs clôturés, GEN-DEV03 non commencé, main/Jira inchangés.

## Verdict final CI 49648610413 — qualification portable Windows
Commit 6e88b3891586e89adc33e6749d2c5ec4f2b83084, job 152914864749, SUCCESS le 15 décembre 2026 à 21:13 UTC. Toutes les étapes réussies et cinq marqueurs PASS vérifiés. Aucun nouveau défaut constaté, aucune modification du code nécessaire. Le diagnostic BB-PG-012 existing file ACL not private est le refus volontaire attendu de WIN05.

| Preuve | Verdict | Portée exacte |
|---|---|---|
| WIN01 | A | Migration du registre via le noyau natif gardé, sur les deux bases isolées PostgreSQL portable Windows 18.7-3 ; refus sans Go, sauvegardes restaurées avant migration, inventaire et joueurs préservés. |
| WIN02 | A | Runtime natif : identité locale et authentifiée, UUID, identifiant système et PID vérifiés par le runtime, répertoire, port, hôte et version contrôlés. |
| WIN03 | A ciblé | pg_dump custom et pg_restore effectivement exécutés sur deux bases temporaires ; comparaison des lignes joueurs et 44 colonnes, absence du registre avant migration. Ne vaut pas certification de restauration exhaustive de toutes données métier réelles ni procédure de secours de production. |
| WIN04 | A ciblé | Arrêt puis démarrage par launcher-core, prepareDataStudio réel, HTTP /api/config et arrêt contrôlé. Pas de dialogue interactif complet launch.mjs ni préparateur graphique portable. |
| WIN05 | A | Connexions bb_app/bb_test distinctes, accès croisés et mutations interdites refusés, insertion et lecture du registre permises ; ACL credentials.json dégradée volontairement, refus natif BB-PG-012 puis restauration et revalidation. |

WIN01–05 clôturées dans le périmètre technique effectivement testé. Limites explicites : la CLI interactive de migration est représentée par son noyau natif avec autorisation CI après restauration effective ; le dialogue interactif et le préparateur graphique portable ne sont pas qualifiés. Sauvegardes sur données de qualification uniquement, comparaison ciblée des joueurs, pas d'homologation d'une sauvegarde réelle. Aucun déploiement réel autorisé. Les cinq preuves Windows ne créent pas de nouveaux critères fonctionnels : total inchangé 47 A, 1 P (CA42), 2 O (CA37, CA50), sur 50 ; GEN-DEV01 et GEN-DEV02 clôturés dans leurs périmètres, 12 preuves R47–R49 et 3 RES préservées, 44 champs players inchangés. Aucun rejeu historique, aucun nouveau test, aucune modification main ou Jira. GEN-DEV03 non commencé, POR07/POR08 suspendus.
