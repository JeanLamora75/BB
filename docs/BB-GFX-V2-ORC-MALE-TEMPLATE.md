# BB-GFX V2 — gabarit orc masculin v1 (candidat)

- Validation artistique du PNG original donnée par le porteur le 4 décembre 2026 dans ChatGPT.
- Source main contrôlée : 5690a3a8c323b23b78113154afb831a2cb606783.
- PNG : assets/portraits/species/orc/male/base/orc-male-base-original.png.
- 1254 × 1254, 2312306 octets ; blob Git ca52a96893d82a8dc300101753117f5b2b4b1405 ; SHA-256 4f94b586ed1b4aeb47b08f46625adf50b676188b98d80b83cf3953ccb1751f7a. Calcul local sur le PNG validé, concordance de taille et blob avec GitHub.
- Catalogue candidat : scripts/portraits/v2/catalogues/orc-male-template-v1.json. Original immuable, repère png-512, normalisation Lanczos.
- Les 16 ancrages requis par le registre et deux racines de défenses sont des propositions visuelles, non des mesures certifiées. Sur le visage lisse, yeux, sourcils, nez, bouche et défenses restent hypothétiques jusqu'aux premiers calques. Gauche/droite désignent l'image. Les profils masque et palette sont des réservations d'identité sans homologation.
- Décisions validées explicitement par le porteur : position des 18 ancrages proposés, défenses en calques séparés (catégorie tusk existante), oreilles intégrées au gabarit, carnation originale comme référence sans palette supplémentaire approuvée. Remarques : aucune.
- Aucun composant humain compatible par défaut ; aucune modification des humains, du moteur, de Jira ou de la commande de publication. Les règles BB-GFX 10–18, 27, 36 et les autres règles applicables restent normatives. Aucun assemblage produit dans cette étape de définition du gabarit.
- Statuts : original validé artistiquement, intégrité contrôlée, ancrages proposés validés humainement, qualification sur composants réels encore à faire, compatibilité non testée, catalogue candidat non fusionné. Avant production, vérifier les contrats et la CI, établir les profils nécessaires et utiliser un manifeste et une commande V2 autorisés.

## Revue technique

Le résolveur exige un PNG RGBA aux dimensions natives déclarées et une empreinte SHA-256 exacte. Le catalogue ne contient encore aucun composant, scénario ou profil de compatibilité de production : une résolution complète ne peut pas être déclarée réussie. Les profils masque et palette restent réservés. La validation artistique ne vaut pas homologation technique. Ne pas fusionner main sans accord explicite du porteur.

## Correction du format source

CI initiales 47340935455 et 47340942465 : échec du contrôle RGBA ; intégrité, contrat et ancrages réussis. Original RGB conservé sans modification. Copie de production : `assets/portraits/species/orc/male/base/orc-male-base-rgba-v1.png` ; SHA-256 `e061e17de86eb7276fe0868da34260718dee02608da9add40aff9bc9be30caed`. Conversion Pillow 11.3.0 RGB vers RGBA, alpha 255, identité de tous les pixels RGB vérifiée, dimensions 1254 × 1254 inchangées. Le catalogue et le profil anatomique sont reliés à cette copie, sans changement des 18 coordonnées validées. Qualification finale conditionnée aux tests CI.

## Clôture de la qualification du gabarit seul — 4 décembre 2026

- Commit corrigé et testé avant push : `7e29571c26db271fc60667cb5f7776665679e33e`.
- CI [47341268802](https://github.com/JeanLamora75/BB/actions/runs/47341268802) : success ; 4/4 tests (contrat, intégrité, RGBA, ancrages), identité pixel et push réussis. Vérification distante : original blob `ca52a96893d82a8dc300101753117f5b2b4b1405`, dérivé blob `a94f9058cf995e62d272ea4a380c437948ddcbac` (2387831 octets), catalogue et ancrages liés au SHA-256 du dérivé.
- CI 47341268653 : failure sur le commit antérieur à la correction ; CI PR 47341324980 : action_required sur le commit corrigé, pas de succès indépendant déclaré. Qualification du gabarit seul acquise via le job de correction ; contrôle PR indépendant restant avant fusion.
- Aucun composant ni compatibilité homologué ; statut catalogue candidate conservé. Aucune fusion ni modification Jira. Autorisation explicite requise avant fusion.
