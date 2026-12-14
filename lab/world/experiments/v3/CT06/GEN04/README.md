# CT06-GEN04 — Clôture définitive du candidat CH
Validation explicite BB du 14 décembre 2026 : six CH R2, baisse du coût paysager 14,78 %, dix critères d'acceptation. Sally — BMAD UX. Clôture du périmètre expérimental CH, pas de remplacement natif.

## Preuves
R1 run 49396852301, artefact 16812471268. R2 run 49397880454, job 152039309129, commit cf11f47155901e5b6e5150b515ea5833702c5872, artefact 16813140537, 9706693 octets, SHA256 3a60266b6fd15e46a7074f4c39ac7e2d8fde09de608ad17d22b478e8d60f1000. Contrôle indépendant à la clôture : CRC ZIP conforme, 31 entrées, 30 empreintes report.output_sha256 identiques. https://github.com/JeanLamora75/BB/actions/runs/49397880454
Archive temporaire expirant le 21 décembre 2026; sauvegarde binaire permanente non réalisée. Les 11 comparatifs PNG/JPEG et rapports originaux demeurent dans l'artefact, sans réécriture.

## Résultats
Six CH, cinq modifiés (adaptive_4), un R1 conservé. Longueur 204.4667006418909 -> 231.6795913225153 BB; coût intégré 1234.7515936626146 -> 1052.2013172594607 (-14.784372609041085%). Aucun gain de distance dans la superposition : 115260 paires égales, aucune régression. Economie supplémentaire de mutualisation R1 nulle (arrondi numérique), non recalculée R2.
| Arête | Origine | Destination | R1 BB | R2 BB |
|---|---|---|---:|---:|
| GEN04-E000001 | BB-D0384 | BB-D0381 | 28.301943 | 29.771125 |
| GEN04-E000002 | BB-D0382 | BB-D0384 | 25.942244 | 31.199298 |
| GEN04-E000003 | BB-D0383 | BB-D0381 | 34.985711 | 36.817663 |
| GEN04-E000004 | BB-D0364 | BB-D0363 | 54.589376 | 61.448342 |
| GEN04-E000005 | BB-D0352 | BB-D0350 | 37.013511 | 48.809248 |
| GEN04-E000006 | BB-D0127 | BB-D0126 | 23.633915 | 23.633915 |

## Acceptation
CA01 340 destinations; CA02 264 acquis GEN03 et 503 arêtes RP/RS; CA03 26 transférées; CA04 masque; CA05 angles <=45°; CA06 simplicité; CA07 croisements internes; CA08 axes protégés; CA09 115260 paires; CA10 quatre composantes multidestinations desservies. Dix critères validés par BB, neuf contrôles automatisés du rapport vrais, technical_candidate_qualified=true. Identité GEN03 attestée par le rapport et les assertions CI, non recomparée indépendamment à la clôture. 509 arêtes candidates; 314 accès GEN03 satisfaits, 10 destinations connectées localement, 16 singleton accès natif conservé. 26 destinations restent à examiner pour connexion intercomposantes. 707 segments natifs conservés.

## Réserves transférées
GEN06 : arbitrage CH05 (+31.87% longueur, gain paysager 8.93% selon qualification R2), intérêt du remplacement natif à démontrer par simulation séparée, exclusions protégées à qualifier, réserve BB-D0147 héritée. GEN07 : largeur, texture, intégration organique R6-B et continuité aux zooms; validation artistique BB acquise pour les six tracés, pas pour la finition graphique. Coût visuel proxy, pas DEM. Ne pas réécrire les limites historiques du rapport.

## Transmission GEN05 — optimisation maritime
GEN05 préparé, non déclenché. Source immuable R2 : candidate-graph.json SHA256 d5f0c40e338659a48a09df111a4938e97a24a69392433ecc3fb38e1cefd53621; GEN04-GEN05-handoff.json SHA256 dcaab7e9b39cf4460c1a70ec10f511f04cdfbf23a7d07184da9a5415af7d0b6f; destination-decisions.json, comparisons.json, report.json. Vérifier les hashes, préserver 509 arêtes, 264 raccordements, six CH, 120 jonctions, tous ancrages et 707 segments natifs. Sources natives épinglées 92ef748f5620209e3653b18db0e4b49ca7e12134, géométrie SHA256 0561d03b71b1e15e033c6681d7b81a734366f739023a37286a6ed3bd2d0698cf, masque e70d70eef1a15f4d358a10e85628efba5df44135808ccdd7e7dd8eca2f9b189b. Réutiliser CT06.1–3 et preuves GEN01–04 sans rejeu.

1. GEN05.1 inventaire ciblé LM-M/LM-L, routes explicites, ports et accès terrestres, sens, protections, dépendances maritimes.
2. GEN05.2 qualifier les 26 destinations sur 20 composantes (10 reliées localement sur 4 composantes, 16 singleton), distinguer fragmentation du masque et besoin réel; analyser accès natifs et connectivité candidate seule versus superposition.
3. GEN05.3 comparer les dessertes existantes; réutiliser ports et couloirs, éviter redondance; aucune liaison nouvelle sans nécessité démontrée, aucun port fictif.
4. GEN05.4 générer si nécessaire alternatives maritimes expérimentales LM-M/LM-L, transitions terre/eau explicites, ancrages et sens conservés, éviter traversées terrestres par axes maritimes; exceptions littorales motivées.
5. GEN05.5 optimiser longueur, couverture, mutualisation, résilience; comparer au natif et candidat seul, ne pas confondre économie additive et remplacement.
6. GEN05.6 qualifier géométrie, masque, jonctions, protections/exclusions, 115260 paires dirigées superposées sans régression; registre des 26 destinations avec statut et preuve, aucun besoin inventé. Conserver les réserves non démontrées.
7. GEN05.7 vrais comparatifs Pillow ciblés et monde, fond R3, B04, style maritime natif/R6-B, couche indépendante; évaluation artistique distincte.
8. GEN05.8 consolider graphe, audit, preuves hashées, réserves GEN06/07, qualification et sauvegarde. Aucun remplacement natif, aucune modification main ou Jira. 
