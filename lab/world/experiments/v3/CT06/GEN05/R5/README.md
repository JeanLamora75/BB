# GEN05-R5 — Clôture expérimentale et transmission R5.1

Sally — BMAD UX. Validation explicite BB du 15 décembre 2026 : 13 transitions portuaires, 17 corrections terrestres, graphe 616 arêtes/588 noeuds. Clôture expérimentale uniquement, GEN05 global ouvert.

## Preuves vérifiées à la clôture
Archive locale GEN05-R5-preuves.zip, 1539611 octets, SHA256 3ca809769432dbe0109c13729f2e14557a0be7139ec12d7143daa2b9c7066290; CRC conforme, 32 entrées, 31 hashes internes conformes, 18 JPEG vérifiés avec Pillow. Script GEN05-R5.py SHA256 aa0c0581833e0c1d89dd3193e8b0d887458fbec51060d6f62ba352778949c22a. Archive et script locaux, non publiés en binaire sur GitHub; ce dossier documente leur provenance et leurs empreintes.
Base R4.1 archive SHA256 20c45ec07f92beba624ce72b2495a6493c72791899b34fbd48689f4bccf396bf; 575 arêtes et 557 noeuds strictement conservés, comparaison directe effectuée à la clôture. R4 CI 49475090369, artefact 16848204508 SHA256 908ece4812b5028f9ceb0ac25d94dcf0ee5002448c52e7d33a6bb0bf874e7ff2. Référentiel R4.1 commit 62db476fc5e78aa0ac1657bf24e114ae3923d806. R5 local, pas de CI R5.
Masque officiel SHA256 e70d70eef1a15f4d358a10e85628efba5df44135808ccdd7e7dd8eca2f9b189b; master SHA256 a2824c882c58d065cf7ac20895c448cb5eeb53eed74451da9589638ce26f6311.
Empreintes vérifiées:
```
1b528c80d7d4a54321720316e308bfa9cf4cd0a25802f50b7f79493191ffd082  report.json
fd7e4b716d36da8dd6def0b592e510c29063df3a7ef39463425b714776cf819f  candidate-graph-experimental.json
604980882c1c921f482f83467742456125fb118b409abee5e28a4f20ddef9944  selected-edges.json
7026e9ce5168ac90014ae3ea836648abccfa6fdfdf40b532a1e9579df66c58a7  repair-audit.json
f90119578bce2eb96785b00f9482c3cfbe7156e7a19e12d92340db2d2da28c29  transition-options.json
d4a585ab1e702b990b1754698acfa130a2c3bd8cb1c8afa512086be6d4fb59ce  land-options.json
f0b6aedb9bb6894c8f9bd76301ea70e5af1320c54e8eff15a0f01f7bbb231ba6  package-audit.json
7bff7346481cb1be63511116c46c635da4ba432ae64e8f68c6b93f14d68cb4b7  destination-decisions.json
```
## Résultats
13 TM qualifiées géométriquement, 11 intégrées; 17/18 options terrestres conformes; 11 paquets admissibles, 2048 sous-ensembles, 10 paquets retenus; 41 arêtes ajoutées (18 RS, 2 CH, 11 TM, 8 LM-L, 2 LM-M), 31 noeuds, 550.4475163550652 BB. Aucun nouveau calcul maritime.
Accessibilité recalculée à la clôture : 101538/115260 (88.095783445%), +44850, 13722 inaccessibles. Composantes de destinations : 319,10,2,2,2,1,1,1,1,1. Métropoles 47/1/1/1; 18/26 destinations desservies. Selon rapport R5, 56688 couples candidats égaux, 115260 superposés égaux, zéro nouvelle intersection, 14 historiques. Ces contrôles de distances et d'intersections n'ont pas été rejoués à la clôture. Contrat TM runtime/schema non qualifié; cap 8 UHD px conservateur proposé, ne constitue pas une dérogation routière générale. Diagnostics Pillow non artistiquement qualifiés.

## R5.1 — Périmètre résiduel, préparation seulement
Métropoles hors composante principale, vérifiées par SCC du graphe R5 et noms géométrie native au commit 92ef748f5620209e3653b18db0e4b49ca7e12134 : BB-D0099 Juneau (composante 10 destinations), BB-D0100 Honolulu (2), BB-D0089 Dover (1).
Huit destinations sans accès mutuel à une métropole : BB-D0128 Kodiak, BB-D0132 Unalaska, BB-D0135 Hilo, BB-D0137 Hana, BB-D0141 Bellingham, BB-D0145 Astoria, BB-D0350 West Palm Beach, BB-D0352 Vero Beach. Hilo/Hana et West Palm Beach/Vero Beach sont déjà des paires reliées, ne pas refaire leurs liaisons internes.
Quatre réserves héritées de package-audit et repair-audit :
- R01-T:R01-N:240.0000000,119.0000000/R01-N:240.0000000,123.0000000 : 76 variantes échouées, chaîne shape-R01 incomplète. Réutiliser les deux accès corrigés de cette chaîne, rechercher uniquement le raccord résiduel; jamais de route traversant l'eau.
- Astoria : complément R01-T:BB-D0142/R01-N:166.0000000,194.0000000 absent des options admissibles R4; diagnostiquer précisément le rejet avant correction ciblée.
- Kapaa : complément R12-T:BB-D0100/R12-N:1160.0000000,874.0000000 absent des options R4; Kapaa déjà desservie, cette réserve concerne notamment Honolulu.
- shape-R09 : deux corrections géométriquement admissibles, non sélectionnées (gain immédiat insuffisant); réutiliser à l'identique, examiner raccord au reste du réseau et Dover.

### Séquence proposée
R5.1-A : figer 616 arêtes/588 noeuds et vérifier archives, inventorier les 10 composantes de destinations et chemins bloqués vers les 11 cibles. Ne pas refaire les campagnes précédentes.
R5.1-B : réutiliser options terrestres, maritimes et TM qualifiées non intégrées et complément admissible existant, diagnostiquer précisément les blocages des quatre réserves; calculer les gains sur toutes composantes.
R5.1-C : uniquement si nécessaire, rechercher des corrections locales pour les accès manquants démontrés, dont le segment R01; maintenir masque strict, 45 degrés, longueur cap 2x native si correction d'un axe, ancrages et ports inchangés, pas de nouvelle paire portuaire sans arbitrage. TM expérimentales selon critères R5. Aucun rejeu maritime des options validées; toute nécessité de nouvelle recherche maritime ou scission d'une arête acquise est réservée à arbitrage.
R5.1-D : tester les chaînes complètes et sous-ensembles utiles, y compris gains combinés, sans privilégier seulement la principale composante. Préserver strictement les 616 arêtes et 588 noeuds; zéro nouvelle intersection non résolue; 14 historiques conservées distinctement.
R5.1-E : 115260 couples candidats et superposés, non-régression, 50 métropoles et 26 destinations, vérifier les onze cibles, mesures avant/après, aucune assertion d'autonomie complète sans preuve. Vérifier les protections et exclusions; contrat TM non certifié pour production.
R5.1-F : sauvegardes atomiques des géométries, rapports et empreintes, comparatifs Pillow ciblés sur fond officiel R3, distinguer options et intégrations. Rapports graphiques diagnostiques, pas de validation artistique implicite.
R5.1 préparé, non déclenché. Aucun rejeu redondant, aucune modification main/Jira/référentiels natifs.