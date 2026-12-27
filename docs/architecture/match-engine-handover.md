> **Décision du 27 décembre 2026 : chantier D08/R07 suspendu.** Reprise exclusivement via [IA V2 — dossier de reprise](ai-v2-handover.md). R07.9 non validée ; ne pas demander de test intermédiaire sur le PC du propriétaire. Les instructions historiques ci-dessous sont conservées pour référence, mais ne constituent plus le plan actif.

# Moteur de match BB — dossier de reprise
Date : 27 décembre 2026. Agent principal : Amelia (BMAD développeur, v6.12.4).
Statut : qualification et équilibrage du moteur, avant intégration officielle en production.

## Reprise immédiate
Dernière étape : D08.1.4.7, benchmark préliminaire des stocks et décisions de relance. Le propriétaire indique avoir publié benchmark-d0814-prelim.txt sur GitHub ; chemin et contenu non encore vérifiés. Lire ce fichier avant toute modification. Si le chemin racine ne convient pas, demander son chemin exact. Ne pas relancer un benchmark déjà disponible. Analyser bilan initial + gains - consommations = stock final par équipe/mi-temps, stocks inutilisés, épuisement, refus disponibles, causes de turnover et taux 0-0. Distinguer stock restant et relance réglementairement disponible. Vérifier les événements réels avant d'interpréter les associations blocage/résultat. Soumettre les conclusions puis attendre validation pour D08.1.5 (optimisation ciblée de la politique de relance). Ne pas considérer le dernier benchmark comme validé.

## Règles de travail
GitHub source de vérité code/docs ; Jira source de vérité backlog. Français. Activer uniquement Amelia via .agents/skills/bmad-agent-dev/SKILL.md ; aucun workflow ou autre agent sans autorisation. Lire uniquement les fichiers nécessaires. Une sous-étape par échange, tests puis validation utilisateur ; publication directe sur main (pas de branche/PR sans demande). L'utilisateur exécute les tests localement sous PowerShell après Fetch/Pull GitHub Desktop. Ne pas lancer de recherche web/avancée sans accord. Ne pas prétendre avoir exécuté des tests locaux. Mettre à jour ce dossier aux jalons et avant changement de conversation. Les résultats historiques ci-dessous proviennent des échanges et ne constituent pas une nouvelle vérification des fichiers.

## Objectifs et contraintes
Objectif sportif validé : 10–15 % de matchs 0-0 (96–144 sur 960). Respect strict LRB6, aucune modification artificielle des probabilités, règles ou caractéristiques pour atteindre le taux. Équipes monoraciales, quatre races benchmark : humains, orques, elfes sylvains, nains. Postes opérationnels : trois-quarts, lanceurs, receveurs, blitzers, bloqueurs, coureurs ; pas de wardancers/tueurs de trolls. A/B/C sont niveaux internes de recherche IA, pas tactiques utilisateur. Cinq tactiques offensives à la réception, cinq défensives au coup d'envoi adverse ; choix conservé pendant le drive même si possession change. Formations sauvegardées, priorité du banc, miroir physique en seconde mi-temps. Catalogue data/references/tactics.json, contrat docs/product/tac01-tactical-catalog-contract.md et docs/architecture/club/tac02-tactical-catalog-architecture-contract.md. Attention : TAC02 désigne déjà le contrat catalogue ; les identifiants historiques TAC02-01 à 06 de ce chantier ne doivent pas écraser ce document.

## Architecture cible (proposition Winston, non intégralement réalisée)
Conserver src/match, src/ai, src/stats, src/replay, src/export ; dist généré. Prévoir service serveur autoritaire, adaptateur équipes réelles, worker, dépôt transactionnel et HTTP sous server/match (chemins proposés, existence non présumée). Graine/version, idempotence, persistance, cycle des effets, UI. Data Lab conservé. Lots MATCH-01 qualification (en cours), MATCH-02 équipes réelles, MATCH-03 service officiel, MATCH-04 persistance, MATCH-05 effets, MATCH-06 UI. Match amical initial proposé, à confirmer. server/club/match-effects.mjs et match-effects-lifecycle.mjs fournissent déjà des briques de snapshot/expiration. Aucun raccord PostgreSQL des compositions au moteur ni persistance officielle validés.

## Historique technique
- TAC02-01 : src/ai/tactics.ts, contexte immuable, paramètres 0–100, coefficient .5+p/100, passing null neutre, risk inverse. TAC02-02/03 : évaluation offensive/défensive. TAC02-04 : src/ai/lineup.ts, snapshot et choix par drive, miroir, simulateMatch accepte lineups optionnels ; autoSetup historique conservé. À confirmer : remplissage automatique jusqu'à 11 si 8–10 titulaires sauvegardés ; version catalogue et métadonnées complètes replay.
- TAC02-05 : scripts/bb-tactical-benchmark.mjs. TAC02-06A : passes directes et move-pass, projection du receveur, interception, probabilité conjointe, budget. B : priorité porteur, urgence, cage, écran, soutien récupération ; équipes benchmark dans scripts/bb-benchmark-teams.mjs.
- C01–05 : couloirs avant, soutien non obstructif, ouverture par blocage, risque porteur, métriques possession (scripts/bb-benchmark-possession.mjs).
- D01–05 : placement défensif, anticipation trajectoire, marquage/zones, blitz défensif, récupération/contre-attaque.
- D07.1 : télémétrie turnovers, relances, activations. D07.2 : recherche TD immédiat réservée. D07.3 : trajectoire après ramassage. D07.4 : recherche passes décisives et filtrage légal. D07.5 : préparation sûre et ordre d'activation. D07.6 : coût contextualisé turnover, risque ramassage/exposition.
- D08.1.1–2 : audit src/ai/rerolls.ts, src/ai/policy-a.ts, src/match/drive.ts. R08 : relance blocage défavorable autorisée et évaluation min si choix adverse. R09 : correction finale LRB6 autorise relance pendant Blitz de coup d'envoi ; restrictions landing conservées. Ne pas réintroduire interdiction générale du bonus. Tests tests/match-rerolls.test.mjs : 5/5, suite 93/93 à ce jalon.
- D08.1.3 : journal ai-retry-decision pour dés/blocages, raisons no_stock, already_used, rule_forbidden, skill_used, already_retried, insufficient_gain, strategic_reserve, team_used. scripts/bb-benchmark-rerolls.mjs agrège décisions et résultats. Tests synthétiques 9/9, suite 97/97 rapportée. Vérifier noms/payloads réels des événements de blocage avant interprétation ; chance d'un dé n'est pas forcément probabilité d'éviter turnover. Aucune modification des seuils à cette étape.
- D08.1.4 : src/match/session.ts journal reroll-half-start/end (stock initial/final), src/match/drive.ts reroll-stock-gain (kickoff), scripts/bb-benchmark-reroll-stock.mjs agrège par mi-temps : stock, gains, dés/blocages, bonus, épuisements, rang de tour observé, turnovers avec stock/relance non consommée. Rang observé != numéro officiel (émeute). Stock positif et relance non consommée ne prouvent pas éligibilité. Vérifier intégration et tests les plus récents dans main ; détails des dernières sous-étapes .5/.6 non conservés avec certitude dans le contexte disponible. Dernier point certain : benchmark .7 demandé et annoncé publié, analyse en attente.

## Benchmarks historiques
| Jalon | Matchs | 0-0 | TD | Temps moyen |
|---|---:|---:|---:|---:|
| B06 | 960 | 754 (78,54 %) | 226 | 1127 ms |
| C05 | 960 | 577 (60,10 %) | 447 | 1641 ms |
| D06 préliminaire | 20 | 16 (80 %) | 5 | 991 ms |
| D07.3 préliminaire | 20 | 8 (40 %) | 14 | 1025 ms |
| D07.5 préliminaire | 20 | 4 (20 %) | 18 | 995 ms |
| D07.6 préliminaire | 20 | 5 (25 %) | 19 | 1332 ms |
| D07.6 complet | 960 | 573 (59,69 %) | 494 | 1107 ms |

D07.6 complet rapporté : 1055 turnovers (505 ramassage, 323 blocage, 144 esquive, 51 transfert, 23 GFI, 6 fumble, 3 faute), 1,49 activation avant turnover, 9,16 joueurs encore disponibles, 978 dés échoués acceptés (pas nécessairement refus volontaire), 69675 candidats passe, 27 tentatives, 12 réussites, 2 interceptions. 0-0 par race équipe mesurée : orques 187/240, nains 147/240, humains 140/240, elfes sylvains 99/240. Vérifier ces chiffres contre fichiers originaux si utilisés pour une décision. Préliminaire humain 20 matchs non représentatif ; baseline dupliquée, métriques de décisions sélectionnées différentes des actions exécutées, formation et coefficients confondus. Mesures possession sur match entier côté 0, non exclusivement sur tours de tactique. Ne pas confondre corrélation et causalité.

## Suite D08
D08.1.5 politique relances : uniquement après diagnostic réel, examiner ramassage critique, valeur des activations restantes, coût réserve et blocages défavorables. Politique actuelle : compétence d'abord, relance équipe selon chance*valeur vs coût ; blocage selon amélioration espérée et condition stratégique. D08.1.6 tests ciblés/non-régression ; .7 benchmark préliminaire. Puis D08.2 sécuriser ramassage ; D08.3 ordre des actions sûres ; D08.4 blocages/soutiens ; D08.5 cages ; D08.6 brèches ; D08.7 passes ; D08.8 benchmark complet. Chaque étape soumise à validation ; coefficients à justifier par résultats, pas de changement réglementaire. Si objectif non atteint, poursuivre diagnostic avant intégration production.

## Commandes locales
```powershell
pnpm run build
node --test tests/benchmark-telemetry.test.mjs tests/match-rerolls.test.mjs
node scripts/bb-tactical-benchmark.mjs 1 > benchmark-d0814-prelim.txt
node scripts/bb-tactical-benchmark.mjs 3 --all-races > benchmark-d08-full.txt
```
Vérifier options actuelles du script avant exécution ; benchmark complet uniquement sur validation. Suite ciblée historique : tests/ai-passing.test.mjs, ai-lineup, ai-defensive-tactics, ai-offensive-tactics, ai-tactics, ai-match, match, benchmark-possession, benchmark-telemetry, ai-scoring, ai-recovery, match-rerolls (suffixe .test.mjs). Ajouter tests stock présents sur main. Node >=22.

## Message de reprise
« Active Amelia uniquement. Lis docs/architecture/match-engine-handover.md sur main. Reprends D08.1.4.7 : récupère le benchmark publié benchmark-d0814-prelim.txt, analyse-le sans modifier le moteur, puis soumets D08.1.5 à ma validation. Travaille une sous-étape à la fois, économise le quota. »
