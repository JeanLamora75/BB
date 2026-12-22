# Roughby — Recrutement V1 — Contrat UX
Sally — 22 décembre 2026 — décisions et maquettes validées.

## Décisions
- REC-UX01 : marché global partagé en V1, opportunités locales ultérieures.
- REC-UX02 : nombre X de joueurs proposés par race, période en heures réelles (y compris hors connexion), pourcentage de renouvellement paramétrables dans le Data Studio. Pas de renouvellement manuel côté manager. Valeurs initiales non arrêtées.
- REC-UX03 : sélectionner X joueurs libres existants dans la base pour chaque race. Les clubs de même race consultent le même marché. Après chaque recrutement réussi, retirer le joueur et générer un nouveau joueur libre de la même race pour le proposer immédiatement. Le renouvellement périodique sélectionne parmi les joueurs libres disponibles. Aucun changement des règles de génération.
- REC-UX04 : prime à la signature unique et salaire récurrent ; réutiliser les mécanismes économiques existants, à vérifier.
- REC-UX05 : écran Équipe / Recrutement, liste 2/3 et fiche 1/3 ; navigation actuelle et ordre Effectif, Composition, Entraînement, Recrutement, Contrats. Réutiliser les composants de l'Effectif. Liste défilante, pas de défilement global. Portrait, nom, poste, âge, prime, salaire ; filtres poste, âge, prix, recherche et tri. Race imposée par le club, nombre disponible et délai avant renouvellement visibles. Fiche avec données existantes, caractéristiques, compétences et informations contractuelles. Aucune rareté, aucun filtre ni badge de rareté, aucun numéro de maillot dans le marché.
- REC-UX06 : recrutement direct, sans enchères ni négociation. Modale avec identité, portrait, prime, salaire, trésorerie avant/après, effectif après signature, annuler/confirmer. Vérifier disponibilité, race, trésorerie, capacité et restrictions existantes. Un seul recrutement concurrent peut réussir ; aucun débit en cas de refus. Notification discrète de succès, maintien sur le marché et conservation des filtres.
- REC-UX07 : conserver intégralement identité, portrait, âge, race, poste, caractéristiques, compétences, popularité et expérience existantes. Affecter au club, appliquer les règles existantes de numéro de maillot (attribution libre automatique à vérifier), pas d'affectation tactique automatique. Indication temporaire de nouvelle recrue.
- REC-UX08 : actualisation non intrusive sans flash, rechargement global, déplacement brutal ni perte de sélection valide. Si joueur sélectionné indisponible, message explicite. Nouveaux joueurs selon filtres et tri actifs. État vide avec réinitialisation des filtres. En cas d'erreur réseau, conserver l'affichage et désactiver temporairement le recrutement.
- REC-UX09 : éditeur Data Studio distinct de la génération : taille par race, période réelle en heures, pourcentage renouvelé, état par race (libres et proposés), dates de renouvellement, renouvellement forcé réservé à l'administration pour recette. Remplacement après achat systématique.

## Maquettes
REC-M01 V3 validée : continuité avec l'écran Effectif actuel, sans rareté. REC-M02 validée : modale de confirmation. Les images doivent être transmises séparément ; les données et tarifs illustrés sont fictifs, la périodicité du salaire illustrée n'est pas une exigence. Les exigences textuelles priment sur les écarts des images (ordre des onglets, trésorerie et effectif après recrutement). Réutiliser portraits et ressources existants, ne pas introduire de blason fictif sur les joueurs libres.

## Direction artistique
DA-01 : la première maquette immersive constitue une cible artistique future, distincte de la V1. Pas de refonte globale dans ce lot.

## Hors périmètre
Génération de profils, rareté, transferts interclubs, enchères, négociations, recrutement local, refonte graphique générale.

## Transmission architecture
Winston doit vérifier les modèles et services existants, définir la sélection et la persistance du marché partagé, le renouvellement réel, la concurrence et l'atomicité du recrutement, le remplacement généré et la reprise sur erreur, les règles économiques et d'effectif existantes, la synchronisation UI, le Data Studio et les tests. Les détails techniques et valeurs par défaut restent à valider. Aucun code modifié par Sally.
