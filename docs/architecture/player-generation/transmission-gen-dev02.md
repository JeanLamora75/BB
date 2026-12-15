# Transmission GEN-DEV01 → GEN-DEV02

Amelia — 15 décembre 2026 — transmission préparée, GEN-DEV02 non commencé.

## Sources et acquis
- Référentiel fonctionnel original : [referentiel-fonctionnel.md](referentiel-fonctionnel.md) (38 décisions, 50 critères, 44 champs, huit stories, trois lots, quatre campagnes).
- [Qualification GEN-DEV01](qualification-gen-dev01.md) : 30 acquis ciblés / 34 ; CA20, CA36, CA42 partiels et CA37 ouvert. Huit groupes de tests réussis cumulés.
- CI 49633168265 : quatre sous-tests acquis, échec graphique corrigé par CI 49634043774 ; CI 49635842143 : P01–P03 SUCCESS.
- Dernier commit de preuve : 7342d7b35872c3a458d5ac2a919505434ebe7232 ; branche spike/player-generation.
- Moteur : src/data-studio/services/player-generation.mjs. Lot en mémoire figé, UUID et empreinte de révision, 42 valeurs ; deux horodatages SQL à l'insertion. Pas d'INSERT ni interface dans GEN-DEV01.

## Mission future (sur autorisation explicite)
GEN-DEV02 exclusivement : stories GEN-S01 et GEN-S07, CA01–08 et CA43–49. Préserver les preuves acquises, ne pas rejouer les huit sous-tests sans justification. Réutiliser les mécanismes natifs Data Studio et les autorisations existantes.

- Formulaire race/poste compatible/quantité/ratio ; limite configurable, validation explicite de la répartition entière lorsque nécessaire.
- Prévisualisation exacte sans insertion, nouveau tirage complet, annulation sans persistance, confirmation du lot figé sans nouveau tirage.
- Transaction atomique ; protection durable contre doubles validations et réponse perdue ; contrôler la révision des référentiels au moment de la confirmation et les autorisations. Les UUID et l'empreinte seuls ne démontrent pas l'idempotence.
- Qualifier CA20 (destinations SQL réelles sans restriction raciale) et CA36 (44 champs, horodatages et contraintes) dans le périmètre d'intégration. Isoler CA42 : association différée réelle sans mutation des autres champs, à traiter dans le périmètre autorisé ou à reporter explicitement ; CA37 : positif impossible sans catalogue homologué, ne pas contourner les protections.
- Aucun profil sportif nain, aucune configuration candidate persistée, aucune substitution masculine/féminine. Les joueurs sans portrait restent autorisés.
- GEN-DEV03, CA50 et recette transversale finale non engagés. POR07/POR08 suspendus. Ne modifier ni main ni Jira. Aucun autre agent.

Les modalités techniques d'idempotence, de stockage du lot et de contrôle concurrent des référentiels restent à concevoir et qualifier dans GEN-DEV02 ; aucun arbitrage métier nouveau n'est imposé par cette transmission.
