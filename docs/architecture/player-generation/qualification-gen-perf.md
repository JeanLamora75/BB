# GEN-PERF01–08 — Qualification définitive sur périmètre mesuré

Date : 2026-12-16. Branche : spike/player-generation. Moteur gelé au commit 66ae72d79fa0bf6c0687256e37168910379a302a. Clôture avec réserves explicitement validée par le propriétaire. Consolidation synthétique, sans rejeu.

## Preuves et résultats
Trois campagnes de prévisualisation : 483/483 chacune, soit 1449/1449 générations admissibles (pas 1449 insertions SQL). Les deux premières campagnes et PERF07 sont reprises des bilans précédemment validés ; leurs CSV originaux ne sont pas réarchivés ici. Temps médians en secondes :

| Lot | Initial | PERF01–06 | PERF07 | Objectif |
|---:|---:|---:|---:|---:|
| 1 | 2,84 | 0,146 | 0,146 | 0,5 |
| 10 | 3,81 | 1,212 | 1,1094 | 1 |
| 50 | 10,02 | 6,412 | 2,3227 | 3 |
| 100 | 17,91 | 12,687 | 4,5414 | 6 |

PERF07, essais en ms : 1 = 2084,7 / 137,2 / 146 ; 10 = 2146,2 / 1109,4 / 945,6 ; 50 = 4089,2 / 2262,3 / 2322,7 ; 100 = 3960,6 / 4795,8 / 4541,4. Objectif principal atteint 3/3 ; gain global 74,6 %, facteur 3,94. Gain vs PERF01–06 : 64,2 % sur 100. Coût moyen par joueur du lot 100 : 45,4 ms (pas une mesure isolée du coût marginal).

## PERF08 — PC réel
Source originale : BB-Qualification-PERF08-20261216T145028-5d495f8f.csv, 20 lignes OK, relues lors de la consolidation. Transcription intégrale des valeurs numériques (ms), dans l'ordre des essais :
- Studio PNG 128, lot 10 : 53,9 / 45,7 / 45,6.
- Studio PNG 512, lot 10 : 56,5 / 57,1 / 56.
- Lab humain exploratoire, sélection 50 : 34,2 / 2,5 / 2,6.
- Lab humain exploratoire, rendu PNG séquentiel 50 : 4361,8 / 3950,6 / 3889,5.
- SQL confirmation service avec ROLLBACK, lots 1/10/50/100 : 90,6 / 108,7 / 230,3 / 351,6.
- SQL corps transaction hors COMMIT, mêmes lots : 82,5 / 106 / 227,3 / 342,3.

60 consultations PNG, 150 sélections et 150 rendus Lab, 161 insertions temporaires et quatre reçus vérifiés avant annulation ; absence vérifiée après ROLLBACK selon le rapport. Les lignes corps transaction ne constituent pas une seconde campagne d'insertion. Les anciennes erreurs 404 du benchmark sont résolues. Comparaison Lab/Studio indicative, catalogues et périmètres différents. Estimations preview + confirmation : 0,237 / 1,218 / 2,553 / 4,893 s ; pas des mesures bout en bout ni COMMIT durable.

## Statut
PERF01 moteur permanent ; PERF02 références en mémoire ; PERF03 lots ; PERF04 redondances ; PERF05 compression ; PERF06 transfert binaire : qualifiés dans la chaîne intégrée. PERF07-A pool borné de workers persistants ; B réutilisation des caches par worker (pas de mémoire Python partagée présumée) ; C vérification PNG concurrente ; D écritures concurrentes ; E comparaison : clôturés sur périmètre mesuré. PERF08 clôturé avec réserves. Les gains individuels ne sont pas isolés.
GEN-ANO01 affichage fonctionnel rétabli, consultation confirmée ; persistance après redémarrage non démontrée par ce CSV. GEN-ANO02 clôturé sur périmètre mesuré.

## Réserves maintenues
1. COMMIT durable non mesuré ; une seule confirmation par taille.
2. Lot 10 : dépassement médian de 109,4 ms ; premier essai lot 50 au-delà de 3 s.
3. Initialisation à froid plus lente ; cause précise non isolée.
4. Non-régression exhaustive des quatre races non démontrée par PERF08 seul ; conserver GEN-EXT et R2, sans rejouer leurs preuves.
5. Les réserves POR05/POR06, GAP12, GAP28 et POR07/POR08 restent indépendantes ; aucune promotion ni clôture implicite.

## Traçabilité
- [Rétablissement des PNG](https://github.com/JeanLamora75/BB/commit/bb5d6cf4fa8bba9aff641c1bb4e6aa65a194d157)
- [PERF01–06](https://github.com/JeanLamora75/BB/commit/17bcd3f3999ac8c71270bfbbfbc70623002b8738)
- [PERF07](https://github.com/JeanLamora75/BB/commit/66ae72d79fa0bf6c0687256e37168910379a302a)
- [GEN-EXT](qualification-gen-ext.md) et [GEN R2](qualification-gen-r2.md) inchangés : quatre races masculines, 860 configurations humaines, 44 champs, aucune substitution, PNG vérifiés, reçus et atomicité.
Aucun nouveau test, aucune modification du moteur, de main, Jira ou des joueurs lors de cette clôture.
