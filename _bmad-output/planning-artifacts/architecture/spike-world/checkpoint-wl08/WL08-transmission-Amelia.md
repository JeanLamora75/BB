# WL08 — Transmission à Amelia

Projet BB — John (PM BMAD) — 11 décembre 2026

Branche : spike/world-map-roads. Source WL07 : a8efb747d7aa7751bfdcca2298045280b4a53a1a. WL08.10 validée intégralement. GO fonctionnel pour R01, pas certification applicative.

John : sauvegarde documentaire uniquement. Amelia intervient sur autorisation du commanditaire. Lors de la sauvegarde, des commits applicatifs préexistants ont été détectés sur la branche dédiée ; ils sont conservés sans audit ni modification. Examiner leur état avant de poursuivre, ne pas réimplémenter ce qui existe déjà.

Dossier minimal : [référentiel](WL08-referentiel-fonctionnel.md), [70 décisions](WL08-decisions.md), [expérimentation](WL08-R01-experimentation.md), ce prompt.

## Plan

| Réf. | Mission | Livrable |
|---|---|---|
| WL08-DEV01 | Examiner composants nécessaires du moteur | Réutilisation, limites |
| WL08-DEV02 | Générer R01 | Réseau terrestre et maritime candidat |
| WL08-DEV03 | Consolider et lisser | Graphe exploitable, contrôle géométrique |
| WL08-DEV04 | Persister | Référentiel indépendant versionné, corrections protégées |
| WL08-DEV05 | Afficher | Couche dynamique sur texture originale R01 |
| WL08-DEV06 | Qualifier | Tests, rapport, réserves, commits distants |

## Grille applicative (15 critères à exécuter)

- [ ] 28 destinations R01 accessibles.
- [ ] Aucune destination déplacée.
- [ ] Géométrie et textures inchangées.
- [ ] Aucun franchissement terrestre ou maritime interdit connu.
- [ ] Carrefours et tronçons communs consolidés.
- [ ] Deux générations identiques produisent le même résultat.
- [ ] Tracés et corrections sauvegardables.
- [ ] Routes affichées sur véritable carte R01.
- [ ] Catégories distinctes lorsqu'elles existent.
- [ ] Niveau de détail évoluant avec zoom.
- [ ] Réseau masquable.
- [ ] Interactions et performances préservées.
- [ ] Tests existants exécutés.
- [ ] Réserves documentées.
- [ ] Prototype sauvegardé sur branche dédiée et commits vérifiés.

## Prompt à copier

Active Amelia, agent développeur BMAD du projet BB. Nous sommes en spike. John a clôturé WL08 — Réseau routier procédural, 70 décisions validées.

Mission : réaliser et qualifier le premier prototype applicatif sur R01 — Pacifique exclusivement. Dépôt JeanLamora75/BB, branche spike/world-map-roads, vérifie sa tête, identifie les développements déjà présents et reprends les trois documents du dossier `_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl08/`. Source WL07 : `a8efb747d7aa7751bfdcca2298045280b4a53a1a`. Charge uniquement le contexte nécessaire, aucun autre agent ni workflow sans autorisation.

Sources : lab/world/assets/geometry/pilot.mjs et lab/world/assets/maps/world-lab-run-v1/standard/map/R01-default.webp. R01 : 28 destinations, 4 M, 18 V, 6 P. Préserve les 340 destinations, géométrie, textures et fonctionnalités.

Applique les 70 décisions : génération déterministe RP, RS, CH puis traversées nécessaires ; géographie valide, lissage puis contrôle ; carrefours et tronçons mutualisés, ports techniques ; persistance fichier indépendante, corrections protégées, aucune régénération au zoom/chargement. Cibles souples M 3–6, V 2–4, P 1–2 ; sinuosité RP 1–1,15, RS 1–1,25, CH 1–1,40. Affichage sous marqueurs, épaisseurs relatives 100/60/35 ; monde RP/LM-M, région RP/RS/LM-M/LM-L, local toutes voies ; masquable, sans intercepter interactions. Aucune donnée d'obstacles inventée.

V0.2 : 28/28 accessibles, 42 raccordements terrestres, 6 LM-L, 12 ports, 9 carrefours, 84 segments élémentaires. Références, pas quotas. Six traversées candidates : Seattle–Bellingham, Bakersfield–San Diego, Los Angeles–Santa Barbara, San Diego–Santa Barbara, Eugene–Astoria, Bakersfield–San Luis Obispo. Inventaire arrondi et résultats documentés, pas de graphe actif ni générateur persistant livré par John : recalculer à pleine précision ou qualifier la réalisation déjà présente. Qualifier les réserves (densité souple, lissage, ports, quasi-superpositions, obstacles graphiques, reproductibilité, performance). Identifier passages interrégionaux candidats sans générer autres régions.

Suis DEV01 à DEV06 de manière minimale, en réutilisant l'existant, exécute la grille et présente résultat pour validation. Sauvegarde progressivement sur spike/world-map-roads, vérifie commits distants. Aucun éditeur graphique, moteur de déplacement, durée/prix, Data Studio, PostgreSQL, extension hors R01, modification de main ou Jira. Aucune fusion avant autorisation. Signale les blocages plutôt que d'inventer une règle ou de modifier invariants. GO fonctionnel et documentaire, pas certification du Lab.
