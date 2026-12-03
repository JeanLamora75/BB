# BB-SPIKE-001 — Rapport final L06-E : export et déterminisme
Date : 30 novembre 2026. Statut : PASS technique sur le périmètre expérimental testé ; G3 formel non qualifié. Branche study/bb-spike-001. Rôles BMAD instruits, adaptation manuelle sans uv ; aucune mutation Jira, aucune fusion main.
## Contrats livrés
- src/export/canonical.ts : JSON canonique v1, clés triées, ordre des tableaux préservé, nombres finis, rejet cycles et données non représentables. Convention BB, pas certification RFC 8785.
- src/export/match.ts : bb-match-export-v1, archive succès avec replay J0–J3, statistiques individuelles, résumé ; CSV joueurs, équipes, IA et événements ; null représenté par cellule vide en CSV, objets imbriqués JSON, échappement des guillemets et protection de chaînes de formule.
- src/export/hash.ts : Web Crypto SHA-256 UTF-8, bb-fingerprints-v1 ; metadata, result, individual, j0, j1, j2, j3, journal, states et combined. Cinq empreintes additionnelles des exports dans le banc. Aucun timing dans les empreintes.
- src/ai/match.ts : MatchDiagnosticError conserve événements, frames, score et tours partiels disponibles. Archive failure distincte d'un match réussi. Échec avant initialisation : partial null possible. Validation replay insensible à l'ordre des clés.
- scripts/determinism-cases.mjs : six paires HH, HO, HE, OO, OE, EE ; niveaux AA, AB, BC, BB, CA, CC respectivement. Pilote graines 17–22. Campagne graines 1–100 chacune, receveur alterné selon seed + indice de paire. Choix technique de diagnostic ; différent du plan équilibré P04 G5/G6.
- scripts/determinism-run.mjs : Node et exécution de modules compilés dans Chrome réel headless et Firefox Playwright via serveur HTTP loopback ; comparaison obligatoire de 15 empreintes par cas.
- scripts/determinism-consolidate.mjs : contrôle manifeste, identifiants, doublons, cas manquants, versions, commit et empreintes ; consolidated.json, summary.json, comparisons.csv. Workflow campagne dix lots indépendants de 60 cas, fail-fast false, max-parallel 5, consolidation always. Workflow pilote conservé.
## Historique vérifié
| Preuve | Statut | Résultat |
|---|---|---|
| E197 run 46390635711 | PASS | 248/248, base L06-D |
| E199 run 46391100037 | PASS | 248/248, premier export |
| E213 run 46391472999 | FAIL | 252/253, exception sans partial |
| E215 run 46391779650 | PASS | 253/253, correction 3815beebd6878b29222bc685a48544356bf1aeee |
| Pilote 1 run 46392292036 | FAIL infrastructure | Playwright 1.51.1 incompatible FFmpeg Ubuntu 26.04 ; comparaison NON EXECUTE |
| Pilote 2 run 46392608151 | PASS | Ubuntu 24.04, 6/6 cas, 18/18 exécutions, 0 divergence |
| E231 run 46393899862 job 141762901751 | PASS | 253/253, 0 FAIL, 0 SKIP |
| Campagne run 46393891067 | PASS | 10/10 lots, 600/600 cas, 1800/1800 exécutions, 0 échec/manquant/divergence |
## Preuve campagne
SHA exact E231 et campagne : 8e6fc50d3e438f94fbfdaf5e1aa000431f2762e6. [Campagne](https://github.com/JeanLamora75/BB/actions/runs/46393891067), [CI métier](https://github.com/JeanLamora75/BB/actions/runs/46393899862). Logs des 11 jobs consultés, chaque lot BB-DET-SUMMARY expected 60 pass 60 fail 0. Versions toutes identiques : Node v22.16.0, Chrome 158.0.8127.88, Firefox Playwright 135.0. Extrait réel du job consolidate 141767528088 :
```text
2026-11-30T09:56:42.7955555Z BB-CAMPAIGN-SUMMARY {"expected":600,"expectedExecutions":1800,"pass":600,"fail":0,"receivedBatches":10,"runtimeCounts":{"node":{"success":600,"failure":0,"missing":0},"chrome":{"success":600,"failure":0,"missing":0},"firefox":{"success":600,"failure":0,"missing":0}},"problems":0}
```
15 empreintes par exécution = 27000 valeurs concordantes par groupes de trois, 9000 triplets comparés. Artefact consolidé 15364974939, 428646 octets selon log ; dix artefacts individuels publiés. Les logs attestent la production et consolidation ; archive non téléchargée ni auditée manuellement dans cette revue. [Artefacts](https://github.com/JeanLamora75/BB/actions/runs/46393891067#artifacts).
## Réserves et verdict
L06-E PASS technique sur corpus testé. Le hash est une empreinte de contenu, pas signature ni authentification. Firefox est le build Playwright ; Chrome version observée non verrouillée. Dépendances moteur verrouillées, harness Playwright version directe fixée séparément. Campagne ne prouve pas indépendance du résultat entre modes de journalisation (même simulation produit J0–J3), reconstruction J2 depuis seuls événements, validité de chaque archive, intégralité LRB6, qualité tactique, équilibre ou performance mobile. Pas de tests négatifs dédiés du consolidateur à ce stade ; compléter pour audit L08. Rapport des échecs partiels non certifié replay. Les réserves L06-A à D restent valables. G0 lint manquant, G1 REWORK, G2 partiel, G3 preuve inter-runtime acquise mais qualification séquentielle et replay intégral non clos, G4 non qualifié, G5/G6/G7 NON EXECUTE. Aucune extrapolation des 1800 simulations diagnostiques en campagne officielle. Décision GO/REWORK/NO-GO appartient au porteur. Suite : bilan et plan de remédiation, L07 laboratoire, L08 audit selon mandat.
