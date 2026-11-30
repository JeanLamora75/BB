# État QA avant L06 — 30 novembre 2026
Base métier 2c15d1556579768e1a68af280c744b0c1be329b2, [E94](https://github.com/JeanLamora75/BB/actions/runs/46378446291), job 141711486469, conclusion success. Extrait réel des journaux (sélection) :
```text
2026-11-30T08:03:23.9884911Z ##[group]Run pnpm install --frozen-lockfile
2026-11-30T08:03:23.9885262Z [36;1mpnpm install --frozen-lockfile[0m
2026-11-30T08:03:24.6786962Z ##[group]Run pnpm check
2026-11-30T08:03:24.6787230Z [36;1mpnpm check[0m
2026-11-30T08:03:25.8181713Z ##[group]Run pnpm build
2026-11-30T08:03:25.8181953Z [36;1mpnpm build[0m
2026-11-30T08:03:27.0545408Z ##[group]Run pnpm test
2026-11-30T08:03:27.0545631Z [36;1mpnpm test[0m
2026-11-30T08:03:27.4744492Z # Subtest: common generator includes legal direct pass and handoff candidates
2026-11-30T08:03:27.5082562Z # Subtest: common generator excludes transfers already used
2026-11-30T08:03:27.5118971Z # Subtest: common generator includes a blitz after movement with budget
2026-11-30T08:03:27.5126238Z # Subtest: common generator considers adjacent prone opponents for foul
2026-11-30T08:03:28.5257096Z # Subtest: automatic formation is legal for every available roster size and orientation
2026-11-30T08:03:28.5272093Z # Subtest: diagnostic A/A match reaches regulation finish
2026-11-30T08:03:28.5280079Z # Subtest: diagnostic match is deterministic
2026-11-30T08:03:28.9724550Z # tests 216
2026-11-30T08:03:28.9725018Z # pass 216
2026-11-30T08:03:28.9725179Z # fail 0
2026-11-30T08:03:28.9725538Z # skipped 0
```
Historique E84 L05-A 188/190 (pickup/Leap), E86 196/196 après correction ; E88 202/202 ; E90 208/208 ; E92 compilation TS2345, aucun test de cette exécution ; E94 216/216. E82 arbitrages L04 183/183. Vérifications précédentes documentées dans livrables. Les tests diagnostiques A/A ne qualifient pas le moteur entier ni les IA avancées en match entier.
| Gate | Statut | Reste |
|---|---|---|
| G0 | PARTIEL | lint distinct, preuve complète sur futur SHA |
| G1 | REWORK | matrice V3/addenda, ARB04 largeur, ARB05, interactions et cas limites |
| G2 | PARTIEL | vérifier protocole complet vecteurs/distributions/isolation |
| G3 | NON QUALIFIÉ | journal/replay/100 graines/navigateurs/niveaux |
| G4 | NON QUALIFIÉ | TAC V0 -> fixtures et oracles gelés V1, 18/20 et 6/6 critiques |
| G5 | NON EXECUTE | 3600 matchs |
| G6 | NON EXECUTE | 36000 matchs |
| G7 | NON EXECUTE | appareils physiques, temps/mémoire/énergie |
Aucune preuve nouvelle de conformité exhaustive. Ne pas transformer CI verte en GO. Aucun test local ou campagne exécutés pendant passation. Voir matrice-reglementaire.md, revue-arbitrages-L04-F.md, scenarios-tactiques-v0.md, protocole expérimental. L06 développement diagnostique permis, qualification séquentielle maintenue.
