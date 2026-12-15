# GEN05-R4.1 — Clôture ciblée et transmission anomalies terrestres

Sally — BMAD UX. Validation explicite BB le 15 décembre 2026 : deux chaînes, 575 arêtes, 557 noeuds, 18 nouveaux itinéraires. GEN05 global ouvert.

## Provenance et intégrité
CI R4 49475090369, commit f75a329cf7828af5c8ac501b4233761e84790542, artefact 16848204508, SHA256 908ece4812b5028f9ceb0ac25d94dcf0ee5002448c52e7d33a6bb0bf874e7ff2. https://github.com/JeanLamora75/BB/actions/runs/49475090369
R4.1 calcul local exclusivement sur cet artefact, aucune recherche géographique. Archive GEN05-R4-1-preuves.zip SHA256 20c45ec07f92beba624ce72b2495a6493c72791899b34fbd48689f4bccf396bf. CRC conforme, 14 fichiers, 13 hashes internes vérifiés lors de la clôture. Comparaison directe : 569 arêtes et 553 noeuds R4 strictement préservés. Archive binaire non publiée sur GitHub; conserver l'archive locale. R4 artefact expire le 22 décembre 2026. Reconstruction déterministe depuis R4 via script local GEN05-R4-1.py; aucune CI R4.1.

## Résultats
575 arêtes, 557 noeuds, 237.1091643794919 BB ajoutés. 115260 couples candidats : 56670 égaux, 18 nouveaux, 58572 inaccessibles, zéro perte/régression. Autonomie 49.182717334721495%. Groupes métro 34/11/1/1/1/1/1 inchangés. Destinations mutuellement desservies 9 -> 10 sur 26; Los Angeles nouvellement desservie. 14 intersections historiques, zéro nouvelle. Masque hérité R4, distances superposées natives non revérifiées. Diagnostics Pillow sans fond paysager officiel.
| Chaîne | Arêtes natives sources | Longueurs BB |
|---|---|---|
| Los Angeles–Utqiagvik | R01-R11:LM:BB-D0103/BB-D0131:sea, access0, access1 | 149.81962977723106;26.207849969045512;1.5206906325745546 |
| Hana–Hilo | R12-M:R12-N:1276.0000000,917.0000000/R12-N:1297.0000000,932.0000000; R12-T:BB-D0135/R12-N:1297.0000000,932.0000000; R12-T:BB-D0137/R12-N:1276.0000000,917.0000000 |27.351592784468632;28.08629559055446;4.123105625617661|
Huit sous-ensembles des trois chaînes : aucune 56670; LA 56686; R05 56670; R12 56672; LA+R05 56686; LA+R12 56688 (retenu); R05+R12 56672; trois 56688. R05 option non intégrée. Pas d'optimalité globale des 320 accès.

## Empreintes du dossier local
```
e195684f1f225d2320b7be748dd3adde130e09d1d54c5d18ea6a8d85ff00aba1  new-itineraries.json
533c5a05a9056b725dd4ac82d53d8eb961d1dd7f70900e3d63ddbf8557bef9b1  junction-splits.json
a602f561fe93e5996db93d99e662e659d84e85b49ccbc6ca28615a3149e56561  attachments.json
ae52ff1eef07da2080394a4e6e272e9d73844a578b9aac51eff8b9444fd976fb  package-scenarios.json
ea610d9b35d3434acfccfaf49e1bfe1b364961517f753425dc1eba70695c521f  chaine-1-diagnostic.jpg
4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945  crossings-new.json
dcaab7e9b39cf4460c1a70ec10f511f04cdfbf23a7d07184da9a5415af7d0b6f  GEN04-GEN05-handoff.json
ea77524c424c23ebf55ccf5affa7ba5ba1ee327d451efb6f3581547f1db3cbd4  selected-edges.json
c00e988c31156064c826bc49274e963d3f66617d5bec72a6f7152c4dad4c05e5  chaine-2-diagnostic.jpg
fe03c4aa630e173c80fe6a63f57f5864c549b31aeccc6ac16279dfd6a118fefe  candidate-coverage.json
025b71f2abd524a8b741df0a12b0508a0c87c2a61a1793917d5c10135143de6a  candidate-graph.json
c2a50c5711a6ec5aa7834f0d36ec5eaa0cb4ce4b5839539d506bdc67cbbe84b3  destination-decisions.json
92b2d408038bb475562c08f04c95f05c67fc84090ebc3a36bb0caf8517a3bdc6  crossings-historical.json
```

## Préparation R5 — qualification des 18 anomalies terrestres
18 axes, 16 noeuds hors domaine : 13 ports et 3 shape. Distance au pixel terrestre admissible 0.7080666087280213 à 2.125873236242756 UHD. Toutes les propositions R4 sont non intégrées. Ne pas confondre proximité du rivage et preuve de continuité.
R01 : 6 axes; R08 : 5; R09 : 2; R06, R10, R12, R02-R04, R08-R12 : 1 chacun. Deux cas particulièrement distincts : R01-N:240.0000000,119.0000000 / R01-N:240.0000000,123.0000000 (59/59 échantillons hors terre); R09-N:1236.0000000,389.0000000 / R09-N:1242.0000000,395.0000000 (29/124, deux plages). Ne pas les traiter comme simples erreurs terminales.
1. Inventaire exact depuis repair-audit.json et endpoint-diagnostic.json R4, dédoublonner 16 noeuds, lister incidences et dépendances. Préserver 575 arêtes et 557 noeuds R4.1.
2. Ports : proposer point terrestre distinct et transition modale explicite vers port officiel immuable; qualifier traversée terminale, longueur, sens, connexions, domaine et absence de jonction implicite. Ne pas étendre le cap de 8 UHD px ni l'appliquer à la terre sans arbitrage explicite. Aucun port inventé.
3. Shape : proposer noeud technique candidat distinct sur terre, sans déplacement ni remplacement du natif, vérifier tous les accès incidents concernés; pas de lien fictif vers l'ancien noeud hors terre. Axes acquis non scindés; réserve GEN06 si nécessaire.
4. Qualifier les deux cas non purement terminaux, notamment R01 59/59 et R09 deux plages. Réutiliser preuves géographiques et identifier les seuls tracés qui nécessitent un nouveau calcul ciblé après validation du protocole.
5. Evaluer les chaînes complètes entre toutes composantes, pas seulement le hub principal; justifier chaque ajout. Vérifier 115260 couples candidats et superposés, 50 métropoles, 26 destinations, intersections nouvelles et historique 14, protections et exclusions. Ne pas déclarer l'autonomie complète sans preuve.
6. Préparer registre d'arbitrage et critères, puis rapports atomiques et vrais Pillow après autorisation d'exécution. Aucun rejeu maritime ni mutation des référentiels. R5 préparé, non déclenché. Aucun changement main/Jira.
