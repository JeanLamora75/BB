# WM-UX03.1 — Premier essai des eaux R1 : preuves et revue

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Candidat à revue humaine. WM-UX02 clôturée avec réserves. Moteur BB-GFX V2 cartographique exploratoire, sources 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad, composition des terres R3 e6305f2a225f8c7324a4ec0269fc3aadb7bd6429, exécution d3b406fd4be223d6cf53bcc55f75bd581272a484. Manifeste scripts/world/v2/manifests/wm-ux03-water-r1.json, catalogue et manifestes des quatre matières R3 inchangés. Eau procédurale Pillow/NumPy, pas de texture de substitution.

CI production 48967875787 completed/success, préservation de la géométrie, des routes, des sources, de R3 et des portraits contrôlée. Artefact wm-ux03-water-review ID 16614650164 récupéré ; ZIP intègre, empreintes des quatre PNG conformes au JSON. Pillow 11.3.0, NumPy 2.2.6. Rendu 1860×1800 RGBA opaque. Vérification indépendante : les 2 404 226 pixels terrestres sont strictement identiques à R3, 943 774 pixels hors terre, 943 767 modifiés. Masque identique à R3. Empreintes SHA-256 :
- water-pilot-r1.png : db188b19af51426cb2620de3532746b040d05d58eb2d93930071225728c7fa02
- terrain-r3-reference.png : fa33bd89ca6224f18c1bd95449ffd3d8367451a1918a736b1326cb70047e3381
- shore-detail.png : bc6b7401de36cd24d28180572023a1a217f8fb2b3791349103474a4ab47eb3b6
- land-mask.png : 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755

Revue Sally : meilleur contraste terre/eau, variations bleu-vert et impression de profondeur, fins coups de pinceau discrets. L'éclaircissement côtier reste trop uniforme et parfois ressemble à un halo. L'eau des espaces étroits ressemble encore à celle de l'océan. L'effet de proximité ne représente pas une bathymétrie. Le référentiel ne contient pas de classification explicite des eaux ; avant toute différenciation géographique des fleuves et lacs, établir leurs identifiants et emprises à partir des sources BB. Aucune nouvelle géométrie ou voie maritime inventée.

Recommandation : après revue humaine de R1, approfondir les littoraux (variations de rive, écume localisée et fond peu profond) et distinguer le style visuel des eaux intérieures sans présumer leur classification. Pas de modification des sols ni ajout de relief ou animation. Recette : python -m scripts.world.v2.water_pilot --commit d3b406fd4be223d6cf53bcc55f75bd581272a484 --output water-review. Code, manifeste et preuves conservés sur GitHub ; les PNG sont dans l'artefact CI, susceptible d'expirer, et ne sont pas publiés comme assets runtime. Validation artistique PENDING_HUMAN, compatibilité PENDING. Aucun changement de main ou Jira.
