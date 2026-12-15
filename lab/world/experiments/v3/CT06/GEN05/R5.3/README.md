# GEN05-R5.3 — Clôture de la connectivité expérimentale GEN05 et transmission GEN06

Sally — UX BMAD. Validation explicite BB : huit décisions R53, dix critères R53, 649 arêtes, 612 nœuds, 678 derniers couples et 100 % d'autonomie expérimentale.

## Preuves et provenance
Archive locale GEN05-R5-3-preuves.zip (618663 octets), SHA256 d2dba525ee7978d9a4c87432b5135e95652823e3ff685deb05c5b379ecb97ca9. Contrôle CRC, 10 entrées, 9 hashes internes et JPEG vérifiés à la clôture. Script GEN05-R5-3.py SHA256 c54c158af49a151eb55731c3a2d95b27d513fd150b32f81400956c1206b2644e. Base R5.2 documentée au commit 6cfe20536ef1eec9be55f55048359843995116a2. Comparaison directe des archives : 645 arêtes préfixe et 609 nœuds identiques. Relecture indépendante du graphe dirigé : 649 arêtes, 612 nœuds, une SCC contenant les 340 destinations, donc 115260 couples ordonnés accessibles hors diagonale. Aucun nouveau calcul de tracé. Rapport historique : 114582 distances candidates égales, 678 nouvelles; 114634 distances superposées égales, 626 améliorées; zéro nouvelle intersection, 14 historiques. Ces contrôles de distances, masque et intersections sont repris du rapport, non rejoués à la clôture.
Masque SHA256 e70d70eef1a15f4d358a10e85628efba5df44135808ccdd7e7dd8eca2f9b189b; master SHA256 a2824c882c58d065cf7ac20895c448cb5eeb53eed74451da9589638ce26f6311.
Archive et script conservés comme fichiers locaux, non publiés en binaire sur GitHub. Pas de CI R5.3.

## Résultat définitif Astoria
Quatre arêtes ajoutées :
- GEN05-R5-ACCESS-2f73231c101e368b : BB-D0145 -> GEN05-R5-LAND-6d6fbcfe7dbf4f22, 4.1286808317103 BB.
- GEN05-R5-TM-6d6fbcfe7dbf4f22 : -> R01-N:152.0000000,171.0000000, 0.11787840509964195 BB.
- GEN05-R51-REUSE-79c5abd8f1cdced4 : -> R01-N:166.0000000,194.0000000, 26.92582403567252 BB.
- GEN05-R53-ACCESS-5ee2c8fcb281f0d4 : -> G101262, 17.49934167362261 BB, RS bidirectionnelle.
Total 48.67172494610507 BB. Sept cibles, quatre variantes admissibles; choix de la plus courte. GEN03-E000037 non scindée ni déplacée. Aucun recalcul maritime. 50/50 métropoles et 340/340 destinations interconnectées. Dix critères R53 validés par BB.
Connectivité GEN05 clôturée dans le candidat expérimental. Ne vaut pas qualification du runtime TM, du remplacement du natif, des exclusions protégées, des intersections historiques ni de la qualité artistique.

## Manifeste
```
533c5a05a9056b725dd4ac82d53d8eb961d1dd7f70900e3d63ddbf8557bef9b1  junction-splits.json
4d842143f29ba068bf1485d2b14177979b9f5b7a9963b0fdde3a180418b31fa0  astoria-comparison.jpg
b9755374a163c660421a500afe3d7470975bc50ca362400263a1976d13f25bf2  selected-edges.json
5f255b5a038d3137b089407925b5e7c10894791ca16f1e550d51c01bac0385f8  components-after.json
92b2d408038bb475562c08f04c95f05c67fc84090ebc3a36bb0caf8517a3bdc6  crossings-historical.json
dcaab7e9b39cf4460c1a70ec10f511f04cdfbf23a7d07184da9a5415af7d0b6f  GEN04-GEN05-handoff.json
b7d716dca057c2581623eb14b084639275f1818f74f3cdffbf660eed0a2b8af1  candidate-graph-experimental.json
1054a39e20cf4b3aa1ac80a2f2ca15046ed4ec384733b3218218e275b3f36348  access-audit.json
a602f561fe93e5996db93d99e662e659d84e85b49ccbc6ca28615a3149e56561  attachments.json
```

## GEN06 — préparation uniquement
Périmètre : 14 intersections historiques, optimisation et mutualisation. Figer R5.3 comme référence immuable, 649 arêtes/612 nœuds; modifications éventuelles dans un candidat GEN06 distinct et traçable, jamais écrasement du référentiel. Ne pas refaire les campagnes de connectivité ou géométries acquises. Ne pas activer GEN07 ni qualification runtime TM.
1. GEN06.1 : inventaire exact des 14 entrées historiques, numérotation X01-X14 selon ordre du registre; vérifier existence et géométrie des arêtes, localisation, catégorie, protections, connexité et besoins. Ne pas assimiler intersection à jonction.
2. GEN06.2 : arbitrer chacune : jonction explicite, croisement sans connexion justifié, contournement local, doublon/superposition ou réserve documentée. Toute scission doit conserver géométrie, longueur cumulée, sens, provenance et protections; proposer avant mutation. Pas de déplacement d'ancrage officiel.
3. GEN06.3 : détecter axes redondants, corridors parallèles et possibilités de tronc commun; mesurer longueur unique, ratio de mutualisation, détour, dépendance aux ponts/articulations et desserte. Aucune suppression sur simple proximité visuelle.
4. GEN06.4 : tester seulement variantes nécessaires sur candidat distinct, journal des transformations réversible. Critères proposés : 340 destinations et 50 métropoles dans une SCC, 115260 couples accessibles, aucune régression de distance candidate et superposée sans arbitrage explicite; respect masque et protections, aucune nouvelle intersection non résolue; conserver TM expérimentales sans extension implicite.
5. GEN06.5 : comparer avant/après, longueur et coût, nombre d'arêtes, intersections, résilience, gains de mutualisation; rapporter les compromis et limites, sans prétendre à une optimalité globale. Évaluer les exclusions protégées dans le périmètre des transformations.
6. GEN06.6 : produire rapports et hashes atomiques, comparatifs Pillow ciblés sur fond officiel R3, consolidation versionnée après validation. Pas de publication production ni qualification artistique générale.
GEN06 préparé, non déclenché. Aucun rejeu redondant, aucune modification main/Jira/référentiels natifs.
