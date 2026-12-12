# WM-UX04 — REL01-A : massif montagneux pictural, candidat

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Périmètre exclusif REL01. Illustration originale générée comme composant seul, jamais comme assemblage final. Source RGB 1536×1024 avec damier intégré (SHA-256 199afcc0c542b54bf76f0783799bdc48391412d3427007f731d23a1510cc6300), extraction Python/NumPy/SciPy/Pillow de l'arrière-plan connecté, protection des blancs internes et décontamination limitée au bord, recalage proportionnel sur canvas RGBA 1024×1024. Candidat transparent REL01-A.png SHA-256 7fbe81a5aecbf63104c009044f6fd1e477b2ae6d4dedd997b4078fb90eb65887. Dimensions 1024 exploratoires dans le prolongement de l'extension cartographique ; BB-GFX-09 et contraintes anatomiques 512×512 ne sont pas déclarées homologuées pour cette nouvelle famille. Source et script d'extraction (SHA-256 264c11777f33bccf20b24b656d4127d7426b28ec920dd4ac0ecee310d4b73b4c) conservés dans le ZIP de revue.

## Composition réelle locale

Moteur cartographique exploratoire BB-GFX V2 : préparation de manifeste/catalogue et recette réutilisant le résolveur V2 au commit exact après publication ; **essais locaux Pillow 12.3.0/NumPy 2.3.5, pas de qualification CI V2 pour ce nouveau candidat**. Base exacte inland-r2.png de l'archive WM-UX03, SHA-256 41f2cd38d9e4e1b738f9660338e6b12623639c7e2b98c77ab80e175d2b0bdeec ; masque SHA-256 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; géométrie commit 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad. Cadre 1860×1800, emprise [80,145,390,445], 6 px/unité. Centre d'essai (970,580) px, tailles de rendu 260 et 360 px, rééchantillonnage Lanczos proportionnel, léger adoucissement alpha de la base et ombre de contact. Positions et tailles illustratives non altimétriques. 35 ancres de destinations existantes protégées par marge de 12 px. Zéro pixel aquatique modifié, zéro pixel modifié hors support alpha du calque composite.

| Largeur | Pixels modifiés | SHA-256 assemblage |
|---|---:|---|
| 260 px | 26935 | 5b56f717634a5265101815c170163977b9bb849ebdddec6157a576f4f3bc7008 |
| 360 px | 47769 | 29b4e897fd72a574518eca28fbaf72381dde41913d89e3778b19f5f70dfd7bbc |

Revue artistique : bien meilleur caractère pictural, contreforts cohérents, absence de contour noir ; le pied du massif reste un peu lumineux et la répétition de chaînes n'est pas testée. Préférence expérimentale 360 px à ce cadrage, validation humaine attendue. Ne pas généraliser cette largeur à tous les zooms.

## Sauvegarde et reprise

Le connecteur ne permet pas de publier la ressource PNG par transfert binaire ; aucun Base64 injecté. **Candidat non publié, non livré et CI non exécutée.** Paquet BB-REL01-A-arborescence.zip à extraire à la racine du clone de spike/world-map-ux :
- assets/world/mountains/REL01-A.png
- scripts/world/v2/catalogues/rel01-a.json
- scripts/world/v2/manifests/rel01-a.json
- scripts/world/v2/compose_rel01.py (SHA-256 5b2a07f3d5447dc9e41637f9d4b1cf5bb519cb4657960cc4f83c52c62a776a25)

ZIP BB-REL01-A-revue.zip : source originale, extraction, calques, assemblages, preuves et copie du paquet de publication. Les deux ZIP sont contrôlés localement. Une fois les fichiers commités, vérifier les empreintes, utiliser le résolveur V2 au SHA exact et lancer python -m scripts.world.v2.compose_rel01 --commit SHA --output rel01-review. Qualification distante du calque, non de l'assemblage complet sur le fond R2 local, dont la réserve WM-UX03 reste ouverte. Aucune modification main, Jira, portraits, géométrie ou routes. Statuts artistique PENDING_HUMAN, technique LOCAL_CANDIDATE, compatibilité PENDING.
