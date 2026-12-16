# GEN-EXT — Dossier définitif de qualification

Date : 2026-12-16. Branche : spike/player-generation. Commit qualifié : 4773da7fdad5e7e30a1e98fdfbf98447f3d222e5.

Statut : clôturé dans le périmètre des campagnes ciblées. Aucun déploiement réel ni fusion main. Les formulations ci-dessous sont une consolidation synthétique du cadrage validé, non une transcription verbatim.

## Arbitrages (10)
- EXT-A01 : Limiter aux orcs, elfes et nains masculins.
- EXT-A02-R1 : R1 : autoriser toutes les combinaisons admises par les validateurs V2, même non démontrées individuellement; intégrité, compatibilité et composition effective obligatoires.
- EXT-A03 : Réutiliser le registre homologué.
- EXT-A04 : Aucune substitution race/sexe.
- EXT-A05 : Préserver les 860 compositions humaines.
- EXT-A06 : Vérifier versions, références et empreintes.
- EXT-A07 : Séparer homologation graphique et admissibilité sportive.
- EXT-A08 : Qualifier chaque catalogue indépendamment.
- EXT-A09 : Réutiliser les preuves, ne tester que les nouvelles frontières.
- EXT-A10 : Préserver les 44 champs et le contrat R2.

## Critères (20)
- EXT-CA01 : Intégrité des ressources — couvert par les preuves ciblées et acquises.
- EXT-CA02 : Homologation orc masculin — couvert par les preuves ciblées et acquises.
- EXT-CA03 : Homologation elfe masculin — couvert par les preuves ciblées et acquises.
- EXT-CA04 : Homologation nain masculin — couvert par les preuves ciblées et acquises.
- EXT-CA05 : Routage exclusif race/sexe — couvert par les preuves ciblées et acquises.
- EXT-CA06 : Préservation des 860 compositions humaines — couvert par les preuves ciblées et acquises.
- EXT-CA07 : Déterminisme à graine identique — couvert par les preuves ciblées et acquises.
- EXT-CA08 : Refus des configurations incompatibles (référence invalide testée) — couvert par les preuves ciblées et acquises.
- EXT-CA09 : Refus des catalogues féminins indisponibles — couvert par les preuves ciblées et acquises.
- EXT-CA10 : Aucune substitution d’identité — couvert par les preuves ciblées et acquises.
- EXT-CA11 : Composition effective — couvert par les preuves ciblées et acquises.
- EXT-CA12 : PNG vérifié avant persistance — couvert par les preuves ciblées et acquises.
- EXT-CA13 : Création effective orc — couvert par les preuves ciblées et acquises.
- EXT-CA14 : Création effective elfe — couvert par les preuves ciblées et acquises.
- EXT-CA15 : Blocage sportif nain si profil absent (condition non rencontrée : quatre profils désormais disponibles; preuve historique PROFILE_UNAVAILABLE conservée) — condition non applicable dans le référentiel actuel.
- EXT-CA16 : Lots partiels admissibles — couvert par les preuves ciblées et acquises.
- EXT-CA17 : Préservation joueurs et archives — couvert par les preuves ciblées et acquises.
- EXT-CA18 : 44 champs PostgreSQL — couvert par les preuves ciblées et acquises.
- EXT-CA19 : Invariants GEN R2 (non-régression ciblée et preuves historiques) — couvert par les preuves ciblées et acquises.
- EXT-CA20 : Traçabilité des homologations — couvert par les preuves ciblées et acquises.

## Interventions (10)
- EXT-T01 : Intégrité manifestes et empreintes — clôturé.
- EXT-T02 : Nouvelles références homologuées — clôturé.
- EXT-T03 : Statuts homologués — clôturé.
- EXT-T04 : Routage exact — clôturé.
- EXT-T05 : Préservation humain — clôturé.
- EXT-T06 : Validateurs V2 — clôturé.
- EXT-T07 : Frontières Node/Python — clôturé.
- EXT-T08 : Création effective — clôturé.
- EXT-T09 : Consolidation des preuves — clôturé.
- EXT-T10 : Documentation des limites — clôturé.

## Campagnes (6)
- EXT-Q01 : Intégrité et homologation — 49762184969 — PASS.
- EXT-Q02 : Routage procédural — 49767226704 — PASS.
- EXT-Q03 : Composition effective — 49767226704 — PASS.
- EXT-Q04 : Création des profils non humains — 49768863867 — PASS.
- EXT-Q05 : Lots partiels et refus — 49768863867 — PASS.
- EXT-Q06 : Non-régression ciblée — 49768863867 — PASS.

## Preuves
- [Catalogue sportif nain](https://github.com/JeanLamora75/BB/actions/runs/49758394925) ; 16 profils, 9 postes, 11 compétences.
- [EXT-DEV01](https://github.com/JeanLamora75/BB/actions/runs/49762184969) : 1660 ressources, 24/67/46 références orc/elfe/nain, archives historiques préservées.
- [EXT-DEV02](https://github.com/JeanLamora75/BB/actions/runs/49767226704) : 9 masters natifs et 3 compositions Node/Python, 860 sélections humaines préservées.
- [EXT-DEV03](https://github.com/JeanLamora75/BB/actions/runs/49768863867/job/153322178719) : 12 profils non humains et human_lineman, 44 champs, PNG RGBA 512x512, empreintes config/PNG/pixels, lots partiels, reçus, rollback, référence périmée, témoin inchangé. Fonds opaques acceptés selon dérogation existante.
- [GEN R2 historique](https://github.com/JeanLamora75/BB/actions/runs/49747878642) : 38 décisions GEN, 4 R2, 49 critères applicables conformes et CA42 N/A conservés.

## Limites
Les combinaisons procédurales ne sont pas toutes rendues individuellement. Les catalogues féminins restent indisponibles. Les équipements contextuels en production et les effets des nouvelles compétences en match ne sont pas qualifiés par GEN-EXT. GAP12 ouvert, POR07/POR08 suspendus. PostgreSQL isolé en CI, pas de déploiement réel. Avertissements de dépréciation Node.js et authentification locale du conteneur de test. Aucun rejeu historique ni modification main/Jira.
