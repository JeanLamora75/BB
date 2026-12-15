# CT06-GEN05 — Clôture géométrique R3.1 et préparation R4

Sally — BMAD UX. Validation explicite BB : trois corrections maritimes et dix critères R3. Les réserves géométriques sont closes, GEN05 global reste ouvert.

## Preuves immuables
R3.1 CI 49472210195, job 152295083502, commit 714a9377760cc4b3edeefb1f1d1f4795d9023af6, artefact 16847288181, 6059666 octets, SHA256 e2af8b6cfdd0288cf21f84e2319663494954c6f7d93294d11aee9335d2564f96. https://github.com/JeanLamora75/BB/actions/runs/49472210195
Contrôle indépendant à la consolidation : CRC conforme, 25 entrées, 24 empreintes internes conformes; graphe R2 et R3.1 mêmes 569 arêtes et 553 noeuds; registre historique 14 intersections identique.
R2 CI 49470939570 artefact partiel 16846662482 SHA256 a858c354a0ad2105167c2d247004021e22f00a74c6041e8cd84473fb692008a5. Rapport R2 absent après erreur de nommage; R2.1 récupération locale. R3.1 corrige sérialisation NumPy, checkpoints atomiques, rapport et rendus.
candidate-graph.json SHA256 da1d878cff55824f5f112b420859af187ea9df31d72cef71d67c3eb903caf885
repair-options.json SHA256 b55eb1fa9e01019e19529abec295354f3ee98bf5e9c77807dbcbec5d14ff9d25
repair-audit.json SHA256 094180ad254bbaa2c4726b7a113d368daa9f57b542adcfe86aa5b6813421f5f4
crossings-historical.json SHA256 92b2d408038bb475562c08f04c95f05c67fc84090ebc3a36bb0caf8517a3bdc6
selection.json SHA256 c1df4e54a6e97fc43a794081f3c459cd3707ea2d835c52794bc1d12a2108daa9
Archive temporaire expire 22 décembre 2026 05:36:38 UTC. Consolidation documentaire versionnée; sauvegarde binaire permanente non effectuée.

## Corrections géométriques validées
| Identifiant natif | Longueur BB | Angle normalisé | Échantillons / exemptés / non autorisés | Variantes / conformes | Variante retenue |
|---|---:|---:|---|---|---|
| R01-R11:LM:BB-D0103/BB-D0131:sea |149.81962977723106|3.1915120006891793|5652/39/0|891/891|gauss_8_8|
| R05-M:R05-N:799.0000000,664.0000000/R05-N:811.0000000,658.0000000 |13.850074112301325|17.626049938341936|534/31/0|873/634|gauss_1_4|
| R12-M:R12-N:1276.0000000,917.0000000/R12-N:1297.0000000,932.0000000 |27.351592784468632|25.908938000792578|1063/22/0|882/528|gauss_0.1_8|

2646 variantes, 2053 conformes. 92 échantillons exemptés selon cap portuaire 8 pixels UHD; pas une dérogation générale. Dix critères R3 validés par BB : périmètre, conservation, ancrages, masque, angle <=45°, simplicité, protections, non-régression, absence de nouveaux croisements intégrés, rendus Pillow. 5 contrôles automatisés vrais, targeted_qualified=true; technical_candidate_qualified=false. 115260 distances superposées égales selon CI. Pas de nouvelle vérification indépendante des distances superposées à cette clôture.
Aucune des trois options intégrée (gain individuel nul). 56670 couples candidats accessibles sur 115260 (49.17%), 58590 inaccessibles; 9/26 destinations reconnectées, 17 restantes, groupes métropolitains 34,11,1,1,1,1,1. Les 14 intersections historiques et la qualification des croisements des options non intégrées restent ouvertes. Réserve contraste maritime vers GEN07.

## GEN05-R4 — Préparation uniquement
Sources : R3.1 artefact 16847288181 et R2 partiel 16846662482, audit CT06.3 et inventaire CT06.1–2, natif épinglé 92ef748f5620209e3653b18db0e4b49ca7e12134, géométrie SHA256 0561d03b71b1e15e033c6681d7b81a734366f739023a37286a6ed3bd2d0698cf, masque e70d70eef1a15f4d358a10e85628efba5df44135808ccdd7e7dd8eca2f9b189b. Réutiliser les 3 polylignes exactes, pas de recherche maritime nouvelle.
Rectification de l'inventaire R2 : 18 accès terrestres non réparés dans repair-audit.json (endpoint_domain_unavailable pour les quatre fenêtres chacun), pas 17. Distinct des 17 destinations non reconnectées. Cibles R01 (6), R02-R04 access0 (1), R06 (1), R08-R12 access1 (1), R08 (5), R09 (2), R10 (1), R12 (1). Vérifier les extrémités exactes et les composantes, prioriser les accès associés aux trois options; ne pas supposer que tous les accès bloquants sont portuaires.
1. R4.1 cartographier les six extrémités des trois options, les accès natifs incidents, les 18 anomalies terrestres et dépendances des 17 destinations/7 groupes métropolitains; distinguer ports, destinations officielles, noeuds techniques, écart raster et rupture réelle.
2. R4.2 rechercher les accès terrestres existants conformes et raccordements aux noeuds candidats existants. Préserver tous les 569 objets arête et 553 noeuds strictement. Aucune scission d'arête acquise, aucun déplacement d'ancrage officiel ou de port. Si raccordement à un axe intérieur exige une scission, produire une proposition distincte et réserve GEN06, sans mutation.
3. R4.3 pour les seuls accès résiduels nécessaires, variantes locales sous masque strict, conservation du sens et des extrémités; pour noeud technique natif hors domaine, diagnostiquer et proposer un nouveau noeud candidat distinct si admissible, sans modifier l'ancien ni créer de jonction fictive. Pour port hors domaine terrestre, qualifier transition modale explicite dans limite existante ou réserver arbitrage; aucune extension implicite de cap. Respecter protections et exclusions; ne pas assimiler un segment natif protégé à un droit de modification.
4. R4.4 évaluer les trois corrections exactes conjointement avec leurs accès (paquets complets aller-retour), comparer les sous-ensembles et gains marginaux; éviter rejet prématuré par gain individuel nul. Justifier chaque ajout par accessibilité réelle ou réserve explicite; n'ajouter aucune nouvelle paire de ports.
5. R4.5 mesurer les 115260 couples candidats et superposés, groupes 50 métropoles, registre 26 destinations; zéro régression et zéro nouvelle intersection non résolue pour tout ajout; 14 historiques conservées distinctement. Aucun objectif d'autonomie déclaré atteint sans preuve. Enregistrer toute option non intégrée et raison.
6. R4.6 sauvegarder atomiquement géométries, audit, rapport, hashes, vrais comparatifs Pillow ciblés avec fond R3 et marqueurs B04; séparer options et arêtes intégrées; préserver les fichiers de raccordement et jonctions historiques. R4 non déclenché. Aucun rejeu GEN02–R3.1, aucune modification main, Jira ou référentiels natifs.
