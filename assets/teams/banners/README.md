# BB — Bannières d'équipe (spike)

Statut : cadrage spike ; direction artistique rustique et B01 révision 2 approuvées le 2026-12-07, calques non homologués.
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
      wear-mask.png
    b02/ ... b08/
  motifs/
    m01.json ... m10.json
  emblems/
    e001/
      source.png
      emblem.png
      tint-mask.png
      cutout.png        # intermédiaire D02, distinct du fichier de rendu
    e002/ ... e088/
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

## Direction artistique
Huit formes universelles : rectangle classique, queue d’aronde, double queue, écu, pennon long, crénelé, arrondi, déchiré de guerre. Aucun style par espèce. Usure éprouvée unique, intégrée au tissu et aux matériaux ; pas de sélecteur d’usure. Toile tissée, coutures visibles, bois, cuir et fer patinés ; aucune pierre précieuse ni dorure excessive. B01 révision 2 est la référence validée. Les six concepts luxueux sont abandonnés et conservés dans l’historique Git au commit 9dc35129c8409915046f66643cf14d55c1588277 ; ne pas réutiliser leurs validations pour les nouveaux gabarits.

## Contrat graphique
- PNG RGBA, canevas carré 1024 × 1024 proposé, vue frontale, fond transparent, hampe et tissu entièrement dans le cadre. Aperçu 512 × 512 et contrôle miniature 128 × 128.
- source.png : référence artistique originale ; base.png : tissu neutre détouré ; fabric-mask.png : couverture textile ; trim-mask.png : zones de galon recolorables ; lighting.png : modulation de volume (gris neutre 128, valeurs inférieures/ supérieures = ombre/lumière) ; hardware.png : métal et attaches non recolorables. wear-mask.png : modulation de l’usure des emblèmes, en niveaux de gris (0 effacé, 255 intact) ; les vrais trous sont portés par l’alpha de base et le masque textile. Les calques exploitables sont alignés sur le canevas, la source originale peut être rectangulaire et conservée sans déformation. Fichiers facultatifs explicitement déclarés dans le catalogue, jamais substitués silencieusement.
- Masques PNG en niveaux de gris : 0 exclu, 255 inclus, antialiasing conservé. Motifs décrits dans le repère normalisé de la zone textile, découpés par fabric-mask. Couverture A/B complémentaire ; pas de débordement sur le métal. Le catalogue précise zone textile et zone sûre d'emblème par forme.
- Emblèmes : PNG RGBA indépendant, tint-mask facultatif, placement proportionnel dans la zone sûre ; conserver proportions et détails peints. Peinture artisanale mate, usure cohérente avec le tissu.
- Couleurs de l'équipe : primary et secondary (#RRGGBB). Les matériaux neutres ne constituent pas une troisième couleur d'équipe. Pas de duplication d'assets par couleur.
- Ordre de composition Pillow : tissu recoloré A/B selon motif, modulation textile, galons, emblème modulé par plis et wear-mask, découpé par le masque textile, métal/attaches. Aucun rendu final IA présenté comme assemblage Pillow.
- Identifiants logiques stables B01–B08, M01–M10, E001–E088 ; chemins en minuscules ASCII ; révision dans catalogue. Un seul catalogue, état planned/candidate/approved explicite et distinct du résultat de test.

## Dix schémas de composition
Périmètre validé par le porteur le 2026-12-07 : M01 uni, M02 bordure, M03 bande verticale (gauche/droite), M04 bande horizontale (haut/bas), M05 diagonale, M06 chevron, M07 croix/croix élargie, M08 pointe centrale/losange, M09 damier, M10 un tiers/deux tiers.
Ces dix familles sont déclaratives, réutilisables sur les huit silhouettes. Calculer la répartition des couleurs dans le repère textile normalisé, intersecter avec fabric-mask et conserver les trous, fibres et matières fixes. Aucun découpage chromatique historique bleu/beige ne doit subsister sur le tissu neutralisé. La bordure du motif est distincte des coutures/galons matériels. Uni : couleur A sur tout le champ, B disponible pour l'emblème et les finitions recolorables. L'emblème doit rester lisible sur toutes les compositions ; dimensions et variantes à valider visuellement. Ne pas dupliquer les PNG par motif ou couleur.
Contrôles prévus : 80 couples forme/motif sur une palette contrastée, contrôle visuel des cas représentatifs et palettes supplémentaires ; pas de certification exhaustive. C02 validée artistiquement le 2026-12-07 : 80 couples principaux et 40 tests de palettes complémentaires rapportés. Les définitions JSON et le moteur C02 existent localement ; publication en attente. L’adaptation aux plis est une approximation, non une simulation physique.

## Catalogue des emblèmes
Catalogue V5 : 88 sujets distincts E001–E088 et dix variantes graphiques P06 (E049v–E058v), soit 98 dessins peints détourés. E087 (dé simple) et E088 (faucon) sont réintégrés conformément à la validation des six planches. Les variantes sont rattachées à leur sujet principal ; ne pas écraser P04. Aucun nouveau dessin ni suppression de sujet.
Les six lots P01-D02 à P06-D02 sont validés artistiquement le 2026-12-07. Le catalogue distingue cette validation de la disponibilité des fichiers et de leur aptitude au rendu. Les 98 sources/cutouts et les 380 fichiers inventoriés ont été vérifiés dans la sauvegarde locale ; publication binaire en attente. Le prototype EP02 est historique : ses validations ne s'appliquent pas aux nouveaux dessins peints.
Les sources principales suivent emblems/e001/ à emblems/e088/ : source.png et cutout.png (intermédiaire D02). Les dix variantes restent dans _bmad-output/test-artifacts/teams/banners/variants/p06/e049 à e058, conformément à la sauvegarde ; leur chemin de production sera arrêté avant intégration runtime. Le manifeste manifest-sauvegarde-2026-12-07.json sous _bmad-output/test-artifacts/teams/banners/ documente provenance et empreintes. Ne pas confondre cutout.png avec emblem.png neutralisé. 
Familles : sport et compétition, combat et brutalité, bestiaire, héraldique et culture, satire populaire, jeu et hasard, vestiges post-apocalyptiques. Emblèmes accessibles indépendamment de l'espèce. Numéros des planches non normatifs. Les silhouettes, proportions et détails peints validés ne doivent pas être redessinés sans autorisation. 
Prochaine étape : neutralisation chromatique et masques de recoloration adaptés aux aplats de peinture mate ; conserver alpha et sources D02, deux couleurs d'équipe, matière et contours lisibles. Éprouver le rendu sur quelques emblèmes représentatifs avant traitement en série, sans perfectionnement systématique. L'ancien prototype monochrome EP02 doit être adapté. Usure principale calculée au rendu à partir du wear-mask et de l'alpha textile. Vérifier la calligraphie et les droits des références satiriques avant diffusion publique.

## Intégration future
Onglets Portraits et Bannières dans Portrait Lab. Page dédiée et routes locales proposées /banners, /api/banners/catalogue, /api/banners/render. Réutiliser le serveur local existant, sans réécrire les moteurs portraits ni consulter GitHub au rendu. Aperçu direct, sections pliables, deux sélecteurs HEX, forme/motif/emblème, export PNG, aléatoire. La configuration persistée d'une bannière contient les IDs et révisions du catalogue ; la palette provient de l'équipe (saisie libre en Lab).

## Production et contrôles proportionnés
1. B01 : référence artistique IA puis validation humaine.
2. Détourage et harmonisation des huit formes (H02 validée artistiquement le 2026-12-07 ; publication des PNG en attente).
3. Neutralisation N02, masques R02 et dix compositions C02 validés artistiquement ; publication des fichiers en attente. Catalogue V5 consolidé, 98 détourages D02 validés ; prochain travail : neutralisation, masques et assemblages. Sauvegarde régulière sur spike/team-banners.
4. Avant intégration : vérifier dimensions/transparence, existence des ressources, débordements A/B, deux palettes contrastées et une palette claire/sombre, lisibilité miniature, régression ciblée de Portrait Lab.
5. Les 46 règles BB-GFX restent normatives ; identifier leurs dispositions spécifiques aux portraits et les adaptations nécessaires avant production nominale de bannières. Aucun nouveau gate lourd ni workflow automatique créé. Ne pas déclencher CLEAN-06 ni écrire sur main sans autorisation.
6. Revue puis publication sur main après validation. Aucun changement Jira.

Références : [BB-GFX V2](../../../docs/BB-GFX-V2-REFERENCE.md), [Architecture Spine](../../../_bmad-output/planning-artifacts/architecture/spike-portraits/ARCHITECTURE-SPINE.md).
