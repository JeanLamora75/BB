# BB — Bannières d'équipe (spike)

Statut : cadrage proposé, non homologué. 2026-12-07.
Responsable artistique : Sally. Proposition architecturale fondée sur ARCHITECTURE-SPINE.md et BB-GFX V2 ; revue indépendante Winston non effectuée.

## Rangement
```text
assets/teams/banners/
  README.md
  catalogue.json
  shapes/
    b01/
      source.png
      base.png
      fabric-mask.png
      trim-mask.png
      lighting.png
      hardware.png
    b02/ ... b06/
  motifs/
    m01.json ... m08.json
  emblems/
    e01/
      source.png
      emblem.png
      tint-mask.png
    e02/ ... e24/
scripts/teams/banners/
  __init__.py
  renderer.py
  catalogue.py
  test_banners.py
tools/portrait-lab/
  unified.html             # navigation existante, à adapter
  banners.html             # onglet/page dédiée, à créer
```
Chemins de production proposés, pas des fichiers déjà présents. Créer uniquement les dossiers nécessaires lors de la production. Source unique sous assets/teams conformément au seed d'architecture. Ne pas déplacer assets/portraits ni modifier les moteurs faciaux. Les preuves éventuelles restent sous _bmad-output/test-artifacts/teams/banners/. Ne pas committer les exports des utilisateurs.

## Contrat graphique
- PNG RGBA, canevas carré 1024 × 1024 proposé, vue frontale, fond transparent, hampe et tissu entièrement dans le cadre. Aperçu 512 × 512 et contrôle miniature 128 × 128.
- source.png : référence artistique originale ; base.png : tissu neutre détouré ; fabric-mask.png : couverture textile ; trim-mask.png : zones de galon recolorables ; lighting.png : modulation de volume (gris neutre 128, valeurs inférieures/ supérieures = ombre/lumière) ; hardware.png : métal et attaches non recolorables. Tous ces calques de forme sont alignés sur le canevas. Fichiers facultatifs explicitement déclarés dans le catalogue, jamais substitués silencieusement.
- Masques PNG en niveaux de gris : 0 exclu, 255 inclus, antialiasing conservé. Motifs décrits dans le repère normalisé de la zone textile, découpés par fabric-mask. Couverture A/B complémentaire ; pas de débordement sur le métal. Le catalogue précise zone textile et zone sûre d'emblème par forme.
- Emblèmes : PNG RGBA indépendant, tint-mask facultatif, placement proportionnel dans la zone sûre ; conserver proportions et relief. Broderie initiale, autres finitions différées.
- Couleurs de l'équipe : primary et secondary (#RRGGBB). Les matériaux neutres ne constituent pas une troisième couleur d'équipe. Pas de duplication d'assets par couleur.
- Ordre de composition Pillow : tissu recoloré A/B selon motif, modulation textile, galons, emblème modulé pour s'intégrer aux plis, métal/attaches. Aucun rendu final IA présenté comme assemblage Pillow.
- Identifiants logiques stables B01–B06, M01–M08, E01–E24 ; chemins en minuscules ASCII ; révision dans catalogue. Un seul catalogue, état planned/candidate/approved explicite et distinct du résultat de test.

## Intégration future
Onglets Portraits et Bannières dans Portrait Lab. Page dédiée et routes locales proposées /banners, /api/banners/catalogue, /api/banners/render. Réutiliser le serveur local existant, sans réécrire les moteurs portraits ni consulter GitHub au rendu. Aperçu direct, sections pliables, deux sélecteurs HEX, forme/motif/emblème, export PNG, aléatoire. La configuration persistée d'une bannière contient les IDs et révisions du catalogue ; la palette provient de l'équipe (saisie libre en Lab).

## Production et contrôles proportionnés
1. B01 : référence artistique IA puis validation humaine.
2. Détourage, neutralisation, masques et test réel Pillow ; puis cinq autres formes et harmonisation ciblée.
3. Motifs et emblèmes ; sauvegarde régulière sur spike/team-banners.
4. Avant intégration : vérifier dimensions/transparence, existence des ressources, débordements A/B, deux palettes contrastées et une palette claire/sombre, lisibilité miniature, régression ciblée de Portrait Lab.
5. Les 46 règles BB-GFX restent normatives ; identifier leurs dispositions spécifiques aux portraits et les adaptations nécessaires avant production nominale de bannières. Aucun nouveau gate lourd ni workflow automatique créé. Ne pas déclencher CLEAN-06 ni écrire sur main sans autorisation.
6. Revue puis publication sur main après validation. Aucun changement Jira.

Références : [BB-GFX V2](../../../docs/BB-GFX-V2-REFERENCE.md), [Architecture Spine](../../../_bmad-output/planning-artifacts/architecture/spike-portraits/ARCHITECTURE-SPINE.md).
