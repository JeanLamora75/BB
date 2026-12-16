# Qualification GEN R2 — création automatique avec portrait

Base : `db44bd6d61f7e56679d491b6d4eb452f2f5b7749`. Périmètre : branche `spike/player-generation`, humain masculin homologué, 860 configurations démontrées, 125 références artistiques, aucune modification graphique. Référentiel fonctionnel R2 §11 ; A01–A04 validés. Aucun déploiement, aucun rejeu des campagnes historiques.

## Intégration
Le tirage initial conserve la répartition entière acceptée. La génération n'accepte qu'une configuration production de référence active, composée par V2 en PNG maître 512 × 512 RGBA puis décodée et comparée aux pixels d'origine ; empreintes SHA-256 du PNG, des pixels et de la configuration associées à l'aperçu. La dérogation POR03 demeure autorisée. Les exclusions sont explicites, sans substitution ni nouveau tirage implicite. La confirmation ordinaire vérifie la révision, l'identité et le contrat d'écriture puis insère atomiquement le sous-lot admissible. Aucun joueur sans portrait. Le registre historique et les 44 champs restent inchangés. Le compte rendu final indique les effectifs demandés, créés et écartés par sexe et les diagnostics. Les reçus non vides restent récupérables après redémarrage. Pour zéro admissible, aucun joueur ni reçu SQL (contrainte historique cardinalité 1..1000) : résultat explicite en session, réitération bornée en mémoire ; la récupération après redémarrage n'est pas garantie. Arbitrage de durabilité du résultat vide à confirmer.

CA42 : génération différée abandonnée par A04 ; non applicable R2, sans transformation en PASS historique. Les joueurs existants restent inchangés. GAP12 et les limites antérieures restent ouvertes selon leurs dossiers. POR07/POR08 restent suspendus.

## Preuves ciblées (à qualifier sur la nouvelle CI uniquement)
| Preuve | Objet | État |
|---|---|---|
| R2-P01 | Chromium : création partielle, annulation et zéro, compte rendu | À exécuter |
| R2-P02 | V2 réelle, persistance PostgreSQL exacte des 44 champs, ratio | À exécuter |
| R2-P03 | Reçu non vide durable, intégrité, idempotence | À exécuter |
| R2-P04 | Femme indisponible et orque candidat exclus sans substitution | À exécuter |
| R2-P05 | Échec de composition injecté au processus natif CI | À exécuter |
| R2-P06 | Rejet SQL et rollback du sous-lot | À exécuter |
| R2-P07 | Changement de référence graphique, refus en confirmation | À exécuter |
| R2-P08 | Contrats de reçus historiques, permissions et joueur préexistant | À exécuter |

CA37 et les critères impactés : non clôturés par cette préparation. Les 48 acquis, preuves Windows WIN01–05, GEN-DEV01–03, CA50-P01–06, POR01–06 et HOM-ACT-P01–05 sont conservés sans rejeu ni réécriture. La preuve R2 ne remplace pas les campagnes liées aux versions historiques.
