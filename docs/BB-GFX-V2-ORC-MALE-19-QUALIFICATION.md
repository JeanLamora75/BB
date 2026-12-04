# BB-GFX V2 — Qualification technique du lot orc masculin (19 assets)

Date : 2026-12-04. Responsable technique : Winston (Architecte BMAD). **Qualification exploratoire partielle ; aucune homologation.**

## Périmètre et immutabilité

- Source de vérité : `main` au commit `8dc9fd7bbec86d9a17545ec0a6ee2708ce5a8bc0`.
- Travail isolé sur `chore/orc-male-19-assets-qualification-20261204`.
- Catalogue : `scripts/portraits/v2/catalogues/orc-male-face-v1.json`.
- 19 composants : E01–E06, N01–N06, B01–B06, T01. 18 manifestes exploratoires (aucun manifeste T01).
- Aucun PNG d'asset, masque original, asset humain, fichier de registre ou ticket Jira modifié. Aucun changement de `main`.

## CI vérifiées

| Exécution | Source | Conclusion |
|---|---|---|
| [47371940675](https://github.com/JeanLamora75/BB/actions/runs/47371940675) | qualification graphique, commit source | SUCCESS |
| [47371941172](https://github.com/JeanLamora75/BB/actions/runs/47371941172) | qualification globale de main (3 jobs) | SUCCESS |
| [47372936576](https://github.com/JeanLamora75/BB/actions/runs/47372936576) | première qualification dédiée | SUCCESS |
| [47373292545](https://github.com/JeanLamora75/BB/actions/runs/47373292545) | qualification dédiée définitive | SUCCESS |

Le commit exact de l'exécution finale est `461dd32b4f127c8364e3ee5d76563f398b950089`. Exécution sur clone GitHub Actions, dépendances V2 verrouillées et fichiers lus depuis le commit exact, non depuis une reconstruction graphique par IA.

## Résultats matériels

| Contrôle | Constat |
|---|---|
| Empreintes du lot importé | 62/62 SHA-256 conformes aux fichiers du commit |
| Source orc native | SHA-256 `4f94b586ed1b4aeb47b08f46625adf50b676188b98d80b83cf3953ccb1751f7a` |
| Source orc RGBA | SHA-256 `e061e17de86eb7276fe0868da34260718dee02608da9add40aff9bc9be30caed` |
| Validation du gabarit | 4/4 tests unitaires réussis |
| PNG de composants | 19/19, RGBA 512x512 |
| Masques de support | 19/19, mode L 512x512, alpha identique |
| Manifestes exécutés avec la CLI V2 | 18/18 réussis, statut exploratoire |
| Visages sans défenses | 216 |
| Visages avec T01 | 216 |
| Résultats Pillow | 432/432 SHA-256 de pixels RGBA distincts |
| Différences RGBA hors union des supports | 0 |
| Contact sheets | 12 planches couvrant les 432 visages |
| Exemples pleine résolution | 12 PNG, plus les 18 productions V2 |
| Chevauchements | 432/432 cas comportent au moins un chevauchement ; 1076 événements de superposition détectés durant l'assemblage |
| Politique d'ordre exploratoire | Standard 350 ; exception E05 72 ; exception N03/B01 hors E05 10 |
| ZIP de preuves final | 174 fichiers dans l'archive, 170 entrées SHA d'artefacts toutes vérifiées, intégrité ZIP vérifiée |
| Empreinte ZIP final | `c81a2d61b4fa241734c036b42edcc38bb69570dd80e070e85b2c2f048b0d4bc7` |
| Artifact GitHub | [orc-male-19-assets-432-evidence (ID 15861495263)](https://github.com/JeanLamora75/BB/actions/runs/47373292545) ; rétention CI 30 jours |

**Attention** : une réussite de l'exécution technique et un ordre reproduit sans erreur n'impliquent pas une compatibilité ou une anatomie certifiée.

## Bloquants non corrigés silencieusement

1. **T01** : un seul calque pour deux racines d'ancrage prévues, `(222,275)` et `(290,275)` ; les deux valeurs alpha sont nulles aux racines. Le contrat `anchored-overlay` requiert un ancrage par calque. Nécessite séparation non destructive ou évolution explicite du contrat suivie d'une revue.
2. **BB-GFX-28 et BB-GFX-18** : les bouches B01–B06 ont uniquement des masques `support` dérivés de l'alpha. Absence de masques anatomiques indépendants `essential` et `opening` ; le contrôle d'absence de changement hors support n'atteste pas l'absence de peau importée.
3. **Ordres de couches** : les exceptions N03/B01 et E05 sont reproductibles, mais non homologuées comme politique globale. Tous les cas ont des chevauchements ; il faut une politique de précédence et de protection anatomique explicite, puis une évaluation des 432 portraits.
4. **N01** : fragments d'ivoire possibles aux bords inférieurs ; revue visuelle spécialisée requise sans altération des sources validées.
5. **Origine et compatibilité** : écarts historiques BB-GFX-03/15/22 à instruire, profils compatibles `candidate`, validation artistique individuelle enregistrée mais pas de validation exhaustive de 432 combinaisons.
6. **Publication/durabilité** : le ZIP CI expirera. Tant qu'aucune sauvegarde pérenne vérifiée et liée aux approbations n'est archivée, BB-GFX-42/43/44/46 restent bloquées.

## Revue des 46 règles BB-GFX

Cette classification représente **des preuves techniques de périmètre**, pas une déclaration de conformité normative intégrale. Chaque règle a une entrée détaillée dans `qualification.json` de l'artifact final.

- **PASS partiel, 12** : 01, 07, 09, 10, 13, 16, 17, 27, 34, 35, 41, 45.
- **BLOCKED, 13** : 03, 18, 22, 25, 28, 29, 30, 31, 33, 42, 43, 44, 46.
- **PENDING_HUMAN, 14** : 04, 05, 06, 08, 11, 12, 15, 19, 20, 21, 23, 24, 36, 39.
- **NOT_RUN, 7** : 02, 14, 26, 32, 37, 38, 40.

## Statuts distincts

| Axe | Statut |
|---|---|
| Intégrité et assemblage technique ciblé | PASS |
| Homologation technique complète | INCOMPLETE |
| Validation artistique des 19 assets | APPROVED_IN_CHAT |
| Validation artistique de chaque combinaison | INCOMPLETE |
| Compatibilité | BLOCKED |
| Publication d'assets modifiés | NON EFFECTUÉE |
| Conservation de `main`, humains et Jira | PRÉSERVÉE |

## Suite recommandée

Maintenir les 19 composants et les 18 manifestes en `candidate`. Produire et faire approuver séparément : masques buccaux indépendants ; contrat T01 à deux racines ; politique d'occultation et protections ; contrôle N01 ; revue des exceptions historiques ; matrice de compatibilité et validation humaine complète ; archivage pérenne avec SHA-256. Aucune fusion vers `main` ni mutation Jira avant autorisation explicite.
