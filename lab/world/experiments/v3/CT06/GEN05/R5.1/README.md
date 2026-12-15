# GEN05-R5.1 — Clôture expérimentale ciblée et transmission R5.2

Sally — BMAD UX. Validation explicite BB du 15 décembre 2026 : 628 arêtes, 597 nœuds, 666 nouveaux itinéraires. Clôture du résultat expérimental acquis, non clôture de GEN05 ni du critère CA05 résiduel. Contrat TM runtime et qualité artistique toujours à qualifier.

## Provenance et vérification de clôture
Archive locale GEN05-R5-1-preuves.zip, 1799668 octets, SHA256 218871983c4ae1e4a55a2833b94f7ddc71b42ffc3308a94e4c6c30c05f6f738d. CRC conforme; 24 fichiers, 23 empreintes internes vérifiées directement sur ZIP, six JPEG ouverts par Pillow.verify. Script local GEN05-R5-1.py SHA256 9f93ce418a633e181792075d2ad202e4cfc74be92acd377d14f3c4dc3970cc17. Archive et script non publiés en binaire sur GitHub; garder ces fichiers. Aucun rejeu géographique lors de la clôture.
Base R5 : commit 85343049621ad41608e4b4d454103f3ad124634b, comparaison directe du graphe R5 avec le ZIP R5.1 : 616 arêtes préfixe et 588 nœuds strictement identiques. Recalcul de la seule accessibilité via graphe dirigé et 340 identifiants de components-after.json : 102204 couples accessibles, groupes 320/11/4/2/1/1/1. Les distances superposées, contrôles du masque et intersections sont repris du rapport original, non recalculés à la clôture.
Référence native 92ef748f5620209e3653b18db0e4b49ca7e12134. Masque e70d70eef1a15f4d358a10e85628efba5df44135808ccdd7e7dd8eca2f9b189b; master a2824c882c58d065cf7ac20895c448cb5eeb53eed74451da9589638ce26f6311.
R2 CI 49470939570, artefact partiel 16846662482; R4 CI 49475090369, artefact 16848204508. R5.1 exécuté localement, pas de CI.

## Résultat validé
12 nouvelles arêtes (4 RS, 5 CH, 3 LM-L), 9 nouveaux nœuds, longueur 240.01717452025733 BB. Bellingham +638 couples, Unalaska +20, Hana/Hilo +8. 102204/115260 couples accessibles (88.672566%), 13056 inaccessibles; 101538 couples candidats égaux, 115260 superposés égaux selon rapport; 0 nouvelle intersection, 14 historiques. 22/26 destinations desservies. 47/1/1/1 métropoles. 5 accès étudiés, 4 corrections qualifiées, Astoria bloqué. R01 technique résolu. 3 chaînes retenues sur 8 sous-ensembles, aucune recherche maritime.
Onze critères R5.1 conformes selon rapport de campagne, CA05 partiel. Les quatre destinations restant sans desserte métropolitaine : Kodiak BB-D0128, Astoria BB-D0145, West Palm Beach BB-D0350, Vero Beach BB-D0352. Juneau BB-D0099 (11 destinations), Honolulu BB-D0100 (4), Dover BB-D0089 (1) hors composante principale.

## Manifest des preuves
```
5a2e52febb4a523afd8f34b1d1c43c7508ffa500e97971fe919365b31059027f  report.json
c598aa4871e8ee116cd7db288bb304677d7fceeb5832fb415cc28239edff1787  excluded-options.json
533c5a05a9056b725dd4ac82d53d8eb961d1dd7f70900e3d63ddbf8557bef9b1  junction-splits.json
a602f561fe93e5996db93d99e662e659d84e85b49ccbc6ca28615a3149e56561  attachments.json
4c4433c641318ea96f71e8916771f2037a7fdbc8c71baaa0a6b0156c699c9d2f  world-comparison.jpg
96c698647b8247e45c5426d1e0ae67b9385ba6c0c4dec3b5ae4225abc6ba9338  package-scenarios.json
7cf43ad6f41b6b6397cfb7db4404b16c603f08648c42919410c3bdac40b73706  components-before.json
8f3065442fcdaeb0fd14bbcbc11f49238664ca3b887993764c66b65c82a96b5b  terrestrial-audit.json
dcaab7e9b39cf4460c1a70ec10f511f04cdfbf23a7d07184da9a5415af7d0b6f  GEN04-GEN05-handoff.json
80b6c8bb00d2bf8a25782c48390c72cbc0ddad0cf6397befdbe3fc78e461163c  selected-edges.json
9dad144f40619412903428eaedf209a8a52b568c9dc37c2f531cd85bee3eacb7  target-results.json
bf90f5ba1069a4c5e1ba18b836c5f9328b60f1fca1ae36c9f47dfa22e498ae7b  blockers-after.json
8d819e78807ed64d64f9b75b543b890acd54304a64cc653895dcb3751a0ea62a  components-after.json
e7988b35a27d4490f9d49987fefc37f19771e8d37d7f1bbdc7886548ffe71080  package-audit.json
7d5de4a93e5bfad7ad7a586fef655f9d6b79d63988033d2a6ce26e21d10fa530  destination-decisions.json
dd7c98bf0dedaa2f45eb23d4b9de07cf38379278b68d91c86c4345776ca94bb4  repair-options.json
df60ee6656dad1f14b319d07ef235952ebb2e92abe0e9ec74864eb1650aa4cbb  candidate-graph-experimental.json
92b2d408038bb475562c08f04c95f05c67fc84090ebc3a36bb0caf8517a3bdc6  crossings-historical.json
0385686d8777250e6d5df620b4a7d9c2f2dd6e4756f6f3226fe953aca0d17069  blockers-before.json
dbcd0b14617cfd76868de7c8a6e1468c33f78031aeb2202b48c3607d33a24aed  regions/access-05-3c64317fe9.jpg
83ad4c92bdf4aaeca5e628341d278136b73398ea630f7d3746ed9f60edc0a301  regions/access-04-b1fa5863c6.jpg
9b83dbce70dba1f1d9c9a810770a6cfb9de380793aec466b7264915403b1ba3e  regions/access-03-a00f176bb3.jpg
0f20485328a299572c0fa446c756a0aff664da9f0c298a44fcd57a232d5a4e90  regions/access-01-6ae1520e99.jpg
1b86aab94121433c92650f7626fe2ac8473e0babcd19cc848ce7780dcdcb650a  regions/access-02-865ce66499.jpg
```

## R5.2 — préparation exclusivement ciblée
Quatre axes confirmés dans repair-audit.json R2 : repair_available=true, selected=adaptive_4, aucun native_id correspondant dans candidate-graph.json R2. Géométries non sauvegardées dans ce graphe; vérifier toute autre preuve avant reconstruction minimale.
- Juneau vers réseau principal via R01 : R01-M:R01-N:205.0000000,557.0000000/R01-N:231.0000000,573.0000000. Diagnostic de chemin natif vers BB-D0147 via BB-D0153; vérifier la chaîne complète, pas seulement la liaison.
- Dover : R09-M:R09-N:1210.0000000,348.0000000/R09-N:1236.0000000,389.0000000. Réutiliser deux corrections R5.
- Kodiak : R11-M:R11-N:261.0000000,899.0000000/R11-N:264.0000000,919.0000000.
- West Palm Beach/Vero Beach : R08-M:R08-N:1151.0000000,759.0000000/R08-N:1168.0000000,709.0000000.
Honolulu : réutiliser correction terrestre R12-T:BB-D0100/R12-N:1160.0000000,874.0000000 (R5.1 option conforme non intégrée), examiner R12-M:R12-N:1132.0000000,857.0000000/R12-N:1160.0000000,874.0000000 (audit R1 eligible=true, 32.7566787083184 BB, 8 échantillons exemptés, zéro non autorisé), puis R12-T:BB-D0133/R12-N:1132.0000000,857.0000000. Le chemin natif est une hypothèse de desserte, pas une preuve de compatibilité de tous les accès.
Astoria : R01-T:BB-D0142/R01-N:166.0000000,194.0000000 croise GEN03-E000037; R01-T:BB-D0145/R01-N:152.0000000,171.0000000 également bloqué dans diagnostic R5.1. Examiner ensemble avec R01-M:R01-N:152.0000000,171.0000000/R01-N:166.0000000,194.0000000. Aucun nouveau tracé maritime pour Astoria; aucune scission de l'arête acquise, réserve GEN06 si indispensable.
### Séquence proposée
A. Figer les 628 arêtes/597 nœuds; vérifier hashes et sources des quatre options R2. Récupération avant reconstruction.
B. Reconstruire seulement les quatre géométries effectivement absentes avec paramètres R2 épinglés et critères inchangés (masque, cap portuaire 8 UHD, angle <=45°, simplicité, longueur <=2x native, protection); ne pas promettre identité binaire sans preuve. Sauvegarder atomiquement chaque option avant audit/rendu. Requalifier intersections avec R5.1.
C. Honolulu : tester chaîne complète avec accès déjà qualifié et maritime native admissible. Astoria : diagnostiquer les deux accès et tester raccordement sans modification d'arête, uniquement correction terrestre nécessaire; toute nouvelle paire portuaire ou scission requiert arbitrage.
D. Comparer les paquets complets entre toutes composantes, gains combinés, choisir par accessibilité puis longueur. Aucune mutation des acquis, des ports ni destinations; aucune nouvelle intersection non résolue.
E. Vérifier 115260 couples candidats et superposés, 50 métropoles, 26 destinations, six réserves, 14 croisements historiques préservés, aucune régression. TM reste expérimental; pas d'optimalité globale revendiquée.
F. Rapports atomiques, géométries exactes, hashes et véritables Pillow ciblés sur fond officiel R3. Distinguer options, ajouts et réserves.
R5.2 préparé, non déclenché. Aucun rejeu des campagnes acquises, aucune modification main/Jira/référentiels natifs.