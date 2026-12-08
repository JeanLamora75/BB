# Portrait Lab — Bannières H04

Intégration exploratoire sur spike/team-banners. La page /banners est accessible depuis l'espace Portraits ; le bouton de retour conserve l'espèce précédente. Le moteur de portraits et ses routes restent inchangés hors ajout de la délégation bannière.

## Installation
1. Récupérer la branche spike/team-banners.
2. Extraire BB-bannieres-livraison-complete-H04.zip à la racine du dépôt. Le catalogue V6, les 8 formes, les 10 motifs, les 98 dessins et le moteur H04 sont contenus dans cette livraison. Ne pas remplacer le code du Lab par les archives intermédiaires.
3. Relancer le Lab existant : python -m scripts.portraits.v2.portrait_lab --open.
4. Ouvrir Bannières puis, si nécessaire, Actualiser le catalogue.

Avant l'installation, la page s'ouvre et explique les ressources manquantes ; aucun rendu fictif n'est présenté. La publication sur main est distincte.

## Contrat local
- GET /banners : interface indépendante, sections pliables.
- GET /api/banners/catalogue : métadonnées et état ready, sans accès réseau externe.
- GET /api/banners/emblem?id=E001 : miniature neutre transparente, 128 px maximum.
- GET /api/banners/render?shape=B01&motif=M01&primary=%23812d29&secondary=%23c6aa75&emblem=E001 : PNG RGBA 1024 × 1024. Emblème facultatif (vide = aucun). Les variantes conservent leurs identifiants V6 (ex. E049v).
- Le moteur H04 est importé à la demande ; seuls les fichiers du dépôt local sont utilisés.

La galerie filtre par famille et recherche, la génération au hasard conserve les couleurs d'équipe, et l'export utilise le dernier rendu réussi. Le rendu automatique est temporisé et les réponses obsolètes ignorées.

## Contrôles
Commande de smoke test : python -m unittest scripts.portraits.v2.tests.test_lab_banners -v.
Les tests sans livraison restent exécutables ; les essais graphiques V6 sont ignorés si les assets manquent.

Contrôles réalisés le 8 décembre 2026 : syntaxe JavaScript des deux pages et du nouveau bouton vérifiée ; adaptateur Python reproduit localement avec blob Git c21d2e31fc27bba831ac5874816eb01e547df21d vérifié. Sur la livraison H04 locale : 8 formes, 10 motifs, 98 dessins (10 variantes), 3 miniatures RGBA, 3 rendus PNG RGBA 1024 × 1024 (B01/M01/E001, B08/M09/E049v, B04/M07 sans emblème), 4 cas d'absence/V5, 4 paramètres invalides et route inconnue contrôlés. Les appels ont été testés sur l'adaptateur, pas à travers le serveur complet Portrait Lab. Tests navigateur, non-régression des quatre espèces et déploiement sur le poste du porteur restent à réaliser après installation ; pas de certification BB-GFX nominale.

## PERF-01 — Cache de session local

Le moteur H04 de référence (`scripts/teams/banners/renderer.py`) reste inchangé. Portrait Lab utilise `CachedBannerRenderer` : caches LRU bornés de 2 formes (calques, géométrie H03), 10 motifs, 6 masques de composition, 16 emblèmes, 4 bases textiles colorées et 6 assemblages. Les PNG encodés (6) et miniatures (98) sont également mis en cache. Actualiser le catalogue vide tous ces caches ; redémarrer le Lab les réinitialise. Aucun accès GitHub au rendu, aucun changement de résolution ou d'asset. Encodage PNG sans perte à compression rapide.

Galerie paginée (18 dessins par page), recherche sur tout le catalogue. Le navigateur conserve un seul rendu en cours et ne soumet ensuite que la dernière sélection encore pertinente.

Mesures locales sur les assets H04 du ZIP, moteur de référence puis moteur avec cache, hors HTTP et encodage, un passage par cas (second moteur bénéficiant éventuellement du cache disque). En secondes :
- première composition : 1,614 / 1,212 ;
- changement de couleur, même forme/motif : 1,289 / 0,649 ;
- changement d'emblème, même textile : 1,279 / 0,575 ;
- changement de motif, même forme : 1,328 / 0,655 ;
- retour à une composition déjà en cache : 1,218 / 0,00074 ;
- retrait de l'emblème avec textile en cache : 0,694 / 0,00037.

Les 14 comparaisons locales sont identiques pixel pour pixel (6 scénarios chronométrés et 8 variantes avec palettes proches couvrant les 8 formes, diagnostics inclus pour ces 8 variantes). Les temps ne sont pas des garanties sur le poste Windows. Le pic RSS du processus de comparaison, comprenant les deux moteurs, était d'environ 696 Mio ; l'empreinte du Lab seul reste à mesurer. Le calcul du contour H04 reste identique et peut encore dominer un rendu inédit. Les objectifs interactifs de 150–300 ms ne sont pas démontrés par cette passe. Tests de non-régression : `python -m unittest scripts.portraits.v2.tests.test_lab_banners -v`.
