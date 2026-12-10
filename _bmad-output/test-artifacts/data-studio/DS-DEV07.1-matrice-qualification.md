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
| Q01.3 | Blessures | LAB C03/Q01.3, MECH S01/S03 | Face 1 durée 3 puis 2/1/0 ; face 2 durée initiale 2, expiration non suivie explicitement | Partiel | R01 expiration face 2 |
| Q01.4 | Connexions répétées | LAB C01/P01 | Une notification et santé 60 après deux lectures ; autres valeurs non comparées spécifiquement | Partiel | R02 état complet hors marqueurs de lecture |
| Q02.1 | Consommation | LAB Q02.1–4/C02, U01 items | Une unité par face, face 2 comprise, rejeu sans débit | Conforme | — |
| Q02.2 | Six faces | LAB Q02.1–4, MECH S01 | Santé 60 → 50/60/85/100/100/100, variante santé 30 conforme | Conforme | — |
| Q02.3 | Bornes | MECH M02/S01, LAB Q02.1–4 | Santé plafonnée à 0 et 100 par le service commun | Conforme | — |
| Q02.4 | Stock nul | LAB Q02.1–4/C02/P01 | HTTP 400, stock reste 0 ; état complet non comparé autour du refus | Partiel | R03 comparer état complet |
| Q03.1 | Bonus/malus | LAB Q03.1–4, U01 items | Six modificateurs −2…+3 observés | Conforme | — |
| Q03.2 | Déséquipement | LAB Q03.1–4, U01 items | Force revient à 2 avec blessure, 4 sans | Conforme | — |
| Q03.3 | Rééquipement | LAB Q03.1–4/P01 | Face initiale durable malgré face forcée contradictoire | Conforme | — |
| Q03.4 | Cumul | LAB C03/Q01.3, MECH S03 | Force 5, puis 7 à expiration, 4 après retrait | Conforme | — |
| Q04.1 | Acceptation | LAB Q04.1–4, U01 objectives | Fait prématuré refusé ; acceptation avant match ; refus tardif non exercé | Partiel | R04 refuser acceptation tardive |
| Q04.2 | Contributions | LAB Q04.1–4/C03, U01 objectives | Non homologué exclu, doublons ignorés, périmètre match en unitaire | Conforme | — |
| Q04.3 | Paliers | LAB Q04.1–4, U01 objectives | 0/500/1500 PO en PostgreSQL, 3 faits meilleur palier en unitaire | Conforme | — |
| Q04.4 | Règlement répété | LAB Q04.1–4/C03/P01 | Même match rejoué séquentiellement, simultanément et après redémarrage, aucun second crédit | Conforme | — |
| Q05.1 | Création via interface | ADMIN A02, MECH M02/M03, LAB | Huit référentiels via HTTP, résolutions persistantes, fixtures SQL ; quatre parcours navigateur non prouvés | Partiel | R05 configurer quatre contenus via interface |
| Q05.2 | Réutilisation | MECH M05/S01/S02 | Effet partagé, ordre et retrait sans suppression, même service | Conforme | — |
| Q05.3 | CSV | ADMIN C01–C05, LOC L05 | Aller-retour, aperçu, blocage erreurs, rollback réel, conservation lignes absentes | Conforme | — |
| Q05.4 | Intégrité | ADMIN A04/C03, MECH M04/M05 | Références inconnues et suppression utilisée refusées | Conforme | — |
| Q06.1 | FR/EN | LOC L03/L07 | API/module navigateur avec adaptateur DOM correct, affichage réel non observé | Partiel | R06 affichage réel FR/EN |
| Q06.2 | Variables | LOC U01/L03/L05/L07 | Variables, nombres, pluriels vérifiés | Conforme | — |
| Q06.3 | Repli | LOC U01/L02/L03/L04 | EN, clé technique, indicateur missing et couverture ; signalement réel non observé | Partiel | R07 signalement/repli navigateur |
| Q06.4 | État métier | LOC L07/L08/L09 | Module sans appel métier, SHA256 22 tables identique ; parcours réel non observé | Partiel | R08 état et requêtes navigateur |

## Bilan
16 conformes, 8 partiels, 0 échec constaté. Compter uniquement les écarts de preuve, pas rejouer les contrôles complets.

## DS-DEV07.2
Banc résiduel R01–R04 sur nouvelles sessions bb_test : durée face 2, comparaison état métier hors lecture de notification, refus stock nul sans mutation, refus acceptation tardive sans mutation. Aucun rejeu des six faces.
R05–R08 : serveur éphémère avec pool bb_test et catalogues temporaires ; configurer bagarre, potion, talisman, sponsor/objectif via navigateur sans SQL ; affichage FR/EN, repli EN/clé technique, état identique et absence de requête métier lors du changement de langue. Captures ou traces minimales (fixture/action/attendu/observé/statut). Ne pas utiliser instance normale, ni écrire bb ou catalogues réels. Vérifications visuelles PC ciblées, aucun redesign.
DS-DEV07.3 distinct : non-régression projet, Labs et builds autonomes, exports, géographie, absence de secrets. DS-DEV07.4 consolidation après preuves. Aucun développement moteur, main ou Jira.

## Validation du porteur
DS-DEV07.1, matrice et R01–R08 validés. DS-DEV07.2 autorisé : seulement les preuves résiduelles, sans rejouer les contrôles acquis.
