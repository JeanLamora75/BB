# T03 — Cible du blitzeur — état de production candidat

Date : 2026-12-02
Statut : **prototype artistique à valider** ; non homologué.
Lot validé pour production individuelle : T03, T06, T13, T15, T16, T18, T20 ; une seule entrée à la fois.

## Source anatomique
- PNG d'origine fourni par le porteur : `human-male-base-original.png`, RGBA 1254 × 1254.
- SHA-256 recalculé avant et après : `17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844` ; inchangé.
- Empreinte Git blob locale : `0c7a9218217bf09fb4339e338b8bc6ac70a14901` ; identique au blob de `assets/portraits/species/human/male/base/human-male-base-original.png`.
- Source artistique éditée par IA exclusivement pour le motif isolé ; ni les portraits de contrôle ni les planches finales n'ont été générés par IA.
- Source/masque/cadrage : ROI artistique source (625,518)-(773,644) en 1254 px, extraction d'encre sombre, miroir et redimensionnement de préparation du seul composant vers 512 px ; dépôt final local (197,227), support (197,227)-(237,263).

## Production locale réelle
- Calque `T03-layer.png` : 512×512 RGBA transparent ; SHA-256 `9b83ccd5bb9d489338a120373b48194351d3061601fdfb718a8b39ddb4cf15f1`.
- Quatre composites faits par Python/Pillow depuis les vrais PNG du gabarit et les cinq catégories de composants du catalogue de la CI historique P06-v2 (run 46931982113, artefact 15632973654). L'archive d'origine a passé le contrôle CRC. Les quatre recompositions **sans tatouage** ont été vérifiées identiques pixel pour pixel aux références du run.
- Le tatouage a été composé sur l'anatomie, avant les calques des yeux, sourcils, nez, bouche et coiffure, pour respecter les occultations.
- Les différences RGBA **hors support alpha du tatouage sont nulles sur les quatre sorties**. Les quatre masques d'ouverture buccale historiques sont restés identiques.

| Face | Yeux | Sourcils | Nez | Bouche | Coiffure | Pixels hors tatouage modifiés |
|---|---|---|---|---|---|---|
| B01 | E01 | S01 | N01 | B01 | C02 | 0 |
| B03 | E04 | S03 | N05 | B03 | C07-v4 | 0 |
| B07 | E03 | S06 | N09 | B07-v2 | C11 | 0 |
| B10 | E06 | S08 | N10 | B10 | C12-v6 | 0 |

- Planche Python/Pillow `T03-four-assemblages.png` SHA-256 : `cefae19588e8f25f49f08a4dffe65651933c99e5de3b6d0849906d7c7f06be2e`.

## Murat — état des gates
**PASS local observé** : identité anatomie, SHA-256 avant/après, CRC archive source, quatre recompositions des références identiques, 4×5 variantes réellement distinctes, RGBA 512², zéro pixel modifié hors encre, masques ouverture buccale préservés.
**NON EXÉCUTÉ / NON HOMOLOGUÉ** : autres carnations ; masque de cicatrices, compatibilité pilosités multiples, casques et armures ; revue CI du commit T03 ; validation artistique de l'utilisateur ; confirmation SC13 ; validation BB-GFX-01 à 46 totale.

## Livraison et sauvegarde
Les PNG T03, masques, scripts et audits ont été conservés **localement** pendant cette exécution. Leurs octets n'ont pas été transférés ni vérifiés sur GitHub : ce document consigne l'état, **ne constitue pas une sauvegarde pérenne graphique BB-GFX-45/46**. Ne pas inscrire ce composant au catalogue des homologués. Ne pas produire T06 avant validation artistique T03 et traitement de la sauvegarde. Aucun ZIP global créé (BB-GFX-42 : fin de lot).
