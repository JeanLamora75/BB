# TAC03 — Contrat UX du référentiel tactique Roughby

Date : 2026-12-18 — Sally, UX Designer BMAD 6.12.4.
Statut : arbitrages UX A à G validés par BB, publication sur main autorisée.
Références normatives : [TAC01](../../product/tac01-tactical-catalog-contract.md) (blob 69571d79d20cfb29f2150ede01493f8f13558180), [TAC02](../../architecture/club/tac02-tactical-catalog-architecture-contract.md) (blob 2a0294911959796ff12dfd8807077a15b3280fa6), [COMP01](../../architecture/club/comp01-lineup-architecture-contract.md), [COMP02](comp02-lineup-ux-contract.md), COMP03–04 implémentés.

## 1. Disposition (A, F, G)
Conserver la navigation Équipe / Composition, le header et la navigation basse du Shell. Réutiliser les composants Effectif, portraits existants, parchemin, rouge sombre, accents dorés et terrain vert. Deux onglets indépendants Offensive (réception) et Défensive (engagement). Sélecteur au-dessus du terrain, filtré par mode : cinq modèles par onglet, noms et ordre issus du référentiel. Afficher distinctement la tactique du brouillon et le modèle consulté. Terrain dominant, demi-terrain 15 colonnes × 13 lignes, médiane en haut, en-but en bas, conversion COMP01. Panneau des remplaçants conservé à droite, groupé par poste réel avec priorité, disponibilité et commandes de réorganisation. Ne pas supprimer les interactions COMP. Les joueurs disponibles restent accessibles via le terrain et le banc existants ; ne pas ajouter un troisième panneau permanent dans TAC04.
Fiche tactique dans un panneau escamotable, sans réduire la surface utile du terrain ni masquer les commandes de sauvegarde de manière permanente. Sur mobile, superposition fermable, contenu défilable si nécessaire, retour au terrain sans perte du brouillon. Préserver la navigation du Shell et éviter le débordement horizontal de la page. Sélection puis destination et clavier en complément du glisser-déposer ; focus visible, retour du focus au déclencheur à la fermeture, libellés accessibles.

## 2. Consultation et application (B, C)
Choisir une entrée ouvre sa fiche et un aperçu miniature des cases du modèle, orienté comme le terrain. La consultation seule ne modifie ni tactic_id, ni joueurs, ni cases, ni banc, ni sauvegarde. Afficher nom, description, objectif, points forts, points faibles, profils recommandés et préférence latérale lorsqu'applicable. Tous les textes proviennent des fichiers de langue selon TAC02 ; aucune duplication des coordonnées ou paramètres dans l'interface.
Action explicite « Appliquer cette tactique » : réaffecter uniquement les titulaires du brouillon actif selon l'algorithme déterministe TAC02 §4, conserver leur identité et le banc dans son ordre. Prévisualiser le modèle applicable au nombre de titulaires, y compris effectif réduit ; distinguer si nécessaire le modèle complet de son adaptation. Si l'application ne peut être conforme, conserver intégralement le brouillon et expliquer le refus. Ne jamais titulariser automatiquement un remplaçant, recruter ou effectuer un tirage. Application distincte de la sauvegarde ; retour au terrain et indication de modification. Fermer la fiche sans appliquer laisse le brouillon intact.

## 3. Paramètres comportementaux (D)
Afficher en lecture seule les dix paramètres TAC01/TAC02 : aggression, risk, width, depth, protection, passing, pressure, marking, tempo, cohesion. Jauges 0–100 avec valeur textuelle et libellé traduit, description accessible du sens de chaque intention. En défense, passing=null est affiché « Non applicable », sans jauge assimilable à zéro. Indiquer la préférence latérale séparément. Mention visible : orientations tactiques, valeurs initiales non équilibrées par simulation ; ni probabilités de réussite, ni bonus, ni comportement moteur déjà opérationnel. Aucun curseur éditable ni paramètre personnalisé.

## 4. Personnalisation et restauration (E)
Conserver tactic_id et intentions lors des déplacements manuels. Indication « Placement personnalisé » dérivée de la comparaison des ensembles de cases occupées avec le modèle applicable au nombre de titulaires (TAC02 §4) ; aucun champ persistant supplémentaire. Une permutation seule ne modifie pas cet état. Les compositions historiques et les compositions dont le modèle a évolué ne sont jamais repositionnées automatiquement. Action explicite « Restaurer le placement initial » pour réappliquer le modèle courant aux titulaires présents selon TAC02 ; conserver le banc, refuser sans mutation si impossible, ne pas sauvegarder automatiquement. Permettre cette action même si l'ID sélectionné est déjà celui du brouillon personnalisé.

## 5. Contraintes, brouillons et erreurs
Conserver les déplacements COMP02–04 : titulaire vers case libre, permutation, banc vers terrain et échange avec titulaire, retour au banc, réorganisation par poste. Aucune duplication. Visualiser destinations et contraintes pendant l'édition ; distinguer interdiction absolue et état transitoire incomplet autorisé. Sous le terrain, afficher nombre de titulaires attendu min(11,effectif), médiane centrale min(3,n), maximum deux par aile, et toute erreur pertinente de placement. Texte et symbole en plus de la couleur. Les indisponibilités temporaires restent visibles sans effacer les préférences. Sauvegarde bloquée si invalide, validation serveur autoritaire. Sauvegarde explicite de l'onglet actif, confirmation seulement après succès serveur, état modifié/non enregistré, brouillons indépendants préservés au changement d'onglet, avertissement avant sortie. En cas de conflit ou erreur réseau conserver le brouillon et proposer une reprise sans écrasement silencieux. Aucune modification des règles de remplacement ou de préparation de match.

## 6. Maquettes validées — spécification de référence
Les prototypes interactifs présentés dans la conversation TAC03 et les arbitrages A–G ont validé les dispositions suivantes :
- Écran principal : onglets Offensive/Défensive ; sélecteur + Détails ; nom de la tactique appliquée ; terrain à gauche/centre et banc à droite ; contraintes et Sauvegarder sous le terrain.
- Fiche : titre, mode, objectif, points forts/faibles, profils, aperçu du demi-terrain, jauges en lecture seule, bouton Appliquer ; fermeture sans mutation.
- Personnalisation : nom de tactique, indication Placement personnalisé, état des contraintes, action Restaurer le placement initial.
- Mobile : fiche en superposition fermable, interactions tactiles accessibles.
Les symboles de joueurs des prototypes sont provisoires ; réutiliser les véritables portraits du jeu. Les prototypes ne sont pas des captures du jeu ni des tests d'exécution. Les valeurs et coordonnées normatives sont exclusivement TAC01/TAC02 ; les précisions de ce contrat prévalent sur les simplifications de démonstration. Pas de nouvelle ressource graphique requise. La finition visuelle réelle sera contrôlée après intégration.

## 7. Critères d'acceptation TAC04/TAC05
UX-TAC01 : cinq choix par mode, dix au total, localisation complète, distinction consultation/brouillon.
UX-TAC02 : aperçu et fermeture sans mutation, application explicite déterministe, conservation des titulaires et priorités du banc, effectifs réduits et refus sans mutation.
UX-TAC03 : fiche complète, dix paramètres en lecture seule, passe défensive non applicable, préférence latérale, avertissement sur la portée des valeurs.
UX-TAC04 : personnalisation dérivée des cases, permutation seule sans effet, restauration explicite, aucun déplacement automatique après évolution du catalogue.
UX-TAC05 : contraintes COMP visibles, édition transitoire possible, sauvegarde invalide refusée côté client et serveur, indisponibilités conservées.
UX-TAC06 : sauvegarde indépendante, concurrence, erreurs, conservation des brouillons et persistance après reconnexion.
UX-TAC07 : non-régression du banc, portraits, navigation, clavier/tactile et glisser-déposer ; panneau mobile fermable et lisible.
UX-TAC08 : aucune édition des paramètres, aucune règle de décision ou remplacement moteur, aucun Data Studio dans ce lot.

## 8. Transmission
TAC04 — Amelia : développer et tester selon TAC01–03 après autorisation de BB. TAC05 — TEA : qualification et non-régression ; COMP05 distinct. Aucun changement de code, Jira ou moteur par TAC03.
