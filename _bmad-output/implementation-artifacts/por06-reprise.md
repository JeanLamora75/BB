# BB — POR06 / GAP28 — Point de reprise BMAD autonome
Date : 15 décembre 2026. Agent principal : Amelia (développeur, BMAD v6.12.4). Langue : français. Branche exclusive : spike/por06-data-studio. GitHub source de vérité du code et des livrables ; Jira source du backlog, lecture seule sauf autorisation. Ce fichier est l'index de reprise, non un remplacement des référentiels originaux. Les verdicts datés les plus récents priment sur les annonces historiques ; aucun test annoncé n'est réputé acquis sans preuve.

## Reprise minimale
1. Activer uniquement Amelia via .agents/skills/bmad-agent-dev/SKILL.md ; lire ce fichier puis le dernier paragraphe du dossier de qualification DEV06-02. Aucun autre agent ou workflow sans autorisation.
2. Vérifier la tête distante de spike/por06-data-studio ; dernière CI DEV06-02 vérifiée 49563635002 SUCCESS, commit 74cbadff39b0218842be47a70ca8bd6d996e52da. Ne pas la rejouer. DEV06-02 CLOS dans le périmètre autorisé ; lire la dernière section de qualification-dev06-02.md. Ne jamais forcer ni écraser.
3. DEV06-03 commencé : lire docs/architecture/por06/qualification-dev06-03.md et vérifier la CI du commit « POR06 DEV06-03: connect production generator and advanced validation ». Lire uniquement les sections applicables des référentiels. Réutiliser les preuves, actualiser les dossiers BMAD, aucun rejeu historique.
4. Maintenir la dépendance d'homologation isolée ; aucune substitution ni contournement, aucune modification main ou Jira.

## Sources normatives et état général
- docs/architecture/por06/referentiel-fonctionnel.md : John, 60 décisions, 70 critères, 48 arbitrages, 16 écarts/besoins, 18 risques, 12 stories, 7 campagnes (118 scénarios indicatifs). Source originale commit e8a2f322dc6758618f5208bf6b1cbceb246bc976.
- docs/architecture/por06/dossier-ux.md : Sally, 120 arbitrages, 87 critères, 8 parcours, 9 transitions, six réserves UX. Source originale commit 2eec89c2a6418f50162dd44bdbc96c5eb6c106ca. Ne pas réécrire les formulations originales.
- docs/architecture/por06/qualification-dev06-01.md : CLOS au commit e1c320c40d87ae5842413c7b94bd365e880493db, 14 arbitrages, 11 preuves R01–R11, cinq écarts G06-01/02/03/05/09. CI positives 49534046609, 49535455972, 49535669727, 49537273474. Les limites de ce lot sont documentées.
- docs/architecture/por06/qualification-dev06-02.md : CLOS dans le périmètre autorisé. 25/25 arbitrages qualifiés, 13 preuves consolidées dont R02–R13 qualifiées dans le périmètre autorisé et R01 partielle par homologation ; 9 transitions locales, 6 écritures réelles et 3 refus conformes ; QR13 8/8 PASS. DH07 procédural positif différé. Aucune réouverture sans défaut avéré ou disponibilité réelle de l'homologation.
- DEV06-03 OUVERT, première tranche génération/catalogues/POR02 et JSON publiée ; DEV06-04 aperçu ; DEV06-05 ressources permanentes ; DEV06-06 persistance/concurrence ; DEV06-07 sécurité ; DEV06-08 recette UX et GAP28 : non commencés dans ce chantier. POR06 global non clos.

## Registre technique DEV06-02 (validations utilisateur)
| ID | Choix validé | Verdict actuel |
|---|---|---|
| A01 | Mode déduit de portrait_config et portrait_path, pas de colonne | PASS |
| A02 | Machine d'états dédiée déterministe | PASS |
| A03 | Intention locale incomplète distincte des sources | PASS |
| A04 | Enregistré / brouillon / transition séparés | PASS |
| A05 | Trois radios natives exclusives | PASS |
| A06 | Dialogue natif spécifique aux conséquences | PASS |
| A07 | Plan sans mutation préalable, annulation conserve brouillon | PASS |
| A08 | Trois résolutions ambiguës sans présélection ni priorité | PASS |
| A09 | Présence / validité / disponibilité distinctes | PASS diagnostics exercés |
| A10 | Correction ciblée EXPLICIT_MIGRATION_REQUIRED, protection conservée | PASS périmètre R02/R03/R11 |
| A11 | Dissociation sans suppression physique | PASS |
| A12 | Blocage sauvegarde du mode incomplet, autres onglets disponibles | PASS |
| A13 | Transaction et révision existantes | PASS sources autorisées et refus |
| A14 | Contrôles limités au lot, pas de génération ni sélecteur | PASS |
| A15 | Tests ciblés sans rejeu historique | PASS QR13 8/8 |
| A16 | Service administratif dédié lecture seule | PASS lecture seule réelle |
| A17 | Relire sources persistées côté serveur | PASS périmètre exercé |
| A18 | Réutiliser validation structurelle native POR01 | PASS périmètre exercé |
| A19 | Références historiques exactes, pas de substitution | PASS périmètre exercé |
| A20 | Protections d'accès natives | PASS périmètre exercé |
| A21 | NOT_HOMOLOGATED explicite | PASS périmètre exercé |
| A22 | Source vérifiée distincte du rendu | PASS périmètre exercé |
| A23 | Action explicite, pas de vérification automatique | PASS périmètre exercé |
| A24 | Résultat lié au joueur et à sa révision | PASS contexte et révision |
| A25 | Qualification DH03–DH07 serveur réel et navigateur | PASS QR13 8/8 |

## Matrice transitions
| TR06 | Origine → cible | Local | API/PostgreSQL |
|---|---|---|---|
| 01 | Sans → Procédural | PASS | NOT_HOMOLOGATED, ligne intacte |
| 02 | Sans → Personnalisé | PASS | Persistée |
| 03 | Procédural → Sans | PASS | Persistée |
| 04 | Procédural → Personnalisé | PASS | Persistée |
| 05 | Personnalisé → Procédural | PASS | NOT_HOMOLOGATED, ligne intacte |
| 06 | Personnalisé → Sans | PASS | Persistée |
| 07 | Ambigu → Procédural | PASS | NOT_HOMOLOGATED, ligne intacte |
| 08 | Ambigu → Personnalisé | PASS | Persistée |
| 09 | Ambigu → Sans | PASS | Persistée |
Les trois succès procéduraux nécessitent une configuration réellement homologuée. Quatre catalogues masculins candidats et quatre féminins indisponibles dans le catalogue figé. Aucun basculement qualification en production, aucune substitution masculine, aucune homologation artificielle.

## Registre des preuves DEV02
| ID | Objet | Verdict et CI |
|---|---|---|
| R01 | Neuf transitions | Local 49538927545 PASS ; API 49540246112 6 écritures / 3 refus ; succès procédural différé |
| R02 | Retrait historique invalide | PASS 49540246112 |
| R03 | Résolution ambiguë vers personnalisé autorisé | PASS 49540246112 |
| R04 | Maintien du garde migration | PASS isolé 49547473303, pas preuve positive homologuée |
| R05 | Modification non graphique malgré ambiguïté | PASS 49540246112 |
| R06 | Refus nouvelle ambiguïté | PASS 49540246112 |
| R07 | Refus cache / référence inexistante | PASS 49540246112 |
| R08 | Ligne entière intacte après refus | PASS 49540246112 |
| R09 | Révision obsolète refusée | PASS 49540246112 |
| R10 | Octets originaux inchangés | PASS 49540246112 |
| R11 | Garde isolé après validations antérieures simulées, retrait sans migration | 2/2 PASS 49547473303 |
| R12 | Véritable Data Studio, session native, annulation, confirmation, unique PUT, mode serveur, original intact | PASS 49547473303 |
| R13 | Diagnostic indépendant des sources | PASS périmètre autorisé : 49554579712 et QR13 8/8 (49557172685, 49557752221, 49563635002) ; DH07 procédural positif différé par homologation |
CI historique 49538927545 (job 152522580904) 24 tests Node + 9 parcours Chromium PASS, blocage migration caractérisé. 49539568774 (job 152524813961) FAIL attendu erroné d'enregistrement candidat. 49540246112 (job 152527246965) SUCCESS après correction du scénario. 49540613698 (job 152528491121) FAIL import Python ; 49547473303 (job 152552454578) SUCCESS après PYTHONPATH. 49549167409 (job 152558413942) FAIL syntaxe regex, aucune assertion DH exécutée. Une CI DEV06-01 automatique 49538927468 a été déclenchée lors de la modification du workflow historique au début du lot ; terminée avant demande d'arrêt, aucun rejeu supplémentaire.

## Diagnostic DH et prochaines preuves
DH01 absent, DH02 présent non vérifié : acquis ; DH03 invalide structure/contenu, DH04 référence indisponible, DH05 chemin hors périmètre/non autorisé, DH06 non homologué, DH07 source vérifiée (pas rendu disponible) : PASS dans les cas exécutés 49554579712. Si lecteur sécurisé rejette sans motif précis, conserver non vérifié ; ne pas inventer une cause. Positive procédurale DH07 dépend homologation. Vérifier sécurité jeton absent/invalide, origine étrangère, méthode non GET, révision obsolète, paramètre injecté, absence mutation lignes et original, affichage réel, action explicite, navigation/invalidation. Les quotas 12/min et 1 simultané sont une décision technique conservatrice, pas une preuve d'exécution ; tests de saturation et réponse tardive/changement de révision en cours restent à évaluer, ne pas les déclarer acquis sur seule inspection. Vérifier distinction DH03–07 par source, sans faire d'un rejet ambigu du lecteur un diagnostic de permission précis. Aucun rendu ni cache nouveau pour diagnostic. Le helper POR05 validateCustomSource est en lecture seule et ne modifie pas le chemin de rendu. Limites du validateur historique d'écriture (PNG/WebP 5 MiB) vs lecture POR05 restent DEV06-05.
Fichiers : src/data-studio/services/portrait-history.mjs ; scripts/data-studio/server.mjs ; admin/data-studio/editors/players.mjs ; src/portraits/por05-images.mjs ; qualification/por06-dev02-history.mjs et .py ; .github/workflows/por06-dev02.yml. Correction regex ligne 28 qualifiée par CI 49554579712 ; contrôle syntaxique CI PASS. Ne pas modifier le garde POR01 pour corriger cette erreur.

## Traçabilité fonctionnelle/UX et réserves
D19–24, D35/D47/D49–52 ; CA11/12/14 local, CA13/34/37/38/57/58/64/68 API et intégrité, CA62/UX-CA26 R12 (mode serveur), CA24 historique partiel, CA26 séparation, CA59 refus incompatible dans scénario. UX-A21–40, UX-CA13–23/27 couverture locale ciblée, UX-CA25 API, UX-CA24 et UX-A36 démontrés dans les cas exercés R13. UX-CA83–87 recette transversale selon DEV06-08. Ne pas proclamer conformité globale des 70 CA et 87 UX-CA. Six réserves UX : UX-RES01 résultat sauvegarde interrompue ; 02 reprise sécurisée brouillon après invalidation ; 03 focus reconstructions ; 04 messages/dialogues assistive tech ; 05 interaction aperçu et isolation sauvegarde ; 06 thèmes/espace réduit. PL07.3-CA33 aperçu/gestion manuelle, CA34 résilience consultation partiellement prouvée, CA35 protection originaux cache : conserver preuves et portée. POR01–04 clos dans leurs périmètres ; POR05 partiellement suspendu, R25-04/R25-08-M/MET-E01 et huit dépendances métier suspendues inchangées (voir docs/architecture/por05/suspension-reprise.md), R25-08-D-DEP/R25-09 hors périmètre. R1/R2/R3 historiques préservés. Anomalies SQL target/metric dans conditions/objectives/effects hors périmètre, non corrigées. Pas de contexte métier fictif, nouveau moteur graphique, import/suppression d'originaux, changement de schéma, main ou Jira.

## Prompt prêt pour nouvelle conversation
Amelia, active exclusivement le développeur BMAD et commence DEV06-03 sur spike/por06-data-studio. Lis _bmad-output/implementation-artifacts/por06-reprise.md puis les sections DEV06-03 applicables des référentiels fonctionnel et UX POR06. Réutilise POR01–POR05 et DEV06-01/02 qualifiés ; aucun rejeu historique. Priorise la génération automatique d'une configuration de portrait depuis la race et le genre, les catalogues natifs POR02 et la validation serveur du JSON avancé. Distingue clairement candidat, homologué et indisponible ; aucun basculement automatique en qualification, aucune substitution de catalogue ou de sexe, aucune persistance procédurale non homologuée. Préserve les références historiques et les protections d'accès. Vise le chemin minimal vers DEV06-04 et le premier test visuel utilisateur, sans extension hors périmètre ni nouveaux arbitrages non indispensables. Actualise les documents BMAD après chaque intervention. Ne commence pas DEV06-04 avant qualification du lot et autorisation, ne modifie ni main ni Jira.

## CI 49554579712 — diagnostics historiques : SUCCESS
Commit applicatif 0f9f2b98cccf67da12c827609fa53628ed3ae46b ; job 152577572841 ; journaux du 15 décembre 2026 à 13:47 UTC. Contrôles syntaxiques des quatre modules PASS. Sept lignes PASS : authorization, origin, methods, revision and input boundary ; historical diagnostics invalid/verified ; not_homologated/unavailable ; unavailable/denied ; absent/absent ; native historical diagnostics explicit action, independent statuses, no mutation or automatic request ; read-only history diagnostics: persisted rows and original unchanged. DH03 structure invalide, DH04 référence manquante (procédural et personnalisé), DH05 chemin cache interdit, DH06 candidat non homologué, DH07 personnalisé vérifié, DH01 absent, DH02 non vérifié démontrés. DH07 procédural positif reste dépendant de l'homologation, comme TR06-01/05/07. Le diagnostic ne démontre aucun rendu. Le navigateur a exercé invalid/verified et retour d'onglet après réponse ; les autres combinaisons sont prouvées via API, pas visuellement. Les codes bornés, absence de cache HTTP, jetons absent/invalide, origine étrangère, POST refusé, révision initialement obsolète, paramètre injecté et intégrité des lignes/original sont vérifiés. Aucune correction de code justifiée par cette CI.
### Verdict cumulatif (remplace les statuts historiques)
25 arbitrages validés ; A01–A14 et A16–A23 qualifiés dans les scénarios applicables (22/25), A15/A24/A25 partiels : A24 révision initiale et retour d'onglet démontrés, mais réponse tardive lors de navigation/changement de joueur ou révision modifiée pendant contrôle non exercées ; A15/A25 qualification résiduelle à terminer. R02–R12 acquis (R04/R11 isolés avec dépendances simulées) ; R01 six écritures et trois refus, succès procédural différé ; R13 DH03–DH07 démontrés dans les cas exécutés, sécurité temporelle/quotas et limites ci-dessous ouverts. 11/13 preuves intégralement acquises dans leurs périmètres, 2 partielles. Ne pas compter R13 comme exhaustive. UX-CA24 et UX-A36 qualifiés pour les diagnostics effectivement testés, UX-CA26/CA62 pour le mode serveur après sauvegarde (R12), UX-CA27 pour absence d'écriture implicite. CA41/42 accès endpoint diagnostic démontré, pas invalidation globale de session (DEV06-07). CA45/70 limites du nouveau service non encore exercées. Les 70 CA et 87 UX-CA ne sont pas globalement qualifiés.
### Restant avant verdict DEV06-02
Campagne strictement résiduelle recommandée : (1) quota 12/min et verrou d'une opération simultanée, sans boucle automatique ; (2) réponse diagnostic tardive après changement d'onglet/joueur ou fermeture, et conflit de révision pendant le contrôle ; (3) confirmer qu'une erreur/refus/indisponibilité ne divulgue aucun détail et laisse les sources/brouillon intacts, y compris lecteur sécurisé rejeté sans motif certain, diagnostic non vérifié ; (4) couvrir visuellement les états non homologué, indisponible et interdit qui n'ont été testés que via API. Les scénarios déjà acquis ne doivent pas être rejoués. Décider ensuite du verdict avec dépendance d'homologation explicitement séparée, sans la lever. Les limites de lecture/écriture POR05 restent DEV06-05, la sécurité globale DEV06-07, l'accessibilité transversale DEV06-08. Aucun défaut nouveau constaté ; aucune modification applicative ni relance de test effectuée lors de cette consolidation documentaire. DEV06-02 OUVERT ; DEV06-03 non commencé. Main/Jira inchangés.

## Campagne résiduelle QR13-01–08 (publication, verdict en attente)
Sur base documentaire fe20c5bc20c2fa4b355a8ad2286a89ed2a2a652e, nouvelle campagne unique qualification/por06-dev02-residual.mjs et .py, workflow DEV06-02 limité à ces tests. Aucun code applicatif modifié, aucun nouvel arbitrage, aucun rejeu des campagnes acquises. QR13-01 quota 12/13 sur service neuf ; QR13-02 verrou simultané avec barrière sur lecture DB réelle ; QR13-05 changement concurrent réel de révision pendant barrière ; QR13-06 lien symbolique refusé par lecteur sécurisé, statut non vérifié ; QR13-03/04 réponse HTTP réelle retenue dans transport navigateur même après annulation, changement d'onglet/joueur ; QR13-07 erreurs 403/503 simulées au transport, non-divulgation et brouillon intact ; QR13-08 affichage réel des trois états restants. Vérification finale lignes et octets, seule mutation volontaire du banc : changement concurrent de révision. La simulation des erreurs transport ne vaut pas preuve d'une panne réelle de production. Aucune homologation artificielle. R01 demeure dépendante ; R13 et A15/A24/A25 attendent résultats. Statut 22/25 arbitrages, 11/13 preuves intégralement acquises, DEV06-02 ouvert. DEV06-03 non commencé. Main/Jira inchangés. Pour reprendre : vérifier uniquement le run push du commit « POR06 DEV06-02: qualify residual diagnostic boundaries » ; corriger uniquement échecs constatés, consolider les deux dossiers, statuer sur clôture avec dépendance d'homologation séparée.

## CI 49557172685 — résultats partiels et correction du banc
Commit fd9c926a3be69716dc4b700957449143dd9aa185 ; job 152586796699 ; FAIL le 15 décembre 2026 à 14:00 UTC. QR13-02 PASS (refus 429 simultané), QR13-05 PASS (révision modifiée durant contrôle, refus 409, sources intactes), QR13-06 PASS (lien symbolique rejeté, CUSTOM_REJECTED non vérifié). Ces trois preuves restent acquises. QR13-03 interrompu avant assertion par Page.wait_for_function : EvalError CSP script-src 'self', unsafe-eval interdit. QR13-01/04/07/08 non exécutés. Aucun défaut métier constaté. Correction du seul banc Chromium : signal de disponibilité de la réponse retenue via attribut DOM et assertion Playwright to_have_attribute, sans modification de CSP, sans bypassCSP, sans changement du code applicatif. Les trois scénarios acquis QR13-02/05/06 sont retirés de la prochaine exécution, afin de ne pas les rejouer ; la vérification d'intégrité finale reste active. Prochaine CI limitée à QR13-01/03/04/07/08 et intégrité des fixtures. A24 partiel : concurrence et révision dynamique démontrées, réponse tardive navigateur attendue. A15/A25 partiels, R13 partielle, 22/25 arbitrages et 11/13 preuves intégralement acquises dans leurs périmètres, QR13 3/8. R01 et DH07 procédural positif demeurent dépendants de l'homologation. DEV06-02 OUVERT, DEV06-03 non commencé. Main/Jira inchangés. Pour la reprise, vérifier le run push du commit « POR06 DEV06-02: preserve CSP and finish five residual checks » ; ne rejouer ni CI 49557172685 acquise partiellement ni campagnes antérieures. Si les cinq preuves restantes sont conformes, statuer sur la clôture avec homologation explicitement séparée, publier le verdict dans les deux documents et préparer la transmission DEV06-03.

## CI 49557752221 — deux preuves supplémentaires, correction du banc HTTP
Commit 4e604077f12619a06fe51d92e232efbc0b81164f ; job 152588801662 ; FAIL le 15 décembre 2026 à 14:03 UTC. QR13-03 et QR13-04 PASS (réponse réelle retenue puis libérée après changement d'onglet/joueur, ignorée). QR13-02/05/06 conservés de CI 49557172685, non rejoués. QR13-07 interrompu : Playwright appelle handler(route, request) si la signature expose deux paramètres positionnels ; def fail(route,code=status) reçoit donc Request à la place du statut HTTP numérique, TypeError Object of type Request is not JSON serializable. Correction du seul test Python : fabrique de closure avec handler(route) et statut capturé ; retrait des scénarios QR13-03/04 acquis et de leur instrumentation. QR13-01/08 non exécutés. Prochaine CI limitée à QR13-01/07/08 et intégrité finale. Aucun code applicatif, CSP, POR01, POR05, main ou Jira modifié. A24 qualifié dans les scénarios définis (révision et contexte), A15/A25 partiels ; 23/25 arbitrages qualifiés dans leurs périmètres, QR13 5/8, 11/13 preuves intégralement acquises, R13 partielle, R01 et DH07 procédural positif dépendants d'homologation. DEV06-02 OUVERT, DEV06-03 non commencé. Pour reprendre : vérifier uniquement le run push du commit « POR06 DEV06-02: fix HTTP test callback and finish three checks ». Si conforme, clôture technique du périmètre autorisé avec dépendance d'homologation explicitement séparée, mise à jour des deux documents, transmission DEV06-03. Aucun nouvel arbitrage ni rejeu des cinq preuves acquises.

## Verdict final DEV06-02 — CLOS dans le périmètre autorisé, 15 décembre 2026
CI 49563635002, job 152609813272, commit applicatif/banc 74cbadff39b0218842be47a70ca8bd6d996e52da, SUCCESS ; logs 14:31 UTC. QR13-07 PASS (403/503 simulées au transport, brouillon préservé, aucune divulgation du détail injecté), QR13-08 PASS (états non homologué, indisponible, interdit affichés dans Chromium réel), QR13-01 PASS (12 requêtes autorisées, 13e refusée), intégrité de toutes les lignes de fixture et octets originaux PASS. Aucun nouveau défaut ni correctif, aucun rejeu des cinq preuves acquises, aucune modification applicative lors de la clôture.

| QR13 | CI | Verdict |
|---|---|---|
| 01 | 49563635002 | PASS quota |
| 02 | 49557172685 | PASS concurrence |
| 03 | 49557752221 | PASS réponse tardive onglet |
| 04 | 49557752221 | PASS réponse tardive joueur |
| 05 | 49557172685 | PASS conflit de révision durant contrôle |
| 06 | 49557172685 | PASS rejet sécurisé non vérifié |
| 07 | 49563635002 | PASS erreur/refus, brouillon et confidentialité |
| 08 | 49563635002 | PASS affichage natif des états restants |

### Consolidation
25/25 arbitrages validés et qualifiés dans leurs périmètres autorisés. A15 campagne ciblée complète, A24 contexte/révision/obsolescence, A25 qualification résiduelle 8/8. A01–A14 et A16–A23 conservés. R02–R12 acquis (R04/R11 preuves unitaires isolées, pas homologation). R13 acquis dans le périmètre autorisé : diagnostics DH01–DH07, session/entrée, quota, concurrence, révision, navigation, erreur/refus, intégrité, affichage réel. R01 partielle par dépendance externe : 9/9 transitions locales, 9/9 résultats serveur conformes, 6/9 persistances, trois refus NOT_HOMOLOGATED sans mutation (TR06-01/05/07). DH07 procédural positif également différé par homologation. 13 preuves consolidées, 12 qualifiées dans le périmètre autorisé (R02–R13), une partielle R01 ; la limite procédurale de R13 est explicitement conservée. Ne pas assimiler cette clôture à une homologation ou à neuf persistances effectives.

### Dépendance externe isolée et conditions de reprise
Quatre catalogues masculins candidats et quatre féminins indisponibles dans le catalogue figé. Aucun contournement du garde POR01, aucune substitution, aucune homologation fictive. Lorsque des catalogues réellement homologués seront disponibles, qualifier uniquement les trois persistances positives TR06-01/05/07 et DH07 procédural avec les références exactes et protections existantes. Cette dépendance n'empêche pas la clôture technique du périmètre autorisé DEV06-02 et la préparation DEV06-03. Elle ne permet pas de promettre une génération persistable en production.

### Traçabilité et limites
UX-CA24/A36, UX-CA26/CA62, UX-CA27 et diagnostics applicables démontrés dans les scénarios documentés ; quota et concurrence du seul service historique démontrés, pas sécurité globale CA45/70. Ne pas proclamer conformité intégrale des 70 CA fonctionnels et 87 UX-CA. Les réserves UX-RES01–06, PL07.3-CA33–35 selon leur portée, limites de lecture/écriture DEV06-05, persistance/concurrence globale DEV06-06, sécurité globale DEV06-07 et recette DEV06-08 restent préservées. POR05 suspendu partiellement R25-04/R25-08-M/MET-E01 et huit dépendances métier, R25-08-D-DEP/R25-09 hors périmètre, R1/R2/R3 historiques intacts. Aucun nouvel arbitrage, main/Jira inchangés. DEV06-01 CLOS, DEV06-02 CLOS dans le périmètre autorisé, DEV06-03 prêt à démarrer sur instruction, non commencé ; POR06 global ouvert.

### Transmission DEV06-03
Amelia, active exclusivement le développeur BMAD et commence DEV06-03 sur spike/por06-data-studio. Lis _bmad-output/implementation-artifacts/por06-reprise.md puis les sections DEV06-03 applicables des référentiels fonctionnel et UX POR06. Réutilise POR01–POR05 et DEV06-01/02 qualifiés ; aucun rejeu historique. Priorise la génération automatique d'une configuration de portrait depuis la race et le genre, les catalogues natifs POR02 et la validation serveur du JSON avancé. Distingue clairement candidat, homologué et indisponible ; aucun basculement automatique en qualification, aucune substitution de catalogue ou de sexe, aucune persistance procédurale non homologuée. Préserve les références historiques et les protections d'accès. Vise le chemin minimal vers DEV06-04 et le premier test visuel utilisateur, sans extension hors périmètre ni nouveaux arbitrages non indispensables. Actualise les documents BMAD après chaque intervention. Ne commence pas DEV06-04 avant qualification du lot et autorisation, ne modifie ni main ni Jira.

## DEV06-03 — reprise courante
Voir docs/architecture/por06/qualification-dev06-03.md. Première tranche publiée, CI attendue. Priorité : vérifier uniquement sa CI, corriger défauts constatés, compléter personnalisation guidée et navigateur sans rejeu historique, isoler homologation. DEV06-04 non commencé. Ne pas confondre consultation native des options et personnalisation complète. Mode qualification applicatif non activé ; une version expérimentale exige autorisation explicite et isolation serveur. Actualiser le dossier DEV06-03 et ce point de reprise à chaque intervention.

## DEV06-03 — seconde tranche de personnalisation

## Personnalisation guidée — seconde tranche
CI 49573250665 (job 152644232062, commit 64ce064b681a3440c613aef69578477ab378cc1f) SUCCESS : huit statuts/identités, refus production et override, validation JSON et intégrité ligne. Aucun rejeu. Contrôles natifs composants obligatoires/facultatifs, référence id/révision, option unique statique, recherche >12 références, marques cardinalité 0/1, palettes applicables, retrait de palettes dépendantes confirmé, validation serveur avant mutation de brouillon, révision d'apparence relative à la configuration enregistrée (pas incrément par clic), conservation du JSON non validé par objet brouillon et blocage sauvegarde tant que texte non validé. Pas de modification POR01–05. Les contrôles candidats restent désactivés ; succès interactif homologué non démontrable sur le catalogue actuel. La qualification navigateur ciblée vérifie restrictions réelles, références et conservation/annulation du JSON, absence de persistance et intégrité originale. Limites : succès génération/édition/validation et révision homologuées restent à démontrer avec catalogue réellement homologué ; aucune autorisation de mode expérimental, aucun faux catalogue. Révision lors de régénération et JSON avancé doit encore être validée par rapport à la source persistée ; aucune déclaration de clôture. CI attendue. DEV06-04 non commencé ; main/Jira inchangés.

Reprendre exclusivement la CI du commit « POR06 DEV06-03: guided catalogue controls and draft validation » puis les limites du dossier DEV06-03. Aucun rejeu de 49573250665. Prioriser un test utilisateur réel dès autorisation et disponibilité, sans anticiper DEV06-04.

## DEV06-03 — dernier verdict et reprise

## CI 49574222294 — correction ciblée et révision commune
Commit 4e199bacda3d0177538f2ec15efe29adae6bf49f, job 152647718017, FAIL à 15:20 UTC le 15 décembre 2026. Syntaxe PASS ; navigateur atteint l'affichage candidat et contrôles désactivés, puis assertion skin — obligatoire échoue : archive native exacte humain masculin hair=12, iris=0, skins=0 ; orque 0/0/0 ; elfe et nain 12/8/6. Défaut du test, pas du catalogue : corriger l'attente en vérifiant absence peau/iris, aucune palette fictive. Aucune preuve finale de la campagne navigateur précédente revendiquée ; CI 49573250665 acquise non rejouée. Révision d'apparence commune pour édition guidée, JSON avancé et régénération, relative à la configuration persistée, comparaison structurelle indépendante de l'ordre des clés, première génération 1, modification +1, retour à apparence initiale sans incrément. JSON invalide ou baseline historique malformée non réparés silencieusement. Révision appliquée avant validation serveur ; régénération dont révision change revalidée par POR01 avant mutation. Aucun changement au contrat d'écriture. Nouvelle campagne : cinq tests unitaires de révision et campagne navigateur corrigée, intégrité DB/original. Verdict en attente. Succès interactif homologué et régénération réelle restent dépendants de catalogues homologués ; pas de mode expérimental autorisé. Aucun nouvel arbitrage, aucun changement POR01–05, main ou Jira, DEV06-04 non commencé. DEV06-03 ouvert ; vérifier uniquement le run push du commit « POR06 DEV06-03: align native palette test and appearance revision ». Les tests unitaires de révision ne constituent pas une preuve de génération positive homologuée.

