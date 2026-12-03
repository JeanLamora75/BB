# Lot tatouages humains masculins — propositions Sally / contraintes Winston-Murat

Statut : **candidats conceptuels à sélectionner, NON validés artistiquement**.
Date : 2026-12-02.
Référentiel : branche `docs/spike-portraits-architecture`, BMAD 6.12.4.
Aucun PNG tatouage, assemblage, audit graphique, contrôle SHA-256 du gabarit ni ZIP n'est produit par ce document.

## Référence réellement consultée
- `assets/portraits/species/human/shared/markings/tattoos/human-tattoo-0001.svg` : losange d'encre sur joue gauche de l'image (autour de x179, y282).
- `assets/portraits/species/human/shared/markings/tattoos/human-tattoo-0002.svg` : losange d'encre sur joue droite (autour de x320, y282).
- `assets/portraits/species/human/shared/markings/tattoos/human-tattoo-0003.svg` : losange central sur haut du front (autour de x256, y194).
- `assets/portraits/species/human/shared/markings/tattoos/human-tattoo-0004.svg` : losange sur l'avant du cou (autour de x256, y371).

Ces prototypes SVG sont des formes monochromes minimales ; ils ne sont pas assimilés à des tatouages comics validés.

## 20 propositions originales
| ID | Modèle | Zone cible | Description artistique |
|---|---|---|---|
| T01 | Crocs du dernier rempart | Joue | Trois chevrons-crocs sombres courbés vers la mâchoire, contours ébréchés. |
| T02 | Lacets de bataille | Joue | Coutures géométriques rappelant le laçage d'un ballon fantastique, irrégularités d'encre. |
| T03 | Cible du blitzeur | Pommette sous l'œil | Anneau ouvert et deux segments décalés évoquant une cible de mêlée. |
| T04 | Éclats d'impact | Joue extérieure | Éclats triangulaires en éventail vers l'oreille, composition asymétrique. |
| T05 | Cinq plaquages | Bas de joue et ligne mandibulaire | Cinq entailles d'encre, fines, suivant l'arrondi de la mâchoire ; distinctes d'une cicatrice. |
| T06 | Foudre des gradins | Tempe | Éclair ramifié effilé avec petites ruptures de pigment. |
| T07 | Bélier des mêlées | Tempe | Deux cornes abstraites entrelacées, sans emprunt à une équipe réelle. |
| T08 | Aile du coureur | Tempe | Trois plumes-lames directionnelles, pointe vers l'arrière du crâne. |
| T09 | Nœud des invaincus | Tempe | Deux boucles anguleuses entrelacées, encrage épais sur les intersections. |
| T10 | Tracé de la percée | Tempe / lisière du front | Lignes de course et doubles flèches fragmentées, sans chiffres ni lettres. |
| T11 | Couronne brisée | Haut du front / crâne rasé | Arc incomplet de segments anguleux, centre volontairement ouvert. |
| T12 | Cartographie de la mêlée | Crâne rasé | Réseau court de tracés tactiques ramifiés, avec croisements limités. |
| T13 | Écailles du titan | Crâne latéral rasé | Trois plaques géométriques décalées, ombres de pigment suivant l'arrondi du crâne. |
| T14 | Astre des prolongations | Crâne / haut du front | Rosace originale à huit éclats asymétriques, centre noir texturé. |
| T15 | Griffes du stade | Crâne rasé | Quatre longues traînées d'encre courbes, clairement distinguées de plaies. |
| T16 | Maillons du serment | Cou latéral | Trois maillons déformés et décalés suivant le muscle du cou. |
| T17 | Gorge de fer | Avant du cou | Chevrons en V superposés, orientation suivant le volume laryngé, sans effet d'armure. |
| T18 | Flammes de l'en-but | Base et côté du cou | Flammes géométriques montant depuis la clavicule, irrégulières et compactes. |
| T19 | Totem du défenseur | Cou latéral | Trois écussons abstraits empilés, écaillés, sans blason existant. |
| T20 | Couture du destin | Avant / côté du cou | Large motif vertical de lacets noués, inspiré d'un ballon de sport fantastique. |

## Directives artistiques Sally
- Style comics américain détaillé cohérent avec le mannequin : contour à épaisseur variable, textures et dégradés d'encre simulés par nuances opaques/translucides.
- Aucun symbole existant de faction, équipe, religion, groupe politique ou marque à reproduire.
- Éviter les motifs de tatouage qui se confondraient avec les 13 cicatrices ; varier silhouettes, densités et proportions.
- Les tracés suivent le relief réel du front, pommette, tempe, crâne ou cou ; ne pas plaquer des formes plates sur des volumes.
- Crâne : lisibilité attendue surtout lorsque cheveux rasés ou courts ; occultation naturelle pour les coiffures couvrantes.
- Cou : barbe et équipement peuvent occulter les traits sans les déplacer.

## Contrat technique Winston / exécution Amelia
1. Avant **chaque** tatouage, récupérer le véritable `assets/portraits/species/human/male/base/human-male-base-original.png`; calculer SHA-256 avant et après ; établir identité et ancrages sur les pixels originaux, jamais sur les SVG historiques.
2. Produire un seul tatouage, exclusivement comme composant extrait `RGBA 512×512` transparent, sans autres traits anatomiques ni pixels de peau. Préserver le original. Enregistrer source, calque, masque d'alpha/localisation, manifeste lié au template et à l'empreinte, script et preuves.
3. Dossier proposé (à confirmer par le catalogue réel) : `assets/portraits/species/human/male/parts/markings/tattoos/`. Ne pas réutiliser les IDs des SVG historiques ni enregistrer les résultats composites comme assets runtime.
4. Mettre le tatouage en concurrence d'occultation avec yeux, sourcils, cicatrices, poils faciaux, cheveux et équipement suivant `ARCHITECTURE-SPINE.md` et `ADAPTIVE-COMPOSITOR.md`. Toute priorité entre cicatrice et encre est à décider explicitement si une superposition se produit.
5. Conserver la couleur de tatouage indépendante des couleurs d'équipe ; tester les carnations claires, intermédiaires, mates et foncées sans effacer les volumes originaux.
6. Réaliser **quatre** vrais assemblages Python/Pillow, chacun modifiant simultanément les cinq variables yeux / sourcils / nez / bouche / coiffure, en tenant compte des masques adaptatifs. Ne jamais utiliser un portrait final ni une planche IA.
7. Afficher directement le calque isolé, les quatre compositions réelles, les SHA et les audits ; attendre la validation artistique de l'utilisateur avant le tatouage suivant.
8. Conserver candidats et homologués distincts. Sauvegarder sources, calques, masques, scripts et audits sur GitHub ; vérifier les commits et SHA des fichiers. Le ZIP global intervient en fin de lot après validation conformément à BB-GFX-42 à BB-GFX-46. Aucun uv.

## Gates Murat
- `NOT RUN` actuellement : original PNG lu/comparé, SHA-256, 512×512 RGBA, alpha local propre, hors-zone pixel-perfect, quatre compositions, cinq variables différentes, test des carnations, occultations cheveux/barbes/armure/cicatrices, rendu natif et 512, inspection artistique Sally, sauvegarde vérifiée et CI d'un commit exact.
- SC13 : confirmation visuelle de sa reconstruction Pillow en attente, ne pas la déclarer homologuée ni la prendre comme preuve acquise.
- Ne pas déclarer un modèle validé à partir d'une simple note de conception.

## Gouvernance
Les 20 entrées sont des **propositions de sélection**. Aucune production artistique ne commence sans choix du porteur. Ensuite travail sur une seule entrée à la fois ; validation de l'utilisateur entre chaque entrée.
