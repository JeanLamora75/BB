# BB World Lab — WL01 : cadrage fonctionnel consolidé

**Statut : WL01.1 à WL01.4 validées par le porteur — 8 décembre 2026.**
Agent : John, Product Manager BMAD (version cible du projet 6.12.4). Phase spike uniquement.
Branche : `spike/world-lab-w05`. Référence géographique : commit `54ef0bfcd5822eb6c94f4b6128b7c2d8d2398bf8` (W06), W05 figé au commit `f656b5b3b8b1220fa26a265401fad28d0f9bc78d`.

## WL01.1 — Vision et périmètre

Option A validée : visualiseur et simulateur, sans éditeur. BB World Lab reproduit l'expérience cartographique du futur joueur pour expérimenter, observer et valider avant production. Les outils de contrôle sont secondaires. Le mode joueur est proposé comme affichage par défaut dans la V2 validée ; les commandes du laboratoire restent séparées.

Invariants : géométrie, identifiants et rattachements immuables ; données et habillages expérimentaux indépendants ; aucune architecture imposée par WL01. Aucun développement ni édition du monde, des villes, équipes ou régions, aucun éditeur graphique, aucune publication officielle, aucun moteur de match, progression réelle, économie/gacha, effectifs, comptes/sauvegardes, administration ou multijoueur.

Entrées certifiées (chemins relatifs au dossier spike-world) : `checkpoint-w05/W05-maitre.svg`, `checkpoint-w05/catalogue-55-entites.json`, `checkpoint-w05/surfaces-222.csv`. Les cartes numérotées W06 sont des contrôles, pas l'interface joueur. Voir [clôture W06](../checkpoint-w06/CLOTURE.md).
**Rectification documentaire :** le chiffre intermédiaire de 51 entités cité en WL01 est remplacé par le référentiel final W06 : 50 États inspirés, 4 autonomies IND-01 à IND-04, 54 entités avec géométrie, DC sans géométrie, 55 entités au total et 222 surfaces. Aucun changement de source ni de périmètre fonctionnel.

## WL01.2 — Parcours et besoins du joueur

Monde → sélection d'une région accessible → carte régionale présentant pays/États et destinations → sélection directe d'une ville/lieu → équipes → choix adverse et lancement simulé. Deux sélections pour atteindre une destination, hors zoom/déplacement. Aucun écran intermédiaire pays/État. Navigation retour et maintien du contexte. Monde intégralement visible dès le début (option A de découverte) ; cartes régionales progressivement accessibles, les autres signalées comme verrouillées. Pas de brouillard. Les règles de déverrouillage réelles sont hors périmètre.

| ID | Besoin joueur | Priorité |
|---|---|---|
| J01 | Visualiser la carte mondiale | P0 |
| J02 | Identifier les zones géographiques | P0 |
| J03 | Accéder à une carte régionale | P0 |
| J04 | Identifier les pays et États | P0 |
| J05 | Localiser les villes | P0 |
| J06 | Sélectionner directement une ville | P0 |
| J07 | Consulter les équipes disponibles | P0 |
| J08 | Sélectionner une équipe adverse | P0 |
| J09 | Accéder au lancement d'un match | P0 |
| J10 | Revenir au niveau précédent | P0 |
| J11 | Déplacer et agrandir la carte | P0 |
| J12 | Identifier les destinations/territoires indisponibles | P1 |
| J13 | Rechercher une ville ou équipe | P2 |
| J14 | Retrouver ses favoris | P2 |
| J15 | Visualiser événements et compétitions | P2 |

Les priorités joueur ne sont pas celles du Lab : les états de verrouillage sont P0 pour la simulation. Les équipes et états restent des données de test ; aucun match réel.

## WL01.3 V2 — Monde, contenus et scénarios

Cible à terme : environ 1 000 destinations (villes ou lieux), majoritairement inspirées des villes américaines existantes, avec position relative approximativement fidèle et adaptée au monde fracturé, noms fictifs propres à BB. Les lieux fictifs sont autorisés. Répartition géographique équilibrée plutôt qu'uniforme ou strictement démographique : tenir compte de superficie, forme, densité, intérêt ludique et lisibilité ; pas de quota définitif. Typologie validée : capitale/métropole, ville importante, petite ville/village, lieu particulier (arène, forteresse, campement, etc.).

Informations fonctionnelles candidates : identifiant stable, référence réelle si applicable, nom BB, entité et carte régionale de rattachement, position adaptée, type, accessibilité et équipes simulées. Ce n'est pas un schéma technique. Corpus externe au SVG ; sélection, renommage et répartition détaillée relèvent de WL02 et WL06. Ne pas assimiler automatiquement entité géographique et carte régionale ; leur regroupement reste à concevoir.

Monde : visibilité complète, distinction accessible/verrouillé, indication d'indisponibilité en cas de sélection verrouillée, déplacement/zoom. Région : sélection directe des destinations, noms, frontières, marqueurs, lisibilité et interactions tactiles. Identité médiévale portulan à expérimenter sans modifier le SVG.

| Scénario | Description | Priorité Lab |
|---|---|---|
| S01 | Début de partie, monde largement verrouillé | P0 |
| S02 | Progression initiale, ouverture de nouvelles cartes | P1 |
| S03 | Progression intermédiaire | P0 |
| S04 | Progression avancée | P1 |
| S05 | Monde intégral, environ 1 000 destinations à terme | P0 |
| S06 | Forte densité locale | P0 |
| S07 | Destination indisponible | P0 |
| S08 | Territoire fragmenté | P0 |
| S09 | Ville sans équipe | P0 |

Aucun pourcentage de progression ni règle de déverrouillage n'est fixé. Les trois états principaux initiaux sont S01, S03, S05.

## WL01.4 — Priorités et validation

P0 = indispensable à démontrer ; P1 = complémentaire ; P2 = reporté. Ce sont des capacités, pas des tickets ou choix techniques.

| Module | ID | Fonctionnalité | Priorité |
|---|---|---|---|
| M01 Cartographie | WL-F01 | Charger le gabarit maître | P0 |
| M01 | WL-F02 | Carte mondiale | P0 |
| M01 | WL-F03 | Cartes régionales | P0 |
| M01 | WL-F04 | Déplacement | P0 |
| M01 | WL-F05 | Zoom | P0 |
| M01 | WL-F06 | Recentrage | P0 |
| M01 | WL-F07 | Adaptation écran | P0 |
| M02 Inspection | WL-F08 | Identifier les entités | P1 |
| M02 | WL-F09 | Mettre en évidence les surfaces associées | P1 |
| M02 | WL-F10 | Consulter les métadonnées | P1 |
| M02 | WL-F11 | Afficher/masquer les frontières | P1 |
| M02 | WL-F12 | Afficher/masquer les identifiants | P2 |
| M02 | WL-F13 | Consulter les entités sans géométrie | P2 |
| M02 | WL-F14 | Identifier la version du gabarit | P0 |
| M03 Expérience joueur | WL-F15 | Sélectionner une région | P0 |
| M03 | WL-F16 | Sélection directe d'une destination | P0 |
| M03 | WL-F17 | Consulter les équipes | P0 |
| M03 | WL-F18 | Sélectionner un adversaire | P0 |
| M03 | WL-F19 | Lancement simulé du match | P0 |
| M03 | WL-F20 | Navigation retour | P0 |
| M03 | WL-F21 | Réinitialiser le parcours | P0 |
| M03 | WL-F22 | Basculer mode joueur/laboratoire | P0 |
| M04 Simulation | WL-F23 | Charger le corpus de destinations | P0 |
| M04 | WL-F24 | Sélectionner un scénario | P0 |
| M04 | WL-F25 | Afficher villes et lieux | P0 |
| M04 | WL-F26 | Afficher les équipes simulées | P0 |
| M04 | WL-F27 | Simuler les états d'accessibilité | P0 |
| M04 | WL-F28 | Réinitialiser le scénario | P0 |
| M05 Rendu | WL-F29 | Comparer les styles | P1 |
| M05 | WL-F30 | Couleurs territoriales | P0 |
| M05 | WL-F31 | Frontières | P0 |
| M05 | WL-F32 | Marqueurs de destinations | P0 |
| M05 | WL-F33 | Visibilité des noms | P0 |
| M05 | WL-F34 | Bannières et emblèmes | P1 |
| M05 | WL-F35 | Activer/désactiver les couches | P1 |
| M05 | WL-F36 | États visuels d'interaction | P0 |
| M06 Diagnostic | WL-F37 | Mesurer chargement initial | P0 |
| M06 | WL-F38 | Mesurer transitions | P0 |
| M06 | WL-F39 | Mesurer fluidité | P0 |
| M06 | WL-F40 | Mesurer volumes chargés | P0 |
| M06 | WL-F41 | Consulter les erreurs | P1 |
| M06 | WL-F42 | Tester dimensions écran | P0 |
| M06 | WL-F43 | Compter automatiquement les interactions | P2 |
| M06 | WL-F44 | Tableau de synthèse des mesures | P2 |

Total : 44 capacités, 32 P0, 8 P1, 4 P2. M01, M03, M04 et M05 centraux ; M02 et M06 support. Les mesures peuvent utiliser des outils existants sans interface dédiée.

Objectifs OBJ01 expérience cartographique, OBJ02 parcours jusqu'au match simulé, OBJ03 répartition des destinations, OBJ04 accessibilité progressive, OBJ05 identité artistique, OBJ06 ordinateur et mobile, OBJ07 performance (tous P0) ; OBJ08 inspection technique (P1).

Paliers cumulatifs et réutilisables : environ 50 destinations représentatives sur plusieurs territoires, 250 (diversité), 500 (cohérence et montée en charge), 1 000 (monde cible). Monde entier visible dès le premier palier. Le corpus final n'est pas exigé au démarrage de la réalisation.

### Critères d'acceptation (33)

| ID | Critère |
|---|---|
| AC01 | Gabarit maître inchangé |
| AC02 | Ensemble des géométries certifiées correctement exploité |
| AC03 | Référentiel final des 55 entités préservé (54 avec géométrie et DC sans géométrie ; rectification du chiffre intermédiaire 51) |
| AC04 | 222 surfaces conformes à la source |
| AC05 | Aucun rattachement géographique modifié |
| AC06 | Monde entièrement visible au démarrage |
| AC07 | Distinction immédiate entre cartes accessibles et verrouillées |
| AC08 | Destination atteinte en deux sélections depuis le monde, hors zoom/déplacement |
| AC09 | Aucun écran intermédiaire pays/État |
| AC10 | Consultation des équipes d'une destination |
| AC11 | Déclenchement simulé du match |
| AC12 | Retour sans perte du contexte cartographique |
| AC13 | Exploitation d'environ 1 000 destinations au palier final |
| AC14 | Identifiants uniques |
| AC15 | Rattachement géographique cohérent |
| AC16 | Inspiration majoritairement américaine |
| AC17 | Position approximativement fidèle, adaptée à la géographie fracturée |
| AC18 | Répartition territoriale équilibrée et justifiée |
| AC19 | Toute destination déverrouillée sélectionnable |
| AC20 | Identité médiévale portulan |
| AC21 | Cohérence visuelle monde/régions |
| AC22 | Frontières, noms et destinations lisibles |
| AC23 | Types de destinations distinguables |
| AC24 | États d'accessibilité distinguables |
| AC25 | Habillage indépendant de la géométrie maître |
| AC26 | Chargement initial à froid ≤ 3 s |
| AC27 | Transition régionale ≤ 500 ms |
| AC28 | Transition vers équipes ≤ 300 ms |
| AC29 | Fluidité cible 60 FPS |
| AC30 | Fluidité minimale acceptable 30 FPS |
| AC31 | Largeur minimale d'écran testée 360 px CSS |
| AC32 | Zone tactile de sélection ≥ 44 × 44 px CSS |
| AC33 | Zéro erreur bloquante durant les parcours |

AC26–AC32 : cibles expérimentales validées comme hypothèses, non performances constatées ni normes certifiées. Appareils, conditions réseau, protocole et seuils à préciser avec Winston ; tests réels mobiles à distinguer de l'émulation. AC01–AC33 restent à démontrer lors du spike ; aucune réussite runtime revendiquée.

## Feuille de route validée et transfert

| Étape | Responsable proposé | Livrable attendu |
|---|---|---|
| WL01 | John | Cadrage fonctionnel (présent document) |
| WL02 | Mary | Méthode de sélection, typologie, répartition, premier échantillon |
| WL03 | Sally | Expérience cartographique, marqueurs, interactions, identité visuelle |
| WL04 | Winston | Architecture du Lab, SVG, couches, données, performances |
| WL05 | Amelia | Réalisation progressive des capacités indispensables |
| WL06 | Mary puis Sally | Extension du corpus jusqu'à environ 1 000 |
| WL07 | Murat | Validation fonctionnelle, géographique, ergonomique et performance |

Un seul agent actif par conversation ; chaque étape soumise à autorisation et validation. Pas de cycle complet de production ouvert. WL02 constitue la prochaine étape, non démarrée. Questions ouvertes : regroupement régional, sélection et noms des destinations, règles réelles de progression (hors spike), protocole de mesure, choix artistiques et techniques.

## Registre de clôture

WL01.1 : option A visualiseur/simulateur validée.
WL01.2 : parcours et priorités J01–J15 validés.
WL01.3 V2 : monde visible, objectif ~1 000, typologie, répartition équilibrée et scénarios validés.
WL01.4 : priorisation, paliers, scénarios, 33 critères, cibles expérimentales et feuille de route intégralement validés.
Autorisation explicite de consolider et sauvegarder sur la branche dédiée, sans modification du gabarit. Ce document unique remplace les formulations intermédiaires ; il ne remplace aucun fichier géographique. Pas de modification de main ou Jira, pas de développement, pas de recherche de villes.
