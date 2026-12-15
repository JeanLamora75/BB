# DEV06-01 — Qualification technique initiale
Base 2eec89c2a6418f50162dd44bdbc96c5eb6c106ca. Arbitrages A01–A07 validés par le propriétaire. Verdict ouvert, CI non encore acquise.
G06-01 : prédicats SQL OR/AND sur les deux sources, sans changement du schéma.
G06-02 : sollicitation POR05 de tout joueur persisté visible, y compris sans source.
G06-03 : IntersectionObserver, nettoyage et AbortController lors du changement de vue ; aucune promesse d'annulation serveur.
G06-05 : en-têtes HTTP existants, distinction N01/rendu réel/indisponibilité ; pas de nouvel endpoint.
G06-09 : diagnostic indépendant du profil 512, portrait courant basé sur record et non draft.
Preuves réutilisées par référence : GAP25 CI 49475634350 (profils HTTP), 49488802836 (session), 49490608811 (quotas), 49477887825 (originaux), 49496732911 (runtime Windows), POR04 49383162089. Aucun rejeu historique.
CA01/02/03/05/06/07/08/09/10/46 : intégration à qualifier. CA04 : signalement seul, résolution DEV06-02 non commencée. CA41/42 : contrat administratif existant, comportement client à qualifier. CA49 : réutilisation documentée.
Tests nouveaux : PostgreSQL isolé quatre combinaisons ; navigateur Chromium avec module réel et réponses HTTP contrôlées. Ces fixtures ne prouvent pas le rendu natif ni la session réelle ; preuves historiques distinctes. Les scénarios de concurrence, refus et pagination effective restent à compléter si non couverts. Aucune clôture POR06/POR05 ; réserves suspendues inchangées.

## CI initiale 49534046609 — verdict vérifié
Job 152505552487 SUCCESS ; PostgreSQL 1/1, Chromium PASS (différé, N01, conservation du portrait après erreur 512, navigation). G06-01/02/03/09 démontrés dans le périmètre des scénarios exécutés. G06-05 partiel. CA02/03/05/09 démontrés ; CA01/07/08/46 partiels, CA06/10/42 intégration résiduelle. UX-CA57 démontré pour l'erreur ordinaire ; UX-CA62 registre seulement ; UX-CA74 partiel. Aucun rejeu.
## A08–A14 validés — campagne résiduelle
Correction réelle : libellés procédural/personnalisé distincts ; réponse HTTP non réussie conservée pour distinguer 401/403 ; retrait de l'image protégée si refus explicite lors de l'agrandissement, sans modifier la règle de conservation en cas d'erreur ordinaire ; statut accessible du portrait courant. Aucun changement de contrat serveur. Workflow limité à Chromium résiduel, PostgreSQL et campagne initiale conservés par référence. Tests : labels, refus, pagination effective, réponse tardive ancien joueur avec transport ignorant AbortSignal, dialogue Échap et retour focus. Les fixtures HTTP ne démontrent pas la session native ni les rendus Pillow ; invalidation globale de session DEV06-07 et recette exhaustive DEV06-08 hors de cette campagne. Preuves de fermeture avec réponse en cours et focus pendant réponse ordinaire restent à compléter. Verdict ouvert en attente CI.

## R02 et R06 — complément isolé
CI 49535455972 job 152510436808 : syntaxe PASS, campagne résiduelle en cours au moment de la consultation. Aucun échec établi. Nouvelle campagne strictement limitée à R02 (fermeture avec réponse en cours, observation des mutations de l'ancien avatar, transport ignorant l'annulation) et R06 (focus clavier maintenu durant une réponse graphique ordinaire). Aucun changement applicatif. A01–A14 validés par le propriétaire ; preuves CI initiale conservées. Verdict DEV06-01 ouvert jusqu'au résultat des deux campagnes résiduelles et consolidation finale. Aucun rejeu historique, aucun changement main/Jira.


## Verdict consolidé — 15 décembre 2026
CI 49535669727, job 152511186377 SUCCESS : R02 et R06 PASS dans les journaux. Aucun correctif. CI 49535455972, job 152510436808 SUCCESS et CI 49534046609, job 152505552487 SUCCESS : preuves reprises des vérifications antérieures sans nouveau rejeu.
### Arbitrages techniques validés
| ID | Verdict et preuve |
|---|---|
| A01 | PASS SQL, CI initiale |
| A02 | PASS différé, CI initiale |
| A03 | PASS consommation en-têtes dans éditeur avec transport contrôlé, CI résiduelle |
| A04 | PASS N01, CI initiale |
| A05 | PASS erreur 512 ordinaire, CI initiale ; refus explicite, CI résiduelle |
| A06 | PASS invalidation contexte R01/R02 ; annulation réseau présente par revue, non démontrée isolément |
| A07 | PASS campagnes ciblées |
| A08 | PASS R01/R02 |
| A09 | PASS refus 403 et retrait image concernée, CI résiduelle |
| A10 | PASS labels distincts, CI résiduelle |
| A11 | PASS pagination effective avec fixture, CI résiduelle |
| A12 | PASS R06 |
| A13 | PASS Échap et retour focus, confinement complet non démontré |
| A14 | PASS campagnes ciblées sans rejeu historique |

### Preuves résiduelles
R01, R03, R04, R05, R07 : PASS CI 49535455972 (R07 Échap et restitution seulement). R02 et R06 : PASS CI 49535669727. 7/7 scénarios positifs, sans extrapolation de couverture.
G06-01, G06-02, G06-03, G06-05, G06-09 : démontrés dans le périmètre des campagnes exécutées ; G06-04 : séparation record/draft présente dans le code, aperçu brouillon hors DEV06-01.

### Critères fonctionnels originaux
| ID | Verdict |
|---|---|
| CA01 | Partiel : module éditeur testé avec transport contrôlé, contrat natif POR05 historiquement qualifié ; raccordement réel app/session/endpoint non exécuté ensemble |
| CA02, CA03 | PASS PostgreSQL |
| CA04 | PASS signalement ambigu sans écriture dans scénario ; résolution DEV06-02 |
| CA05, CA06 | PASS différé et pagination navigateur avec fixtures |
| CA07 | Partiel : avatar(record,true) et identifiant persisté vérifiés statiquement ; absence de test comparant rendu natif enregistré et brouillon divergent |
| CA08 | Profil 512 supporté historiquement ; appel et dialogue testés avec fixture, intégration réelle partielle |
| CA09, CA10 | PASS erreur ordinaire et distinction des rendus dans fixtures |
| CA41, CA42 | Preuve historique administrative et refus client 403 ; intégration réelle et invalidation globale distinctes |
| CA46 | PASS scénarios registre/fiche ; portée transversale ouverte |
| CA49 | PASS réutilisation documentée |

### Critères UX originaux
UX-CA04, UX-CA11, UX-CA14, UX-CA57, UX-CA62, UX-CA74 : preuves ciblées (ambiguïté, libellés, erreur ordinaire, registre, navigation). UX-CA24 : partiel, indisponibilité testée sans source historique réelle. UX-CA53 : R01/R02 démontrent isolation consultation uniquement, aperçu brouillon ultérieur. UX-CA84 : Échap et restitution démontrés, confinement complet non testé. UX-CA85 : R06 démontré pour réponse ordinaire. UX-CA86 : role=status et libellés présents, technologie d’assistance non exécutée. UX-CA10/12/87 : recette thèmes/fenêtres/zoom ultérieure DEV06-08. UX-RES03/04/06 non levées globalement. PL07.3-CA34 partiel au niveau architectural ; CA33/35 non clôturés par ce lot.

### Verdict
DEV06-01 OUVERT : 14 arbitrages conservés, 7/7 scénarios résiduels positifs, 5/5 écarts initiaux démontrés dans les limites des fixtures. La preuve réelle intégrée app.mjs/session administrative/HTTP POR05/portrait persisté (CA01/07/08) reste insuffisante ; ne pas déclarer clôture définitive sur des doubles HTTP. Vérifier également confinement clavier du dialogue dans le périmètre consultation. Recette transversale d'assistance et thèmes reste DEV06-08 ; invalidation globale DEV06-07. Aucun nouveau test lancé dans cette intervention, aucun changement de code ou workflow. POR05, POR06 restent ouverts ; R25-04, R25-08-M, MET-E01 et huit dépendances suspendues préservés ; R25-08-D-DEP et R25-09 hors périmètre. DEV06-02 non commencé. Main et Jira inchangés.

## R08–R11 — campagne intégrée exclusive
Serveur startDataStudio réel, application et session natives, PostgreSQL 18 isolé avec schémas BB, endpoints POR05 en mode production inchangé. Fixture PNG Pillow créée hors ligne explicitement en qualification avec le seed POR05 CA91 Studio, temporairement dans le checkout CI uniquement comme source personnalisée ; aucun basculement production, aucun catalogue homologué inventé, aucun original du dépôt modifié. N01 natif réutilisé. R08 : PNG128, session, N01 ; R09 : comparaison pixels PNG256 et brouillon divergent, aucune écriture et ligne persistée intacte ; R10 : PNG512 réel et pixels affichés ; R11 : Tab/Shift+Tab, absence de focus sur arrière-plan, Échap et retour du focus (passage chrome navigateur possible). Le rôle DB du runner est propriétaire de la base de test, pas une preuve de moindre privilège déployé. Ce scénario ne démontre pas un rendu procédural candidat en production, qui reste interdit. Aucun test historique rejoué, aucun changement applicatif. Verdict en attente CI.

## CI 49536847992 — échec du dispositif de mesure R08
Job 152515283943 FAIL : Pillow UnidentifiedImageError dans validate(mini.value,128), après vérification HTTP 200, en-têtes custom/ready, jeton présent et libellé visible dans le navigateur. Les octets extraits par response.body() n'ont pas été reconnus ; cause exacte de cette extraction non démontrée. Correction du seul dispositif : acquisition binaire indépendante via APIRequestContext, avec jeton de la requête navigateur, comparaison stricte ETag navigateur/HTTP, signature PNG, dimensions et SHA-256, comparaison pixels affichés conservée. Aucun changement de production. Les erreurs SQL target/metric des panneaux conditions/objectives/effects de la vue d'ensemble sont hors périmètre et ne sont pas la cause établie de l'échec R08 ; signalées sans correction. R08 non acquis, R09–R11 non atteints ; seule campagne R08–R11 relancée. Preuves R01–R07 conservées, aucune clôture anticipée.


## Clôture définitive DEV06-01 — 15 décembre 2026
**Verdict : CLOS — conforme dans le périmètre DEV06-01 (registre et consultation).**
CI finale 49537273474, job 152516777116, commit d6c364fb2fb421a25d9a5b0f9dbfab9b10bf8d67 : SUCCESS. Journaux vérifiés : PASS R08 native Studio, native session, real endpoint PNG128 and N01 ; PASS R09 persisted portrait pixels unchanged despite divergent unsaved path ; PASS R10 real PNG512 endpoint and displayed pixels ; PASS R11 forward/reverse tab confinement, Escape and focus restoration ; PASS persisted row and original bytes unchanged. Aucun correctif supplémentaire, aucun rejeu historique. Le verdict antérieur OUVERT est remplacé par cette clôture de lot uniquement.

### Arbitrages A01–A14
| ID | Verdict dans DEV06-01 | Preuve |
|---|---|---|
| A01 | PASS filtrage SQL | 49534046609 |
| A02 | PASS différé | 49534046609 |
| A03 | PASS métadonnées et raccordement réel | 49535455972, R08 |
| A04 | PASS N01 | R08, 49534046609 |
| A05 | PASS isolation erreur agrandissement, refus distinct | 49534046609, R03 |
| A06 | PASS invalidation contexte ; annulation réseau présente par inspection, sans garantie d'annulation serveur | R01/R02 |
| A07 | PASS qualification ciblée | quatre CI positives |
| A08 | PASS réponses tardives | R01/R02 |
| A09 | PASS refus et retrait image concernée | R03 |
| A10 | PASS distinction des rendus dans fixtures et custom/N01 réels | R04/R08 |
| A11 | PASS pagination | R05 |
| A12 | PASS focus ordinaire | R06 |
| A13 | PASS modal et confinement clavier Chromium | R07/R11 |
| A14 | PASS réutilisation et qualification résiduelle | quatre CI positives |

### Preuves résiduelles
| ID | Preuve | CI | Verdict |
|---|---|---|---|
| R01 | Réponse tardive ancien joueur | 49535455972 | PASS |
| R02 | Réponse tardive après fermeture | 49535669727 | PASS |
| R03 | Refus accès | 49535455972 | PASS |
| R04 | Distinction rendus | 49535455972 | PASS |
| R05 | Pagination effective | 49535455972 | PASS |
| R06 | Focus réponse ordinaire | 49535669727 | PASS |
| R07 | Échap et restitution focus | 49535455972 | PASS |
| R08 | Session et endpoint natifs PNG128/N01 | 49537273474 | PASS |
| R09 | Portrait persisté malgré brouillon divergent | 49537273474 | PASS |
| R10 | PNG512 réel et pixels affichés | 49537273474 | PASS |
| R11 | Confinement clavier modal | 49537273474 | PASS |

### Écarts G06
G06-01 PASS (SQL quatre combinaisons), G06-02 PASS (N01 réel), G06-03 PASS (différé navigateur), G06-05 PASS (distinction fixtures et custom/N01 natifs), G06-09 PASS (erreur ordinaire isolée et 512 réel). 5/5 dans le périmètre consultation. G06-04 et autres écarts non clôturés par ce lot.

### Critères fonctionnels applicables
CA01 PASS intégration native custom/N01 et contrat POR05 historique ; CA02/03 PASS SQL ; CA04 signalement ambigu PASS sans résolution ; CA05/06 PASS navigateur différé/pagination avec fixtures ; CA07 PASS R09 ; CA08 PASS R10 ; CA09/10 PASS isolation/distinction ; CA41/42 preuves historiques et session native R08, refus client R03 (pas homologation de permissions déployées) ; CA46 PASS résilience dans scénarios exécutés ; CA49 PASS réutilisation. CA50 consolidation globale POR06 non clôturée. Les critères dont la portée excède la consultation conservent leur verdict global ouvert.

### Critères UX applicables
UX-CA04/11/14/57/62/74 : PASS dans périmètre testé ; UX-CA53 isolation consultation R01/R02, pas aperçu brouillon ; UX-CA84 PASS clavier R07/R11 ; UX-CA85 PASS R06 ; UX-CA24 preuve ciblée indisponibilité, qualification historique complète ultérieure ; UX-CA86 statut et libellés accessibles inspectés, technologie d’assistance réelle réservée DEV06-08. UX-CA10/12/87, UX-RES01–06 et recette transversale restent ouverts selon leurs étapes. PL07.3-CA34 preuve partielle consultation, CA33/35 non clôturés par ce lot.

### Limites et non-régression
R08–R11 emploient un PNG Pillow candidat préparé hors ligne et servi comme fixture personnalisée via endpoint production, sans homologuer la composition procédurale candidate en production. Base de test propriétaire, pas preuve de moindre privilège déployé. Les erreurs SQL target/metric des panneaux conditions/objectives/effects persistent dans les journaux de la CI finale ; elles sont explicitement hors périmètre, non corrigées et ne font pas échouer les assertions du lot. Aucun autre test ni changement applicatif dans cette intervention.
POR01–05, R1/R2/R3, R25-04, R25-08-M, MET-E01 et huit dépendances suspendues préservés ; R25-08-D-DEP/R25-09 hors périmètre. POR06/GAP28 non clôturés. DEV06-02 non commencé. Main et Jira inchangés.
