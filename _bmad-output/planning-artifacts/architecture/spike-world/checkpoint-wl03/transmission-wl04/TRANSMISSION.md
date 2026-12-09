# BB World Lab — Transmission Sally → Winston

Date : 8 décembre 2026. WL03 clôturée par validation du porteur. Spike, non production. WL04 à ouvrir, non commencé. BMAD cible v6.12.4. Français. GitHub source de vérité fichiers, Jira backlog. Aucun changement Jira ni publication dans cette transmission.

## Sources à charger progressivement
- Branche `spike/world-lab-w05`, référence immuable `4fdc0dea347963b810c256acf9357074cbc74398`.
- [W05 maître](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/W05-maitre.svg), blob Git `bfbb99474943bd144cf90d0a69814dfd9a62683f`, viewBox 0 0 1448 1086 ; [catalogue](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/catalogue-55-entites.json), [surfaces](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/surfaces-222.csv).
- [WL01 cadrage](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl01/WL01-cadrage-fonctionnel.md).
- [WL02 référentiel](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-referentiel-destinations.md), [CSV](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-destinations-50.csv).
- [BB-GFX V2](https://github.com/JeanLamora75/BB/blob/main/docs/BB-GFX-V2-REFERENCE.md) ; AGENTS.md sur main.
- WL03 : fichiers locaux, dépôt main annoncé pour le lendemain mais non confirmé. Ne pas présumer leur présence distante. Deux archives séparées (voir archives.json) à conserver ; demander leur rattachement à la nouvelle conversation si nécessaire. Les rapports et catalogue joints sont des copies locales, non des publications GitHub.

## Invariants et décisions validées
- 222 surfaces, 8 305 sommets recensés, 54 territoires géométriques (50 États + 4 autonomies), DC conservé sans géométrie. 12 régions de navigation distinctes des territoires. Aucun redessin ni déplacement.
- Monde entièrement visible, régions accessibles/verrouillées, sans brouillard ni villes. Scénarios de simulation : début, intermédiaire (6/12), intégral. Carte régionale : noms et frontières des États, destinations directement sélectionnables. Monde → région → destination → équipes → match simulé. Pas d'écran État intermédiaire, pas de progression ni match réel. Retour conserve contexte, zoom/pan/recentrage, panneaux adaptatifs ordinateur/mobile, affichage progressif des noms et liste complémentaire. Gestion hybride des densités : regroupement temporaire et zoom ; à terme Mary remplace les lieux trop proches après validation du porteur. Ne pas supprimer ni déplacer les 50 actuels dans WL04.
- Corpus WL02 externe au SVG : id,nom_americain,nom_bb,categorie,territoire,surface,x,y. Noms américains provisoires, positions SVG validées, pas de lat/long. Cible 1 000 destinations par paliers 50/250/500/1000, répartition expérimentale équilibrée. Pas d'invention de nouvelles destinations.

| Région | Territoires | Surfaces | Pilote | Cible indicative |
|---|---|---:|---:|---:|
| R01 Pacifique | WA OR CA NV |30|6|85|
| R02 Rocheuses | ID MT WY UT CO |7|7|104|
| R03 Sud-Ouest | AZ NM IND-02 |6|0|53|
| R04 Grandes Plaines | ND SD NE KS OK |12|2|105|
| R05 Golfe du Mexique | TX LA MS AL |27|9|87|
| R06 Grands Lacs | MN WI MI IL IN OH IND-01 |12|6|124|
| R07 Centre-Est | IA MO AR KY TN |10|0|93|
| R08 Sud-Est | GA FL SC NC IND-04 |31|7|87|
| R09 Atlantique central | VA WV MD DE NJ PA IND-03 |16|0|113|
| R10 Nord-Est | NY VT NH ME MA CT RI |26|7|105|
| R11 Alaska | AK |35|3|27|
| R12 Hawaï | HI |10|3|17|

## Graphisme et livraison
32 originaux validés : B01 4 textures, B02 8 montagnes, B03 8 forêts, B04 4 marqueurs M/V/P/L, B05 8 ornements. Six R1 préférées : quatre textures + F06/F08. Originaux immuables. Catalogue local `scripts/world/catalogues/wl03.json`, assets `assets/world/{textures,mountains,forests,destinations,ornaments}/`, scripts `scripts/world/spike/`, preuves `_bmad-output/test-artifacts/world/wl03/`, géométrie régionale dérivée `_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl03/WL03-1b-regions.svg`. Arborescence proposée lors de la consultation architecturale dans WL03, à confirmer sur main par Winston, pas de certification indépendante. L'archive main contient les pilotes et les assets ; l'archive C05-V2 contient les treize cartes harmonisées mais n'est pas structurée pour dépôt direct sur main. Ne pas la décompresser aveuglément à la racine.

Carte monde B06-V3, Pacifique B07-V3, R02–04 C01, R05–07 C02-V2, R08–10 C03-V2, R11–12 C04-V2. C05 contrôle des sources, C05-V2 post-traitement raster des 13 cartes, validé par le porteur. Pas de recomposition de la densité ni de repositionnement des libellés durant C05-V2. PNG de preuve, pas un format runtime imposé. Reliefs décoratifs indicatifs. Contrôles historiques : 12 empreintes régionales concordantes, 50 destinations dans leur surface, 32+6 assets contrôlés. Les deux PNG pilotes n'avaient pas d'empreinte historique dans leurs rapports ; C05 a enregistré leurs empreintes présentes. Rapports joints pour lecture ciblée. Pas de certification BB-GFX V2, pas de test interactif ou performance mobile. Les PNG originaux de production sont lourds (bibliothèque originale ~77,6 Mo ; monde ~11,23 Mo ; Pacifique ~5,73 Mo).

## Mission proposée WL04 — à valider par étapes
1. WL04.1 : vérifier état de main et références réellement accessibles ; inspecter uniquement le socle technique pertinent du dépôt ; établir contraintes, inventaire et contrat des données. Distinguer preuves, sources et assets runtime. Proposer choix d'architecture et demander validation.
2. WL04.2 : concevoir rendu, transformations coordonnées SVG/écran et hit-testing, séparation calques et données, états de verrouillage, navigation et retour, densité et zoom.
3. WL04.3 : stratégie mobile (compression, résolution, cache, chargement progressif), budgets mesurables à proposer, scénarios 50/250/500/1000. Pas de seuil arbitraire présenté comme acquis.
4. WL04.4 : contrats d'interface/données, tests et critères d'acceptation, arborescence définitive et plan de mise en œuvre du visualiseur. Préparer transmission au développeur/QA après validation. Aucun développement ni publication sans autorisation.

Aucun workflow supplémentaire à activer automatiquement. Recherche externe uniquement après accord. Ne pas charger l'historique complet ni les 38 images pour ouvrir WL04. Si le dépôt des archives est absent, poursuivre le cadrage documentaire en signalant les vérifications bloquées.
