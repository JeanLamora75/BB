# DS-DEV07.1 — Matrice des 24 contrôles DS05
10 décembre 2026 — Amelia. Source : checkpoint-ds05/05-qualification.md (Winston), décision ultérieure EN langue de référence. Aucun test rejoué. Conforme = preuve suffisante ; Partiel = lacune de preuve, non échec constaté.

## Preuves
ADMIN : DS-DEV03, 10/10, qa_08a018be34624f7f87b0b248f27c4d54, qualify-admin.mjs.
MECH : DS-DEV04, 12/12 groupes, 17/17 unitaires, qm_39f1f0f71f2d427bb701dd51ec2c99bb, qualify-mechanics.mjs.
LAB : DS-DEV05, 13/13, 12/12 unitaires, lab_ea9e248ce0fc4710b378fb6544a6b064, P01 redémarrage OK, qualify-laboratory.mjs, clôture 9fe0bd0a51da0e21cce17be3f8b41404b559a4e5.
LOC : DS-DEV06, 10/10, 17/17 unitaires, qualify-localization.mjs, clôture DS-DEV06.5, empreintes identiques.
TR : DS-DEV02, 8/8, tr_eb8fd9c152e2492fb5914af2ffe570a0, preuve transactionnelle complémentaire.
Rapports Windows transmis par le porteur rapprochés des assertions des scripts ; aucune exécution indépendante. Fixture DS05 : Crânes Rouges, Gorbad santé 100 force 4 réputation 10, 1000 PO, deux potions, talisman ; MECH variantes de santé initiale ; ADMIN fixtures isolées ; LOC copies temporaires, SQL lecture seule.

| ID | Contrôle | Preuve | Observé et limite | Statut | Résidu |
|---|---|---|---|---|---|
| Q01.1 | Éligibilité | LAB Q01.1, U01 events | in_match refusé, probabilité négative/rejeu, carence J+6 et réussite J+7 ; autre déclencheur refusé en unitaire | Conforme | — |
| Q01.2 | Six faces | LAB Q01.2, MECH S01 | Six triplets santé/force/réputation et durées initiales attendus | Conforme | — |
| Q01.3 | Blessures | LAB C03/Q01.3, MECH S01/S03 + R01 | R01 : face 2 expiration après deux matchs, rapport OK | Conforme | — |
| Q01.4 | Connexions répétées | LAB C01/P01 + R02 | R02 : deux connexions, état intégral hors lecture inchangé, rapport OK | Conforme | — |
| Q02.1 | Consommation | LAB Q02.1–4/C02, U01 items | Une unité par face, face 2 comprise, rejeu sans débit | Conforme | — |
| Q02.2 | Six faces | LAB Q02.1–4, MECH S01 | Santé 60 → 50/60/85/100/100/100, variante santé 30 conforme | Conforme | — |
| Q02.3 | Bornes | MECH M02/S01, LAB Q02.1–4 | Santé plafonnée à 0 et 100 par le service commun | Conforme | — |
| Q02.4 | Stock nul | LAB Q02.1–4/C02/P01 + R03 | R03 : refus stock nul, état et reçus identiques, rapport OK | Conforme | — |
| Q03.1 | Bonus/malus | LAB Q03.1–4, U01 items | Six modificateurs −2…+3 observés | Conforme | — |
| Q03.2 | Déséquipement | LAB Q03.1–4, U01 items | Force revient à 2 avec blessure, 4 sans | Conforme | — |
| Q03.3 | Rééquipement | LAB Q03.1–4/P01 | Face initiale durable malgré face forcée contradictoire | Conforme | — |
| Q03.4 | Cumul | LAB C03/Q01.3, MECH S03 | Force 5, puis 7 à expiration, 4 après retrait | Conforme | — |
| Q04.1 | Acceptation | LAB Q04.1–4, U01 objectives + R04 | R04 : acceptation tardive refusée, état identique, rapport OK | Conforme | — |
| Q04.2 | Contributions | LAB Q04.1–4/C03, U01 objectives | Non homologué exclu, doublons ignorés, périmètre match en unitaire | Conforme | — |
| Q04.3 | Paliers | LAB Q04.1–4, U01 objectives | 0/500/1500 PO en PostgreSQL, 3 faits meilleur palier en unitaire | Conforme | — |
| Q04.4 | Règlement répété | LAB Q04.1–4/C03/P01 | Même match rejoué séquentiellement, simultanément et après redémarrage, aucun second crédit | Conforme | — |
| Q05.1 | Création via interface | ADMIN/MECH + captures R05 + vérification SQL finale | Cinq fiches persistantes, sponsor et paliers conformes ; anomalie métrique réparée, validation serveur 8/8 | Conforme | Sélecteur corrigé, nouveau parcours navigateur non rejoué |
| Q05.2 | Réutilisation | MECH M05/S01/S02 | Effet partagé, ordre et retrait sans suppression, même service | Conforme | — |
| Q05.3 | CSV | ADMIN C01–C05, LOC L05 | Aller-retour, aperçu, blocage erreurs, rollback réel, conservation lignes absentes | Conforme | — |
| Q05.4 | Intégrité | ADMIN A04/C03, MECH M04/M05 | Références inconnues et suppression utilisée refusées | Conforme | — |
| Q06.1 | FR/EN | LOC L03/L07 + R06 | R06 : captures navigateur FR/EN, potion traduite et laboratoire bilingue | Conforme | — |
| Q06.2 | Variables | LOC U01/L03/L05/L07 | Variables, nombres, pluriels vérifiés | Conforme | — |
| Q06.3 | Repli | LOC U01/L02/L03/L04 + R07 | R07 : repli EN et indication manquante observés, description métier si deux langues absentes ; clé technique conservée en mode avancé | Conforme | — |
| Q06.4 | État métier | LOC L07/L08/L09 + R08 | R08 : empreintes 22 tables identiques, absence de nouvelles requêtes confirmée par porteur | Conforme | — |

## Bilan
24 conformes, 0 partiel, 0 échec non résolu dans le périmètre qualifié. Compter uniquement les écarts de preuve, pas rejouer les contrôles complets.

## DS-DEV07.2
Banc résiduel R01–R04 sur nouvelles sessions bb_test : durée face 2, comparaison état métier hors lecture de notification, refus stock nul sans mutation, refus acceptation tardive sans mutation. Aucun rejeu des six faces.
R05–R08 : serveur éphémère avec pool bb_test et catalogues temporaires ; configurer bagarre, potion, talisman, sponsor/objectif via navigateur sans SQL ; affichage FR/EN, repli EN/clé technique, état identique et absence de requête métier lors du changement de langue. Captures ou traces minimales (fixture/action/attendu/observé/statut). Ne pas utiliser instance normale, ni écrire bb ou catalogues réels. Vérifications visuelles PC ciblées, aucun redesign.
DS-DEV07.3 distinct : non-régression projet, Labs et builds autonomes, exports, géographie, absence de secrets. DS-DEV07.4 consolidation après preuves. Aucun développement moteur, main ou Jira.

## Validation du porteur
DS-DEV07.1, matrice et R01–R08 validés. DS-DEV07.2 autorisé : seulement les preuves résiduelles, sans rejouer les contrôles acquis.

## Résultats DS-DEV07.2
R01–R04 : 4/4 OK, sessions lab_ceb3babcc19d4930ac79cfbf5f01edd5, lab_3e7bf95eaee44af7bd13939ca0d02359, lab_92a91d6f612e4c6f86014c646e37d335. R06–R08 validés par le porteur. R08 SHA256 avant/après 28c161917d89f4f3739699ea9d494ff0a257f87390982d04d94926d968a69bb3 ; observation réseau confirmée oralement. R05 captures : événement, potion et talisman uiq_fa6b89e388b7, sponsor/objectif codes générés dans session uiq_00f340ab9d77, deux effets de sessions différentes (500/1500). Catalogues temporaires perdus à fermeture normale ; preuve de nom par captures. Dernier contrôle SQL en lecture seule exécuté par le porteur : OK. Aucun rejeu.

## Clôture DS-DEV07.2 — 10 décembre 2026
R05 : première vérification a confirmé événement et deux objets ; diagnostic ultérieur a identifié la métrique française au lieu de opponent_deaths. Correctif aba11dc3194ded6ea444ebb31adabb044cf1e162 : listes fermées et validation serveur ; 8/8 tests références, réparation ciblée bb_test OK, vérificateur R05 OK, correspondance unique sponsor spo_8ca1387329ce4f389a53aa6bc56db6d8 / objectif obj_40586c82eb064f91aa85e5978d638b03, récompenses 500/1500. Captures antérieures + persistance après réparation + test validation ; nouveau formulaire corrigé non rejoué au navigateur. R01–R08 consolidés ; clôture fonctionnelle DS-DEV07.2. Aucun test historique rejoué pour cette clôture.
