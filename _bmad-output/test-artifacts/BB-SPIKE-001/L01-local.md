# L01 — preuve locale
29 novembre 2026 — Node 22.16.0, npm 10.9.2, TypeScript 5.8.3 global. 
npm run build : PASS ; npm run check : PASS ; npm test : PASS 10/10, 0 échec, durée TAP 203,339735 ms (tests seulement, pas benchmark match). 
- Géométrie 390 cases et symétrie ; 1000 tentatives de mise à jour du terrain, comparaison recomputation ; collision atomique ; 35 joueurs et IDs miroir ; masques multi-mots ; vecteur RNG/restauration ; rejet modulo ; graines/flux ; distribution ; journal immuable.
- D6 (600000) : 100076,99625,99815,100341,99674,100469 ; chi2 6,2314 (seuil 20,515).
- D8 (600000) : 74902,75215,74623,74782,74740,75024,75300,75414 ; chi2 7,6674 (seuil 24,322).
- Blocage (600000) : 100076,99625,200156,99674,100469 ; chi2 4,8481 (seuil 18,467).
Les trois distributions ne déclenchent pas d'alerte p<0,001 ; elles ne prouvent pas l'indépendance statistique. Même graine de test pour les trois distributions. G2 partiel : intégration IA/RNG à tester. G0 partiel : pnpm/lockfile/CI/lint dédié non vérifiés. G1/G3–G7 non exécutées. Aucun match ni mesure mobile.
