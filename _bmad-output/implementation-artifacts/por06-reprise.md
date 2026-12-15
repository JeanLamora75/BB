# BB — POR06 / GAP28 — Point de reprise BMAD autonome
Date : 15 décembre 2026. Agent principal : Amelia (développeur, BMAD v6.12.4). Langue : français. Branche exclusive : spike/por06-data-studio. GitHub source de vérité du code et des livrables ; Jira source du backlog, lecture seule sauf autorisation. Ce fichier est l'index de reprise, non un remplacement des référentiels originaux. Les verdicts datés les plus récents priment sur les annonces historiques ; aucun test annoncé n'est réputé acquis sans preuve.

## Reprise minimale
1. Activer uniquement Amelia via .agents/skills/bmad-agent-dev/SKILL.md ; lire ce fichier puis le dernier paragraphe du dossier de qualification DEV06-02. Aucun autre agent ou workflow sans autorisation.
2. Vérifier la tête distante de spike/por06-data-studio ; retrouver le run push du dernier commit de correction de diagnostic (message « POR06 DEV06-02: fix history regex and persist BMAD handoff »), vérifier conclusion et logs. Si branche déplacée, ne jamais forcer ni écraser. Ce point de reprise est publié dans ce même commit ; son SHA doit être lu depuis GitHub et non deviné.
3. Corriger uniquement défauts observés DH03–DH07/R13 ; actualiser les deux dossiers après chaque preuve. Ne pas rejouer DEV06-01, POR01–05 ou les campagnes DEV06-02 déjà acquises. Ne pas commencer DEV06-03 sans ordre ; ne pas clôturer DEV06-02 prématurément.
4. Si CI positive, vérifier les limites ci-dessous et présenter les réserves réelles avant verdict. Aucun contournement d'homologation, aucune modification main ou Jira.

## Sources normatives et état général
- docs/architecture/por06/referentiel-fonctionnel.md : John, 60 décisions, 70 critères, 48 arbitrages, 16 écarts/besoins, 18 risques, 12 stories, 7 campagnes (118 scénarios indicatifs). Source originale commit e8a2f322dc6758618f5208bf6b1cbceb246bc976.
- docs/architecture/por06/dossier-ux.md : Sally, 120 arbitrages, 87 critères, 8 parcours, 9 transitions, six réserves UX. Source originale commit 2eec89c2a6418f50162dd44bdbc96c5eb6c106ca. Ne pas réécrire les formulations originales.
- docs/architecture/por06/qualification-dev06-01.md : CLOS au commit e1c320c40d87ae5842413c7b94bd365e880493db, 14 arbitrages, 11 preuves R01–R11, cinq écarts G06-01/02/03/05/09. CI positives 49534046609, 49535455972, 49535669727, 49537273474. Les limites de ce lot sont documentées.
- docs/architecture/por06/qualification-dev06-02.md : historique technique complet ; OUVERT. 25 arbitrages validés, 13 preuves numérotées, 9 transitions locales qualifiées, 6 écritures réelles et 3 refus conformes. 11 preuves intégralement acquises (R02–R12 dans leur périmètre), R01 partielle par homologation et R13 partielle. 13 arbitrages A01–A08/A10–A14 qualifiés dans leurs périmètres, A09/A15/A16–A25 à consolider. Ne pas confondre arbitrages techniques DEV06-01/02 et arbitrages fonctionnels John.
- DEV06-03 génération/catalogues/POR02 et JSON ; DEV06-04 aperçu ; DEV06-05 ressources permanentes ; DEV06-06 persistance/concurrence ; DEV06-07 sécurité ; DEV06-08 recette UX et GAP28 : non commencés dans ce chantier. POR06 global non clos.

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
| A09 | Présence / validité / disponibilité distinctes | Partiel R13 |
| A10 | Correction ciblée EXPLICIT_MIGRATION_REQUIRED, protection conservée | PASS périmètre R02/R03/R11 |
| A11 | Dissociation sans suppression physique | PASS |
| A12 | Blocage sauvegarde du mode incomplet, autres onglets disponibles | PASS |
| A13 | Transaction et révision existantes | PASS sources autorisées et refus |
| A14 | Contrôles limités au lot, pas de génération ni sélecteur | PASS |
| A15 | Tests ciblés sans rejeu historique | En cours R13 |
| A16 | Service administratif dédié lecture seule | Implémenté, CI non acquise |
| A17 | Relire sources persistées côté serveur | idem |
| A18 | Réutiliser validation structurelle native POR01 | idem |
| A19 | Références historiques exactes, pas de substitution | idem |
| A20 | Protections d'accès natives | idem |
| A21 | NOT_HOMOLOGATED explicite | idem |
| A22 | Source vérifiée distincte du rendu | idem |
| A23 | Action explicite, pas de vérification automatique | idem |
| A24 | Résultat lié au joueur et à sa révision | idem |
| A25 | Qualification DH03–DH07 serveur réel et navigateur | idem |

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
| R13 | Diagnostic indépendant des sources | Présence/non vérifiée/non présélection acquis 49547473303 ; extension DH03–DH07 non qualifiée |
CI historique 49538927545 (job 152522580904) 24 tests Node + 9 parcours Chromium PASS, blocage migration caractérisé. 49539568774 (job 152524813961) FAIL attendu erroné d'enregistrement candidat. 49540246112 (job 152527246965) SUCCESS après correction du scénario. 49540613698 (job 152528491121) FAIL import Python ; 49547473303 (job 152552454578) SUCCESS après PYTHONPATH. 49549167409 (job 152558413942) FAIL syntaxe regex, aucune assertion DH exécutée. Une CI DEV06-01 automatique 49538927468 a été déclenchée lors de la modification du workflow historique au début du lot ; terminée avant demande d'arrêt, aucun rejeu supplémentaire.

## Diagnostic DH et prochaines preuves
DH01 absent, DH02 présent non vérifié : acquis ; DH03 invalide structure/contenu, DH04 référence indisponible, DH05 chemin hors périmètre/non autorisé, DH06 non homologué, DH07 source vérifiée (pas rendu disponible) : implémentés, CI attendue. Si lecteur sécurisé rejette sans motif précis, conserver non vérifié ; ne pas inventer une cause. Positive procédurale DH07 dépend homologation. Vérifier sécurité jeton absent/invalide, origine étrangère, méthode non GET, révision obsolète, paramètre injecté, absence mutation lignes et original, affichage réel, action explicite, navigation/invalidation. Les quotas 12/min et 1 simultané sont une décision technique conservatrice, pas une preuve d'exécution ; tests de saturation et réponse tardive/changement de révision en cours restent à évaluer, ne pas les déclarer acquis sur seule inspection. Vérifier distinction DH03–07 par source, sans faire d'un rejet ambigu du lecteur un diagnostic de permission précis. Aucun rendu ni cache nouveau pour diagnostic. Le helper POR05 validateCustomSource est en lecture seule et ne modifie pas le chemin de rendu. Limites du validateur historique d'écriture (PNG/WebP 5 MiB) vs lecture POR05 restent DEV06-05.
Fichiers : src/data-studio/services/portrait-history.mjs ; scripts/data-studio/server.mjs ; admin/data-studio/editors/players.mjs ; src/portraits/por05-images.mjs ; qualification/por06-dev02-history.mjs et .py ; .github/workflows/por06-dev02.yml. Correction actuelle : regex ligne 28 double échappement ; contrôle syntaxique CI ajouté. Ne pas modifier le garde POR01 pour corriger cette erreur.

## Traçabilité fonctionnelle/UX et réserves
D19–24, D35/D47/D49–52 ; CA11/12/14 local, CA13/34/37/38/57/58/64/68 API et intégrité, CA62/UX-CA26 R12 (mode serveur), CA24 historique partiel, CA26 séparation, CA59 refus incompatible dans scénario. UX-A21–40, UX-CA13–23/27 couverture locale ciblée, UX-CA25 API, UX-CA24 et UX-A36 attendent R13. UX-CA83–87 recette transversale selon DEV06-08. Ne pas proclamer conformité globale des 70 CA et 87 UX-CA. Six réserves UX : UX-RES01 résultat sauvegarde interrompue ; 02 reprise sécurisée brouillon après invalidation ; 03 focus reconstructions ; 04 messages/dialogues assistive tech ; 05 interaction aperçu et isolation sauvegarde ; 06 thèmes/espace réduit. PL07.3-CA33 aperçu/gestion manuelle, CA34 résilience consultation partiellement prouvée, CA35 protection originaux cache : conserver preuves et portée. POR01–04 clos dans leurs périmètres ; POR05 partiellement suspendu, R25-04/R25-08-M/MET-E01 et huit dépendances métier suspendues inchangées (voir docs/architecture/por05/suspension-reprise.md), R25-08-D-DEP/R25-09 hors périmètre. R1/R2/R3 historiques préservés. Anomalies SQL target/metric dans conditions/objectives/effects hors périmètre, non corrigées. Pas de contexte métier fictif, nouveau moteur graphique, import/suppression d'originaux, changement de schéma, main ou Jira.

## Prompt prêt pour nouvelle conversation
Amelia, active exclusivement le développeur BMAD et reprends POR06 sur spike/por06-data-studio. Lis _bmad-output/implementation-artifacts/por06-reprise.md puis la dernière section de docs/architecture/por06/qualification-dev06-02.md. Vérifie la tête distante et exclusivement la CI du correctif historique DH03–DH07. Réutilise les preuves acquises, corrige uniquement les défauts constatés, consolide A09/A15/A16–25 et R13 avec les limites d'homologation ; actualise les deux dossiers de reprise. Ne clôture DEV06-02 que si les preuves applicables sont suffisantes et les dépendances explicitement isolées. Ne commence pas DEV06-03, ne modifie ni main ni Jira, ne relance aucun test historique redondant.
