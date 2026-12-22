# Roughby — Refonte UX WorldMap
Date : 2026-12-22 | Sally — UX Designer | BMAD 6.12.4
Statut : décisions UX validées par le joueur ; implémentation et recette à réaliser.

## Périmètre
Complément de présentation au [contrat INT-WM01/WM02](int-wm01-wm02-integration-contract.md). Préserver carte V3, réseau réel, état réel de l'équipe, règles de voyage, résolution automatique et modale immersive existante. Ne pas réécrire le moteur. Conserver bandeau supérieur et navigation inférieure. Le Lab conserve ses outils techniques.

## Décisions validées
| ID | Exigence |
|---|---|
| WM-UX01 | Harmoniser avec les écrans validés : parchemin, bordeaux, bleu nuit, dorures fines, composants existants. Titre Monde / Voyages. |
| WM-UX02 | Carte dominante, cible indicative 75 % / panneau 25 %. |
| WM-UX03 | Retirer du jeu commandes techniques, liste redondante des destinations et descriptions géographiques superflues. |
| WM-UX04 | Position réelle signalée par le blason réel de l'équipe et halo doré permanent. |
| WM-UX05 | Localités directement accessibles lumineuses, noms lisibles, routes dorées ; autres localités atténuées mais visibles. |
| WM-UX06 | Destination sélectionnée avec contour rouge et or et itinéraire renforcé. |
| WM-UX07 | Panneau localité actuelle : nom, panorama, lieux visitables et actions. |
| WM-UX08 | Panneau destination : nom, panorama, trajet, durée/coût/fatigue disponibles, action Voyager et Annuler. |
| WM-UX09 | Lieux dynamiques issus du Data Studio, jamais de lieux fictifs codés en dur. |
| WM-UX10 | À l'arrivée, recentrer et afficher automatiquement les lieux de la nouvelle localité. |
| WM-UX11 | Lancer le voyage ouvre la modale immersive existante ; préserver résolution et interruptions. |
| WM-UX12 | Aucun défilement global en usage normal. Si nombreux lieux, seul leur bloc défile. |
| WM-UX13 | Bibliothèque centralisée de panoramas WebP 1536 × 512, ratio 3:1, comics fantasy ; affectation personnalisable Data Studio, secours générique. |
| WM-UX14 | Bibliothèque centralisée d'icônes WebP 256 × 256 transparentes, affichage 48–64 px, affectation Data Studio et secours générique. Ligne entière cliquable, nom et action. |
| WM-UX15 | Quatre commandes flottantes : +, −, recentrer équipe, vue générale. Molette et glisser-déposer ; routes toujours visibles. |
| WM-UX16 | États contextuels non bloquants, sans flash Legacy ni rechargement complet à la sélection. |

## Interactions et états
- Ouverture : sélectionner et centrer la position réelle ; afficher les lieux configurés.
- Aucun lieu : « Aucun lieu à visiter dans cette localité. » Carte utilisable.
- Lieu présent : ouvrir l'activité associée si disponible ; ne pas inventer une activité fonctionnelle.
- Clic destination directement connectée : afficher le panneau voyage ; surligner le trajet. Ne pas déplacer l'équipe avant lancement et résolution.
- Clic inaccessible : message discret, conserver le panneau précédent et la navigation. Aucun voyage invalide.
- Clic localité actuelle, zone vide ou Annuler : revenir au panneau local.
- Survol accessible : mise en évidence. Exploration visuelle libre, sans autoriser de trajet indirect.
- Erreur de lancement : message et navigation disponible. Pas de confirmation superflue.
- Voyage lancé : modale existante, puis retour à la position réelle après résolution, y compris interruption selon contrat existant.

## Références visuelles
Deux maquettes haute fidélité validées en conversation le 22 décembre : (A) Idaho Falls, panneau des lieux Stade/Taverne/Échoppe ; (B) Helena sélectionnée, panneau voyage. Ces noms, lieux, géographie dessinée, blasons et chiffres illustratifs ne constituent pas des données contractuelles. Utiliser les véritables ressources V3 et données du jeu. Les fichiers binaires des maquettes restent à déposer ; ne pas prétendre qu'ils sont présents dans GitHub.

## Ressources
Panoramas génériques : montagne, cité fortifiée, forêt, port, plaine, désert et secours. Icônes indicatives : stade, taverne, échoppe, forge, apothicaire, auberge et secours. Types définitifs selon modèle existant. Grandes illustrations réservées aux interfaces de visite. Vérifier les bibliothèques et conventions existantes avant de fixer les chemins ; éviter duplication et migration inutile. Production graphique distincte.

## Plan progressif proposé à Amelia
1. Examiner uniquement app/world, composants partagés, données de localité et intégration voyage concernés ; identifier les écarts et dépendances.
2. Harmoniser structure, styles, suppression des commandes techniques du jeu, commandes flottantes ; conserver Lab et V3.
3. Mettre en évidence position, accessibilité et sélection à partir des connexions réelles.
4. Implémenter les panneaux contextuels et leurs états, raccordement aux lieux et au voyage existants.
5. Raccorder les bibliothèques et affectations Data Studio sans inventer de données ; prévoir secours.
6. Recette ciblée, corrections, publication progressive selon autorisation utilisateur.

## Critères de recette
- Comparaison visuelle avec les deux maquettes à la résolution de référence du jeu : carte dominante, styles homogènes, navigation conservée, aucun scroll global normal.
- Ouverture et retour de voyage : position réelle, blason et panneau corrects ; aucun flash Legacy en fonctionnement V3 normal.
- Routes accessibles uniquement selon réseau réel ; sélection et annulation cohérentes ; clic invalide non bloquant.
- Localités avec zéro, un ou plusieurs lieux : affichage dynamique ; action uniquement si disponible ; secours graphique si ressource absente.
- Prévisions issues des règles existantes, aucune valeur inventée ; modale immersive, résolution et interruption préservées.
- Zoom, déplacement, recentrage et vue générale fonctionnels ; Lab et autres écrans non régressés.
- Build et tests ciblés indispensables ; rapporter résultats réels et réserves de recette visuelle. Pas de tests redondants.

## Limites
Conception validée, code et faisabilité détaillée non audités par Sally. Chemins d'assets définitifs et intégration Data Studio à confirmer. Aucun changement de gameplay ni de backlog Jira autorisé par ce livrable.
