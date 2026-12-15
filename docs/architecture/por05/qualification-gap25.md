# GAP25 — Qualification ciblée

Statut OUVERT. Référentiel original inchangé. N01 et R26-01 à R26-05 restent clos. Aucun rejeu.

## Preuves réutilisées
- POR04 qualification.md et transmission-por05.md : CI 49383162089, commit code bef24db480acae79d63cece9527ac0cb88b376c3, C1–C6 ; limites maintenues, aucune homologation graphique.
- POR03 transmission-por04.md : CI 49341599851 / 49349845832 ; 38 PASS et deux dérogations propriétaire conservées.
- POR01/POR02 : preuves intégrées par les clôtures POR03/POR04 ; dossier direct POR02 qualification.md non trouvé sur la branche, références détaillées à retrouver par lecture ciblée ultérieure, pas de rejeu.
- POR05 CI 49390433706 : 30/30 Linux et Windows, journaux vérifiés. CI GAP26 réutilisées par ligne des matrices.

## Réserves ciblées
- R25-01 : HTTP réel trois endpoints, JSON, Content-Type, 304, confidentialité.
- R25-02 : 44 champs, preuve de schéma inchangé et lecture seule de l'adaptateur.
- R25-03 : validation native POR01, références historiques et absence de substitution à la frontière API.
- R25-04 : contextFor studio vide et réévaluation entre inspect/render ; contexte faisant autorité et snapshot cohérent.
- R25-05 : protections Node readCustom et frontière HTTP ; mutualisation POR04 et publication native réutilisées.
- R25-06 : valeurs WebP par défaut, profils réels HTTP autres que PNG128.
- R25-07 : inspect personnalisé renvoie systématiquement associated:false ; association immutable custom à corriger sans contourner l'autorisation.
- R25-08 : autorisations et confidentialité HTTP ; adapter jeu non intégré, règles métier non inventées.
- R25-09 : CA59/CA60 et D70, qualification finale et traçabilité ; sécurité D131–160/CA101–120 non déclarée close.

## Neuf exigences communes
D61/D63/D64 : partiels ; CA52 partiel. D65/D69 validés par réutilisation native et revue. D70/CA59/CA60 restent ouverts pour la clôture conjointe. Ne pas rouvrir GAP26.

Les validations matricielles sont une consolidation de preuves ciblées et de revue des composants, pas un rejeu sur le dernier HEAD. Les nouvelles campagnes ne traiteront que les écarts ci-dessus.

## R25-01 / R25-06 — qualification HTTP ciblée

Écart constaté : une exception non gérée du résolveur pouvait sortir du handler HTTP ; correction par réponse JSON 500 INTERNAL_ERROR sans détail interne, no-store et nosniff. 405 annonce GET. Aucun changement de POR04, des profils ou des politiques GAP26.

Nouvelle campagne : serveur HTTP loopback réel, fixture native POR04 préalimentée pour les 16 profils sur une configuration qualification, trois endpoints (courant, metadata, immuable procédural), dimensions/MIME, ETag SHA-256, cache, valeurs par défaut, profil rejeté, identifiant immuable inconnu, 304, confidentialité 404 et révocation. Zéro matérialisation attendue durant HTTP. Les variantes sont préparées uniquement comme fixtures, pas une nouvelle campagne de qualification POR04. Adaptateur autorisation injecté ; association immuable personnalisée réservée à R25-07. Statuts matriciels inchangés jusqu'à preuve CI.

## Verdict R25-01 / R25-06 — CI 49475634350

CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. Aucun échec ni skip. R25-01 CLÔTURÉ sur le contrat HTTP des trois endpoints procéduraux, erreurs JSON, MIME, ETag, cache et confidentialité des réponses testées. R25-06 CLÔTURÉ : 16 profils et trois valeurs par défaut confirmés par octets et métadonnées. Aucun correctif ni rejeu nécessaire.

D36/D64/D78/D79/D82 et CA03/04/31/33/34/36/64/66/67 validés. D74 et CA61 restent partiels pour le cas immuable personnalisé R25-07 ; D61/D99/CA80 restent partiels pour l'autorisation métier réelle R25-08, malgré les preuves HTTP avec adaptateur injecté. D63/CA52 restent à traiter dans R25-05. N01 et R26-01 à R26-05 inchangés. Aucun changement de code, main ou Jira.

## R25-02 / R25-03 / R25-04 — qualification ciblée

Écarts corrigés : clone du snapshot métier avant résolution ; contexte graphique copié et capturé une fois, même paquet et association entre inspection et matérialisation, refus si la projection change. Adaptateur Studio accepte une fonction serveur contextFor ; valeur par défaut intrinsèque sans équipement conservée, aucun contexte fourni par le client. Les règles métier d'équipement/couleurs et leur lecture transactionnelle ne sont pas inventées ; restent à établir pour le jeu. POR03 prepare réutilise validate_structure, archives adressées par SHA, PreparedGraphics et engine_identity. Test natif de projection valide, configuration invalide et archive absente, sans composition. Test schéma SQL identique à la base POR05 et 44 champs, SELECT seul avec double DB ; pas d'audit d'une base déployée. Le dossier POR01 qualification.md présent est intermédiaire et ne suffit pas à lui seul à établir la clôture historique. Aucune réserve GAP26 rouverte. Verdicts en attente CI.

## Verdict R25-02 / R25-03 / R25-04 — CI 49476323533

CI 49476323533, jobs 152308678167 Linux et 152308678701 Windows, 3/3 chacun, zéro échec/skip, commit 76e4befc260a4b8302cdf695e31f27f5e7758e04.

- R25-02 CLÔTURÉ dans le périmètre de préservation du schéma et de lecture seule : SQL identique, 44 colonnes, une lecture, original intact. Double DB, pas d'audit d'une base déployée.
- R25-03 PARTIEL : validation native structure/archives et conservation des références démontrées ; D30/CA25 (espèce ou genre indisponible sans substitution) restent à établir par preuve ciblée ou traçabilité native existante. D21/D22/D29 et CA21–24 validés. Le dossier POR01 intermédiaire ne constitue pas une clôture historique indépendante.
- R25-04 PARTIEL : cohérence de l'instantané D94/CA77 validée ; D04/D08/CA08/CA30 restent partiels pour le fournisseur métier réel et le changement de rendu entre demandes. Les tests de cohérence utilisent un double du pont et ne démontrent pas la sélection effective de couleurs/équipement. Aucun arbitrage de visibilité ou équipement inventé.

Aucun correctif supplémentaire requis par la CI ; aucun rejeu. N01, CA91 et toutes les réserves précédemment closes inchangés. Aucun changement de code, main ou Jira.

## D30 / CA25 / D04 / D08 / CA08 / CA30 — sources métier et preuve résiduelle

PL07.3-D50/D51 : identité permanente distincte du contexte, équipement déterminé depuis poste et équipe. EQUIPMENT-CONTRACT.md : casque et armure adoptent les deux couleurs équipe, préférence casque du manager ; mapping et défaut préférence restent à valider selon ce document. data/schema/players-v1.sql : position_id, team_id, race_id, gender, portrait_config ; data/references/positions.json : référentiel des postes. Aucun stockage des deux couleurs ni de la préférence casque identifié dans les schémas consultés. Ne pas inventer table, couleur ou défaut métier. contextFor serveur existant conservé, contexte intrinsèque Studio par défaut ; D04/D08/CA08 restent partiels jusqu'à source autorisée réelle. CA30 : test de deux projections natives avec poste issu de la fiche et couleurs injectées à titre de fixture, sans composition ni homologation. D30/CA25 : configuration de genre indisponible, refus natif et substitut contrôlé sans composition ni mutation. Verdicts en attente CI. Aucun changement applicatif, aucune réserve close rouverte.

## Verdict résiduel R25-03 / R25-04 — CI 49477416508

CI 49477416508, job Linux 152312287697 acquis et job Windows 152312288087 vérifié : 1/1 par OS, aucun échec ni skip ; commit 24db65f503dd1a7b9d1daf7c5d21241a2ac2ad35.

Preuves natives :
- Linux : d82940e303cf724fd6208b0545b19cad722ab56516706fa4a9f1d82eb5b89624 → f49616a3dcad1c8e41f51f4f978b5a720d87d77b09523a1d8f5a2efbe4f7c611 ; compositions 0.
- Windows : 42954b39af7a5d260f12d83dc5d9bfc1f91fc7a70aebf6284ac6cffaad933f5e → a536a49e39ab1e50f340ee1d722bc850108fc93f24015718bc05e9adaff4548c ; compositions 0.

D30/CA25/CA30 VALIDÉS. R25-03 CLÔTURÉ dans son périmètre : sélection exacte des catalogues, validation native, références historiques, genre indisponible sans substitution de catalogue. Le test porte sur un genre indisponible ; la règle commune POR01 sélectionne exactement le couple espèce/genre. R25-04 PARTIEL : D94/CA77 et CA30 acquis, D04/D08/CA08 restent partiels.

### Dépendance métier à transmettre
PL07.3-D50/D51 et EQUIPMENT-CONTRACT.md : identité indépendante des équipements, poste et équipe déterminants, deux couleurs équipe, préférence casque du manager. Sources établies : players.position_id, players.team_id, players.portrait_config, race_id, gender ; data/references/positions.json. À identifier ou arbitrer : stockage autoritatif des deux couleurs, stockage et portée de la préférence casque, comportement en l'absence d'équipe/préférence, lecture cohérente et autorisée de ces données. Aucun schéma de couleurs/préférence identifié dans les fichiers SQL consultés. Aucun choix métier ajouté. La preuve CA30 utilise une couleur injectée en qualification et ne démontre ni intégration métier réelle ni homologation équipement en production.

Aucune modification applicative, aucun rejeu, aucune réserve précédemment clôturée rouverte, aucun changement main/Jira. Seul le job Windows 152312288087 a été consulté lors de cette consolidation ; preuve Linux réutilisée.

## R25-05 / R25-07 — correction ciblée

R25-05 : lecture permanente bornée et vérification après lecture de l'identité, taille, dates et nombre de liens du descripteur et du chemin nommé ; limite de chemin 500 caractères reprise de l'adaptateur Studio. Protection contre traversées, liens physiques et jonctions testée ; hypothèse POR04 de stockage sous contrôle du service conservée, aucune garantie absolue contre modification simultanée par acteur local hostile.

R25-07 : inspection custom fournit seulement un candidat de reconstruction (associated reste false). Après autorisation, le résolveur accepte uniquement la source courante de la fiche, le profil exact et une empreinte de 64 hex ; encodage soumis aux quotas existants, puis comparaison stricte du renderId dérivé de la source, du profil et des octets. Aucun octet ni 304 avant cette comparaison ; aucun substitut immuable. Ancienne source non conservée : si elle change, ancien rendu 404. Métadonnées non génératrices. Pas de nouveau cache ni historique exhaustif, aucune modification de POR04 ou de N01. Tests HTTP réels avec autorisation injectée ; règles métier jeu restent R25-08. Verdicts en attente CI.

## Verdict R25-05 / R25-07 — CI 49477887825

CI 49477887825, Linux 152313843952 et Windows 152313844408, 2/2 par OS, zéro échec/skip ; commit 468f79bddbe4ecd00cc6305bd5f3b4a67636624e.

Les deux jobs rapportent renderId 22a3e78b606fad280a7095fe5d09be39360736e42d1b831b62599e4060a399af, 466 octets, 7 encodages et 0 appel au substitut. R25-05 CLÔTURÉ dans le périmètre des chemins et fichiers sous contrôle du service, avec protections POR04 C4 conservées. Les contrôles après lecture sont présents par revue de code ; la CI ne simule pas une course locale hostile. L'accès HTTP direct aux répertoires privés et les permissions de déploiement restent à qualifier au titre de la sécurité transversale R25-08/R25-09.

R25-07 CLÔTURÉ dans le périmètre de la reconstruction exacte depuis la source permanente courante autorisée : profil/identifiant/source différents refusés, 304 uniquement après autorisation et comparaison, métadonnées non génératrices, aucun substitut immuable. Adaptateur d'autorisation injecté ; la politique métier réelle reste R25-08. Séparation d'espace custom-v1 par construction, pas preuve d'impossibilité mathématique de collision.

D63/D74/D98/D136/D143/D144/D149 et CA52/61/79/104/111/115 validés ; D137/CA105 partiels en attendant R25-08. R25-04 inchangé. Aucun correctif supplémentaire, aucun rejeu, aucune réserve précédemment clôturée rouverte, aucun changement de code/main/Jira.

## R25-08 — sécurité résiduelle

Source réelle identifiée : scripts/data-studio/server.mjs, session locale token 256 bits et comparaison timingSafeEqual, écoute loopback et contrôle Host/Origin ; por05-studio réutilise matches et identité administrative locale. Ne pas assimiler cette identité aux managers du jeu. Aucun fournisseur métier de visibilité, identité de manager, propriété/consultation adversaire ou révocation métier identifié dans les fichiers ciblés ; D134/CA102 restent bloqués, D61/D131/D133/D137/CA103/CA105/CA107 à distinguer du périmètre administratif. Appels internes passent par le contrat d'authentification/autorisation injecté ; aucune habilitation de jeu inventée.

Écart corrigé : décodeur Sharp peut ne lire que la première image APNG ; contrôle explicite des marqueurs d'animation PNG et WebP avant encodage, en complément des métadonnées et limites existantes. Tests ciblés nouveaux : serveur Data Studio réel (DB double) avec token émis, refus sans token, origine étrangère et accès direct aux répertoires graphiques ; seuils quotas 600/120/60/4 et accès valide sous saturation ; limite 20 Mio/4096, animation et suppression EXIF. Preuves de révocation injectée, ETag, MIME, confidentialité, chemins, association et journaux réutilisées des CI 49475634350, 49477887825, 49390433706, 49472345299, 49472556846. Aucun rejeu historique. ACL Windows et privilèges du déploiement réel non établis ; D150/CA120 restent partiels. Verdicts en attente CI.

## Verdict R25-08 — CI 49488802836

CI 49488802836, Linux 152350053076 et Windows 152350052901, 3/3 par OS, zéro échec/skip ; commit f2d5e74fe2ca31fe4e68bdb9b6e34e1b7a4980c9.

R25-08 PARTIEL. Frontière Data Studio réelle (DB double), origine, accès direct privé, quotas exacts, accès cache sous saturation (double cache), taille/dimension, APNG et suppression EXIF conformes. Aucun correctif supplémentaire requis par la CI. Preuves antérieures réutilisées sans rejeu : autorisation injectée et révocation, confidentialité, ETag/MIME, N01, CA91 et journalisation. La CI ne contient pas de fixture WebP animée (contrôle conteneur par revue), ni injection de dépassement des quotas par HTTP aux seuils réels ; CA118 reste partiel malgré seuils Quotas démontrés.

### Dépendances résiduelles distinctes
- R25-08-M : source métier d'identité manager, visibilité joueur/adversaire, habilitations internes et révocation. D61/D99/D131/D133/D134/D137/D138/D139/D140 et CA80/CA102/CA103/CA105/CA106/CA107/CA109 restent non intégralement démontrés. Le serveur local n'est pas le fournisseur d'autorisation du jeu. Aucun nouveau rôle inventé.
- R25-08-D : moindre privilège et ACL effectives (notamment Windows), droits DB de lecture du service et isolation des stockages au déploiement. D150/CA120 partiels. La CI ne démontre pas les ACL d'une installation réelle.
- R25-08-Q : CA118, preuve HTTP 429 contrôlée aux seuils fonctionnels réels ; les seuils et saturation du module Quotas sont acquis, ne pas les rejouer.
- D160, D70, CA59/CA60 et R25-09 restent conditionnés par consolidation finale. R25-04 (D04/D08/CA08) inchangé. N01 et toutes les réserves GAP26 closes préservées.

Aucune modification applicative, aucun rejeu, aucun changement main/Jira. Seule CI 49488802836 vérifiée ; autres preuves réutilisées par référence.

## R25-08-D / R25-08-Q — corrections ciblées

R25-08-D : réutilisation de la politique ACL Windows native BB (postgres-config.mjs, section DACL répertoire et fonction de contrôle fichier), création privée et refus des ACL non conformes sur répertoire préexistant ; Linux vérifie propriétaire et 0700, fichiers privés 0600. Vérification au démarrage Studio avant création du pont natif, y compris si secret fourni par environnement. Les répertoires existants ne sont ni chmod ni réattribués automatiquement ; intervention de déploiement explicite nécessaire si non conformes. Test OS réel de création et de rejet après élargissement des droits du secret et d'un répertoire. Ne modifie pas les droits PostgreSQL bb_app ni les opérations légitimes du Studio. Le résolveur lit via getPlayer SELECT (preuve R25-02), mais le processus partagé conserve les droits de Studio ; pas de preuve d'isolation OS/DB d'un service de jeu déployé. D150/CA120 ne seront pas déclarés intégralement clos sur cette seule preuve.

R25-08-Q : test HTTP réel avec résolveur et quotas par défaut, horloge simulée et doubles de rendu ; 601e générale, 121e métadonnées, 61e coûteuse, 5e simultanée : 429 JSON RATE_LIMITED, Retry-After 60, no-store, nosniff, sans ETag ni image ; accès cache sous saturation et reprise après fenêtre. Aucun changement de seuil, aucun rejeu unitaire. Verdicts en attente CI Linux/Windows.

## Verdict CI 49490608811 et correction Windows

Linux 152356095199 : 2/2 ; Windows 152356094862 : quotas PASS, permissions FAIL. R25-08-Q CLÔTURÉ, CA118 VALIDÉ : seuils HTTP 601/121/61/5, 429 et en-têtes attendus, cache et reprise conformes sur les deux OS. Aucun rejeu de ces preuves ni du test Linux. R25-08-D PARTIEL : Linux conforme ; Windows PowerShell 5.1 échoue au chargement Microsoft.PowerShell.Security depuis environnement PowerShell 7. Correction ciblée : isoler PSModulePath sur les modules natifs de Windows PowerShell 5.1, conserver la politique ACL BB, aucun contournement de contrôle. Workflow limité à Windows et au seul scénario permissions. D150/CA120 partiels : privilèges effectifs du futur service jeu OS/DB et stockage déployé non démontrés ; aucune modification des droits Data Studio. R25-08-M et R25-04 inchangés. Aucun changement main/Jira.

## R25-08-D — correction exclusive owner mismatch

CI 49491494010, Windows 152359018840 : Get-Acl fonctionne, échec owner mismatch. SID propriétaire initial non imprimé dans ce journal ; hypothèse propriétaire par défaut du jeton distinct du SID utilisateur. Correction : mkdir Windows non récursif exclusif sur le répertoire final (parent préexistant requis), seule création réussie autorise la provision ; répertoire vide, non reparse, propriétaire initial égal au SID utilisateur ou au SID propriétaire du jeton courant. Réutilisation de la DACL BB et attribution au SID utilisateur, puis vérification native stricte. Répertoires préexistants uniquement vérifiés, jamais réattribués ; test compare ACL avant/après refus. Trace de qualification du SID initial/token/attendu renvoyée au test, pas journal runtime. Aucune modification du contrôle des fichiers existants ni des droits DB. Si le propriétaire d'un fichier nouvellement créé reste distinct, ce scénario doit échouer sans assouplissement. Workflow Windows seul, scénario permissions seul. Linux et CA118 acquis, aucun rejeu. D150/CA120 restent partiels jusqu'à preuve. Aucun changement main/Jira.

## R25-08-D — CI 49492440711 et secret Windows

Job 152362147435 : propriétaire initial et tokenOwner S-1-5-32-544 (Administrateurs), SID utilisateur S-1-5-21-305700462-3032579219-2959144209-500. Création et vérification du répertoire franchies ; localAssociationSecret retourne null, cause interne non journalisée. Hypothèse résiduelle : propriété/ACL du fichier nouvellement créé, analogue au répertoire. Correction limitée au secret créé par open wx : provision ACL privée et propriétaire utilisateur avant écriture du secret, vérification native stricte ; aucun changement sur fichier existant, test ACL inchangée après refus. Le scénario Windows seul est relancé ; aucune réexécution Linux ou quotas. Les autres fichiers d'attestation et d'association ne sont pas modifiés dans cette correction ; leur qualification effective reste distincte. D150/CA120 partiels. Aucun changement main/Jira.

## Verdict Windows R25-08-D — CI 49493065000

CI 49493065000, Windows 152364244677 : 1/1, zéro échec/skip, commit 7a3ea4886301104ece8e4a499a2404326b8b7163 ; Linux acquis CI 49490608811 job 152356095199.

SID initial et tokenOwner : S-1-5-32-544 (Administrateurs locaux) ; SID utilisateur du runner : S-1-5-21-305700462-3032579219-2959144209-500. Provisionnement exclusif du répertoire et du secret, vérification native et refus sans modification des ACL préexistantes non conformes démontrés. La qualification technique de ces deux objets runtime est clôturée. Aucun correctif requis par cette CI.

R25-08-D demeure PARTIEL, D150/CA120 demeurent PARTIELS : le test ne couvre pas la création et la relecture des autres fichiers runtime (.bb-por05-runtime-v1.json et .bb-por05-associations-v1.json), notamment leur propriétaire Windows après création/renommage ; ni l'identité OS du futur service de jeu, les permissions effectives des stockages déployés et les droits PostgreSQL de ce service. Ne pas assimiler la preuve du secret à la qualification de ces autres fichiers. Aucun rôle métier ajouté, aucun droit bb_app modifié. R25-08-Q/CA118 clos inchangés. Aucun rejeu Linux ou quotas, aucune autre CI consultée, aucune modification applicative, main ou Jira.

## R25-08-D — deux fichiers runtime Windows

Écarts constatés par revue : temporaires attestation/association créés sans provision ACL Windows ; index association relu sans contrôle ACL et destination non conforme potentiellement remplacée après load vide. Correction Windows exclusivement : provision privée du temporaire créé wx avant écriture, contrôle du temporaire et destination existante avant renommage, contrôle après publication ; refus de lecture/écriture en présence d'ACL non conforme, pas de réattribution de fichier existant. Réutilise assertPrivateFile/Directory du secret qualifié. HMAC, format, clés, limites et algorithmes inchangés. Deux tests Windows réels : création, remplacement, relecture (attestation via panne de probe ciblée, association via nouvelle instance), élargissement ACL Everyone, refus et conservation octets/ACL, absence de temporaires. Pas de rejeu des campagnes CA91, Linux, secret ou quotas. D150/CA120 restent partiels jusqu'à preuve ; isolation et privilèges du déploiement réel restent distincts. Aucun changement main/Jira.

## Verdict final de qualification locale R25-08-D — CI 49496732911

CI 49496732911 job Windows 152376534478 : 2/2, zéro échec/skip, commit abe77ab36d968ca8c83727206e00181cf2786dae ; répertoire/secret Windows CI 49493065000, Linux CI 49490608811 réutilisés.

Les deux fichiers .bb-por05-runtime-v1.json et .bb-por05-associations-v1.json sont qualifiés sous Windows pour création exclusive du temporaire, ACL privée, remplacement, relecture, refus d'ACL élargies, conservation des octets et des ACL existantes après refus et nettoyage des temporaires. Journaux : create, replace, reread, deny, unchanged pour les deux tests. Aucun correctif requis par cette CI. R25-08-D-TECH CLÔTURÉ dans le périmètre local qualifié ; les preuves Linux et Windows précédentes sont réutilisées, aucun nouveau test Linux ni campagne CA91. Ce verdict ne constitue pas un audit de toutes les ACL d'une installation réelle ni une garantie contre un acteur local privilégié.

### R25-08-D-DEP — dépendances exclusivement liées au déploiement réel

R25-08-D reste PARTIEL uniquement pour le volet déploiement ; D150/CA120 restent PARTIELS. Trois preuves à obtenir sur la cible réelle : (1) identité OS effective du service et privilèges minimaux, (2) permissions effectives des stockages permanents, historiques, N01 et régénérables, y compris ACL héritées et séparation lecture/écriture, (3) rôle PostgreSQL du service, accès en lecture aux données nécessaires et absence de privilèges d'écriture non requis. Préserver les droits administratifs légitimes du Studio ; ne pas inventer un rôle métier ni modifier bb_app. Qualification de déploiement distincte, sans rejeu des scénarios techniques acquis. R25-08-Q/CA118 clos inchangés ; R25-08-M et R25-04 restent les dépendances métier distinctes. R25-09 et clôture POR05 conditionnés par ces preuves. Aucun changement de code, main ou Jira ; seule CI 49496732911 consultée.
