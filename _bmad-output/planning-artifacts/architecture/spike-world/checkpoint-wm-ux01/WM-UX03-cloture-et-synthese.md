# WM-UX03 — Clôture exploratoire et synthèse visuelle

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

**GO artistique et clôture exploratoire demandée par le porteur.** Le porteur a validé explicitement WM-UX03.3 R2 puis demandé « Clôturer WM-UX03 et ouvrir une synthèse visuelle ». La clôture ne vaut pas homologation technique générale, qualification navigateur ni validation d'un référentiel hydrographique.

## Références retenues

| Étape | Référence | Statut |
|---|---|---|
| WM-UX02 | Sols R3 | Validé, CI 48966762664 |
| WM-UX03.1 | Océan R2 | Validé, CI 48968561287 |
| WM-UX03.2 | Littoraux R3 | Validé avec réserves, CI 48971138837 |
| WM-UX03.3 | Eaux intérieures R2 | Validé artistiquement, composition locale Pillow contrôlée ; recette de production R2 distante non publiée et CI R2 non exécutée |
| WM-UX03.4 | Synthèse harmonisée | Revue de l'assemblage existant, sans nouveau rendu de production |
| WM-UX03.5 | Zoom | Revue statique locale, sans test navigateur |

Source géographique inchangée, emprise [80,145,390,445], 6 px/unité, 1860×1800. R1 des eaux intérieures qualifiée par CI 48972280429, conservée ; ne pas assimiler cette CI à une qualification de R2. Les documents précédents restent les références de qualification.

## Contrôle local de R2

Archive de revue wm-ux03-inland-r2-review.zip : intégrité ZIP et huit empreintes PNG conformes à composition-evidence.json. Le fichier layer-channel-r2.png du dossier de travail diffère de l'exemplaire archivé ; l'archive cohérente est retenue comme référence, sans modifier l'archive ni les sources. Empreinte du PNG final inland-r2.png : 41f2cd38d9e4e1b738f9660338e6b12623639c7e2b98c77ab80e175d2b0bdeec. Référence coast-r3-reference.png : db05189c4fa8398432107998b47189924c96bad405a423a130bcf3e1c31a5319. Masque : 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755. Copies locales des matières TER01-A-R2 et TER02-A contrôlées contre les catalogues du commit 2f6b938f232adc5fc7bfbea3987d8f9cca05a6ad (SHA-256 respectifs 7e71bb22a984f2e66ff87893a981a0ba27cd216ffb0e34275083ef3ddf159485 et 486bc15207b48f3a3f18367e28280cadfd5366c52d9b6a8486c891d8ed344cd0).

Recomposition indépendante depuis les PNG du ZIP : Image.alpha_composite dans l'ordre vegetation, channel-r2, basin-r2 sur coast-r3-reference.png, résultat identique pixel par pixel à inland-r2.png. Opacité 100 %. Couches correctement limitées à la terre ou à l'eau ; 94 140 pixels terrestres modifiés, 209 510 aquatiques, zéro hors des couches. Couvertures alpha : végétation 103 322, chenaux 122 307, bassin 105 185 (non additives). Le masque est inchangé ; les berges sont graphiquement modifiées, pas déplacées.

## Synthèse et zoom

Planche locale WM-UX03-synthese/evolution.jpg : quatre rendus authentiques (sols R3, océan R2, littoraux R3, eaux intérieures R2). Planche zooms.jpg : extraction directe de R2, fenêtre 930×900, centre mondial (235,295), zooms relatifs 1, 1,95, 3 et 3,5, interpolation bicubique, aucun détail ajouté. À 3,5 : agrandissement de 1,75 pixel écran par pixel source, hors DPR et caméra réelle. Ces planches ne sont pas de nouveaux assets V2. Empreintes SHA-256 : evolution.jpg b2bc99a3f74495df8a74620bd43df67739adbad116ebcb47bc31d8acc0a6bfec ; zooms.jpg e2c2fc2f15145019e4c42e9d804603994a59377c16e519acd3327b13d1d19fda ; fond-final.jpg 01f94d81d5e6070baa5cf5a38317f3f89a845c87e0eb7864dd694a9fd412f921.

## Réserves et suite

Cohérence chromatique obtenue ; distinction des styles d'eau visible. Berges sableuses encore présentes, reflets discrets, géométrie polygonale perceptible et netteté limitée à fort zoom. Les fenêtres d'étude ne constituent pas une classification réelle des fleuves et lacs, ni une bathymétrie. Recomposition haute densité, publication de la recette R2 et qualification CI, intégration runtime et performances restent à faire avant généralisation. La synthèse s'appuie sur le dernier assemblage accepté sans nouvelle modification graphique. Les PNG locaux R2 et les planches ne sont pas publiés sur GitHub comme ressources runtime ; conserver l'archive de revue pour la reproduction à partir des couches. La clôture est artistique/exploratoire avec ces réserves explicitement maintenues.

Proposition de suite : WM-UX04 — Reliefs et intégration de la végétation, après accord du porteur. Aucun engagement automatique, aucune modification de main, Jira, portraits, géométrie ou routes.
