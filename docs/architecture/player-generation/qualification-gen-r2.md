# Qualification GEN R2 — création automatique avec portrait

Base : `db44bd6d61f7e56679d491b6d4eb452f2f5b7749`. Périmètre : branche `spike/player-generation`, humain masculin homologué, 860 configurations démontrées, 125 références artistiques, aucune modification graphique. Référentiel fonctionnel R2 §11 ; A01–A04 validés. Aucun déploiement, aucun rejeu des campagnes historiques.

## Intégration
Le tirage initial conserve la répartition entière acceptée. La génération n'accepte qu'une configuration production de référence active, composée par V2 en PNG maître 512 × 512 RGBA puis décodée et comparée aux pixels d'origine ; empreintes SHA-256 du PNG, des pixels et de la configuration associées à l'aperçu. La dérogation POR03 demeure autorisée. Les exclusions sont explicites, sans substitution ni nouveau tirage implicite. La confirmation ordinaire vérifie la révision, l'identité et le contrat d'écriture puis insère atomiquement le sous-lot admissible. Aucun joueur sans portrait. Le registre historique et les 44 champs restent inchangés. Le compte rendu final indique les effectifs demandés, créés et écartés par sexe et les diagnostics. Les reçus non vides restent récupérables après redémarrage. Pour zéro admissible, aucun joueur ni reçu SQL (contrainte historique cardinalité 1..1000) : résultat explicite en session, réitération bornée en mémoire ; la récupération après redémarrage n'est pas garantie. Le propriétaire a explicitement confirmé le 16 décembre 2026 : « Oui, aucun joueur ni reçu SQL pour un lot vide ». Résultat vide vérifiable pendant la session ; après redémarrage, l'aperçu expire. Aucune migration DDL.

CA42 : génération différée abandonnée par A04 ; non applicable R2, sans transformation en PASS historique. Les joueurs existants restent inchangés. GAP12 et les limites antérieures restent ouvertes selon leurs dossiers. POR07/POR08 restent suspendus.

## Preuves ciblées — 8/8 PASS

Commit qualifié : [`cddbfa4550b66864bfd21d64448462b9cfd7b737`](https://github.com/JeanLamora75/BB/commit/cddbfa4550b66864bfd21d64448462b9cfd7b737). [CI 49747878642](https://github.com/JeanLamora75/BB/actions/runs/49747878642) — succès, [journal du job 153251808147](https://github.com/JeanLamora75/BB/actions/runs/49747878642/job/153251808147). La première CI 49747594254 s'est arrêtée sur le sélecteur Chromium exact d'une cellule contenant aussi les détails ; seul le sélecteur de test a été corrigé dans le commit qualifié, sans changement fonctionnel. Pas de rejeu historique.
| Preuve | Objet | État |
|---|---|---|
| R2-P01 | Chromium : création partielle, annulation et zéro, compte rendu | PASS |
| R2-P02 | V2 réelle, persistance PostgreSQL exacte des 44 champs, ratio | PASS |
| R2-P03 | Reçu non vide durable, intégrité, idempotence | PASS |
| R2-P04 | Femme indisponible et orque candidat exclus sans substitution | PASS |
| R2-P05 | Échec de composition injecté au processus natif CI | PASS |
| R2-P06 | Rejet SQL et rollback du sous-lot | PASS |
| R2-P07 | Changement de référence graphique, refus en confirmation | PASS |
| R2-P08 | Contrats de reçus historiques, permissions et joueur préexistant | PASS |

**CA37 R2 : PASS**, composition réelle et persistance exacte sur PostgreSQL isolé (R2-P02). Les 48 acquis, preuves Windows WIN01–05, GEN-DEV01–03, CA50-P01–06, POR01–06 et HOM-ACT-P01–05 sont conservés sans rejeu ni réécriture. La preuve R2 ne remplace pas les campagnes liées aux versions historiques.

## Matrice consolidée R2

| Critère | État R2 | Preuve et portée |
|---|---|---|
| CA05 | PASS | Tirage masculin antérieur conservé ; R2-P02 démontre la persistance d'un sous-lot exclusivement masculin de deux joueurs homologués ; R2-P01/P06 démontrent le tirage 100 % masculin. |
| CA06 | PASS conditionnel R2 | R2-P04 : identité féminine indisponible, zéro joueur ; preuve de tirage R1 conservée. Ne démontre pas une création féminine positive et ne l'autorise pas avant homologation. |
| CA07 | PASS | R2-P02 : 3 demandés, répartition entière 2 H/1 F, 2 H créés et 1 F exclue, aucune compensation. |
| CA36 | PASS maintenu | R2-P02 : 44 champs exacts, horodatages SQL. |
| CA37 | PASS | R2-P02 : configuration production autorisée, composition native V2 512 × 512 RGBA vérifiée, empreintes, identité et persistance exacte. |
| CA38–39 | PASS | R2-P04 : catalogue candidat orque / féminin indisponible, zéro création et diagnostic. |
| CA40 | PASS | R2-P05 : erreur de composition contrôlée au processus natif, joueur exclu, zéro insertion. |
| CA41 | PASS | R2-P02/P04 : aucun remplacement de sexe ou de race. |
| CA42 | N/A | A04 : génération différée abandonnée ; preuve R1 partielle inchangée. Aucun PASS artificiel. |
| CA43–44 | PASS maintenu | R2-P01/P02 : aperçu et annulation sans insertion ; preuve antérieure du nouveau tirage conservée. |
| CA45 | PASS | R2-P02 : sous-lot de l'aperçu persisté à l'identique, joueur exclu absent de PostgreSQL. |
| CA46 | PASS | R2-P06 : erreur sur deuxième joueur, rollback total des joueurs admissibles et absence de reçu. |
| CA47 | PASS maintenu | R2-P03/P04 : réitération sans doublon ; preuve historique de concurrence conservée. |
| CA48 | PASS maintenu | R2-P07 : référence graphique devenue indisponible au moment de confirmer, refus sans insertion. |
| CA49 | PASS maintenu | R2-P08 : jeton obligatoire et joueur historique inchangé ; protections applicatives et preuves antérieures conservées. |
| CA50 | PASS | R2-P01/P02/P03/P04/P05/P06/P08 : rapport exact et authentifié, zéro explicite, non-vide récupérable après redémarrage, anciens reçus récupérables, aucune réussite annoncée après rollback. Lot vide sans reçu SQL explicitement accepté par le propriétaire. |

Autres critères : preuves R1 conservées, aucune campagne rejouée. Bilan R2 **49 critères applicables conformes (dont CA06 sous condition d'éligibilité R2) + CA42 non applicable**, soit 50 identifiants suivis, pas 50 PASS. Pas d'homologation d'une autre identité. Qualification globale R2 clôturée dans ce périmètre, sans déploiement réel. GAP12 reste ouvert ; les limites et préconditions de production antérieures demeurent.
