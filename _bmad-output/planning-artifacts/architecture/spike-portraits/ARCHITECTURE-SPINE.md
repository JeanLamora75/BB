---
title: Architecture des portraits composites BB
status: proposed
updated: 2026-11-30
scope: spike portraits et contrat réutilisable
---
# Architecture des portraits composites — V1
Paradigme : composition SVG déclarative, catalogue de ressources et palettes sémantiques. Aucun moteur 3D, IA embarquée ou dépendance lourde. Les chemins ci-dessous constituent le seed d'organisation, pas une architecture globale du jeu.
## Mise à jour normative — 1 décembre 2026
Le [protocole graphique BB-GFX-01 à BB-GFX-14](GRAPHICS-PRODUCTION-PROTOCOL.md) est validé et obligatoire. Il prévaut sur les prescriptions historiques SVG pour la production des portraits PNG du spike. Les règles de catalogue, d'identité, de couleurs d'équipe et d'équipement restent applicables. Les anciens ancrages SVG ne sont pas automatiquement compatibles avec le PNG. Les cheveux sont au premier plan des traits faciaux ; les mèches longues peuvent recouvrir l'armure. La marge du mannequin de 118 px est acceptée et ne justifie pas une compression des cheveux. Le moteur définitif et la migration du catalogue restent à réaliser.

## Invariants
### AD-1 — Format [ADOPTED]
Binds: Sally, Amelia, Murat.
Prevents: incompatibilité graphique.
Rule: SVG natif, width/height 512, viewBox="0 0 512 512", transparence, vue strictement frontale, comics américain, contours et ombres en aplats. Un gabarit fixe par couple espèce/genre, avec repères versionnés. Genres male/female pour toutes les espèces. Les deux gabarits humains ouvrent le spike.
### AD-2 — Organisation et mutualisation
Binds: production et chargement.
Prevents: duplication et chemins dispersés.
Rule: source unique assets/portraits/. Catalogue JSON indexant des identifiants stables; compatibilités explicites par template ID et version. Priorité de réutilisation universel, famille, espèce, genre; union des candidats compatibles, aucune substitution implicite. Ne pas copier un composant commun. Les ressources d'une famille ne sont pas automatiquement compatibles. Identifiants indépendants de la langue UI.
### AD-3 — Nomenclature
Binds: tous les fichiers SVG.
Prevents: collisions.
Rule: minuscules ASCII, tirets, <scope>-<slot>-<NNNN>.svg; scope = shared, identifiant famille, espèce ou espèce-genre. ID logique global identique au basename sans extension; numéros immuables par scope/slot; pas de couleur, de nom d'équipe ni de suffixe final-v2. Version de ressource dans catalogue; conserver révisions incompatibles dans catalogues versionnés et répertoires de révision si nécessaire. Les composants hair-back/hair-front d'une coiffure sont liés par un groupe de variantes.
### AD-4 — Couleurs [ADOPTED]
Binds: SVG, équipe, rendu.
Prevents: duplication par couleur et portraits obsolètes.
Rule: équipe propriétaire de primary et secondary (#RRGGBB). Le rendu reçoit ces couleurs à partir de l'équipe courante; aucune copie dans l'ADN. Zones d'équipement et ornements sportifs utilisent --team-primary, --team-secondary et leurs variantes -shadow/-highlight dérivées par un algorithme central versionné. Bijoux personnels, métal et tatouages personnels restent indépendants. Sans équipe, palette neutre. Un transfert/changement de palette invalide le cache, pas l'identité. Le contraste ne doit pas interdire arbitrairement des couleurs; contour/encrage garantit la lisibilité et peut être testé.
### AD-5 — Carnations [ADOPTED]
Binds: palettes et génération.
Prevents: fichiers dupliqués et stéréotypes.
Rule: palette par espèce, identifiant de carnation indépendant du genre, des origines, des traits et des cheveux. Humains: large gamme de carnations claires, intermédiaires, mates et foncées, avec sous-tons neutres, chauds, froids/olive; couvrir les diversités évoquées (Europe, Afrique du Nord, Afrique, Asie, Inde), sans assignation automatique origine-couleur. Non-humains: deux ou trois luminosités par famille chromatique au démarrage (ex. orc olive clair/moyen/foncé), extensibles selon espèce. Valeurs proposées à valider par Sally. Chaque palette donne skin-base, skin-shadow, skin-highlight; ombres et reflets testés. Pas de recoloration globale du SVG.
### AD-6 — Contrat de composition
Binds: moteur et graphistes.
Prevents: raccords, occultation, collisions SVG.
Rule: repères fixes crâne, ligne des yeux, nez, bouche, oreilles, mâchoire, cou, épaules; calques en coordonnées absolues sans redimensionnement ad hoc. Ordre canonique: background, hair-back, neck, ears, face-base, eyes, eyebrows, nose, mouth, markings, facial-hair, hair-front, equipment, accessories; equipment arrière éventuel distinct avant neck; équipement/ornement occultant découpé en slots front/back si nécessaire. Les masques de visibilité sont déclarés dans catalogue. SVG assemblé inline ou via un document SVG autonome contenant les variables; les CSS de la page ne traversent pas un img externe. Nettoyer les SVG, interdire scripts, événements, liens externes et foreignObject; préfixer IDs internes par instance, réécrire références locales. Renderer unique.
### AD-7 — Identité et catalogue
Binds: recrutement, sauvegarde, rendu.
Prevents: identité changeante.
Rule: ADN conserve schemaVersion, catalogVersion, speciesId, gender, templateId/version, skinPaletteId, hairPaletteId, irisPaletteId, sélection d'IDs de composants. Génération seedée optionnelle; la sélection effective persistée est la vérité. Les cicatrices acquises sont des événements/état visuel distincts; tenue et couleurs d'équipe sont contexte de rendu. Cache dérivé, clé incluant ADN, état visuel, versions, tenue et palette équipe. Les portraits générés ne sont pas committés dans les ressources source. Versionner le catalogue, ne jamais réutiliser un ID. Fallback explicite pour ressource manquante, sans changer l'ADN silencieusement.
### AD-8 — Contrôles
Binds: livraison.
Prevents: ressources orphelines et incompatibilités.
Rule: validateur automatisé des chemins/IDs/slots/viewBox, compatibilités, palettes, références, SVG sûr et ordre des couches; test de rendu masculin/féminin avec mêmes composants autorisés, test de changement d'équipe, déterminisme, absence de clipping et contrôle visuel Sally. Aucun résultat de test revendiqué à ce stade.
### AD-9 — Cadrage et ancrages [ADOPTED pour le cadrage]
Binds: tous les templates, composants et cadres UI.
Prevents: raccords incompatibles et chevauchement du cadre.
Rule: vue frontale type identité, tête et torse, marge supérieure de 128 px réservée au cadre; axe x=256, marges latérales proposées de 16 px. Registre sémantique commun, coordonnées versionnées par template, contours/masques et zones obligatoires; points non applicables explicites. Avant production, validation des repères applicables pour chaque template. Voir [contrat d'ancrage](ANCHOR-CONTRACT.md) pour le vocabulaire et les coordonnées humaines initiales non validées.
### AD-10 — Equipement par poste et visibilité du casque [ADOPTED]
Chaque joueur possède une armure et un casque déterminés par son poste; la résolution des variantes dépend aussi de la compatibilité anatomique du template (espèce/genre). Les deux équipements utilisent les couleurs principale et secondaire de l'équipe. Le casque peut être masqué par une préférence d'affichage du manager, sans modifier l'équipement réel, les caractéristiques, le poste ou l'ADN visuel. Les cheveux et accessoires occultés sont restaurés selon les règles de composition lorsque le casque est masqué. Prévoir des masques et règles d'occultation propres aux casques. La clé de cache inclut le profil d'équipement résolu, les couleurs et la visibilité du casque. Le mapping poste → profil d'équipement reste à définir avec le référentiel des postes du jeu; aucun mapping définitif ni effet gameplay ajouté. Les profils léger/intermédiaire/lourd sont des candidats techniques. Proposition de préférence globale par défaut, surcharge locale à discuter; aucun réglage par défaut décidé.
## Seed de rangement
```text
assets/
  portraits/
    catalog/          # manifest.json et index versionnés
    schemas/
    palettes/         # hair.json, iris.json, materials.json, neutral-team.json
    shared/           # backgrounds, eyes, eyebrows, noses, mouths, hair/{back,front}, facial-hair, markings/{scars,tattoos,warpaint,aging}, accessories/{earrings,headbands,piercings,jewelry}, equipment/{armor,helmets,jerseys}
    families/<family-id>/<category>/
    species/<species-id>/
      species.json
      palettes.json
      shared/<category>/
      male/template.json
      male/base/
      male/parts/<category>/
      female/template.json
      female/base/
      female/parts/<category>/
  teams/
  stadiums/
  competitions/
  trophies/
  items/
  environments/
  ui/
src/                 # futur module portraits, emplacement final selon application
tests/
scripts/
```
Familles candidates: humanoid, greenskin, rodent, reptilian, beast, skeletal. Espèces candidates: human, elf, orc, dwarf, skaven, goblin; extensible, pas un roster validé. Ne créer les dossiers que lorsque leur contenu existe. Les assets de référence non exploitables restent hors catalogue runtime, dans docs/references/portraits/ si droits et nécessité établis. Les livrables et preuves restent dans _bmad-output.
## Métadonnées minimales (exemple non implémenté)
```json
{"id":"shared-headband-0001","slot":"accessories","path":"shared/accessories/headbands/shared-headband-0001.svg","revision":1,"compatibleTemplates":["human-male-v1","human-female-v1"],"colorRoles":["team-primary","team-secondary"]}
```
Les chemins du catalogue sont relatifs à assets/portraits. Une variante de palette n'est pas un SVG.
## Deferred
Stack applicative et chemin de publication runtime selon architecture globale; formats exacts de schémas et tailles cache; palettes HEX définitives; familles et roster final; production graphique et tests. Pas de décision de gameplay ni mutation Jira.
## Statut de revue
Lecture GitHub du dépôt main et des instructions BMAD effectuée. L'arborescence main consultée ne contient pas les fichiers applicatifs du spike match; alignement avec une autre branche à vérifier avant implémentation. Choix de l'arborescence et des noms délégué à Winston, soumis à revue PR. Revue manuelle de cohérence uniquement, scripts uv et gate indépendant non exécutés. Aucun rendu ni test automatisé effectué.
