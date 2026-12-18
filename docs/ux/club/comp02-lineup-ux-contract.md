# COMP02 — Contrat UX Composition
18 décembre 2026 — Sally, BMAD 6.12.4.
Statut : contrat fonctionnel autorisé pour publication ; maquettes haute fidélité et validation artistique reportées.
Référence : [COMP01](../../architecture/club/comp01-lineup-architecture-contract.md), commit 53a4db865210eb984d42088bd6988c759b6034fa.

## Écran
Navigation Composition cohérente avec Effectif, réutilisation des composants, couleurs, typographies et véritables portraits existants, sans nouvelle génération de portraits. Disposition proposée : liste des joueurs disponibles, terrain central dominant, panneau de priorités de remplacement à droite. Pas de panneau dédié aux contraintes de placement. Les détails graphiques restent à valider avec le porteur.
Deux onglets indépendants : Offensive (réception du ballon à l'engagement), Défensive (engagement vers l'adversaire). Indiquer clairement l'onglet actif.
Demi-terrain uniquement : 15 colonnes × 13 lignes, en-but en bas, ligne médiane en haut. Grille discrète au repos, renforcée pendant le déplacement. Respecter la conversion cell de COMP01.

## Édition
Glisser-déposer obligatoire : banc vers case libre, titulaire vers case libre, permutation sur case occupée, retour au banc. Si un remplaçant est déposé sur un titulaire, proposer leur échange terrain/banc. Afficher portrait, nom et poste, avec indication du joueur sélectionné. Prévisualiser la destination et les contraintes ; ne jamais dupliquer un joueur. Autoriser les états transitoires invalides, sans les sauvegarder. Prévoir une alternative clavier et sélection puis destination, compatible tactile.
Les contraintes sont visibles sous le terrain : nombre de titulaires attendu selon COMP01, minimum sur ligne centrale, maximum deux par aile, cases distinctes et légales. Indiquer les erreurs en texte, pas seulement en couleur.

## Priorités de remplacement
Le panneau droit remplace le panneau Placement. Afficher tous les remplaçants regroupés par poste réel, avec portrait, nom, rang au sein du poste et disponibilité. Réordonner par glisser-déposer dans un même groupe, avec commandes accessibles monter/descendre. Aucun changement de poste par déplacement entre groupes. Priorités indépendantes en offensive et défensive.
Le tableau JSON substitutes de COMP01 est ordonné : la priorité relative des UUID appartenant au même poste est significative ; l'ordre entre postes ne définit aucune priorité métier. Préserver cet ordre à la lecture et à l'écriture. Aucun champ ou table supplémentaire. Le poste provient des données joueur. Lors d'un retour au banc ou recrutement, ajouter en fin de priorité de son poste par défaut ; préserver l'ordre relatif des autres joueurs. Lors d'un changement de poste, conserver les autres priorités et placer le joueur en fin de son nouveau groupe (proposition d'implémentation à confirmer si nécessaire).
Les règles de déclenchement, choix effectif, remplacement inter-postes et cas sans remplaçant disponible relèvent d'un futur contrat moteur. COMP02 ne définit pas ces règles et ne prétend pas les implémenter. Respecter la conservation des préférences en cas d'indisponibilité temporaire selon COMP01.

## Sauvegarde
Bouton explicite Sauvegarder, état modifié/non enregistré, confirmation après succès serveur. Désactiver la sauvegarde de la configuration invalide et expliquer pourquoi. Conserver les brouillons indépendants lors du changement d'onglet ; sauvegarder l'onglet actif sans écraser l'autre. Avertir avant de quitter avec des modifications non enregistrées. En cas d'erreur réseau ou conflit, préserver le brouillon, informer et proposer une reprise sans écrasement silencieux. Validation serveur autoritaire.

## Critères UX
UX01 deux onglets indépendants ; UX02 demi-terrain 195 cases, orientation validée ; UX03 portraits existants et cohérence Effectif ; UX04 quatre opérations de déplacement et alternative accessible ; UX05 contraintes sous terrain et refus de sauvegarde invalide ; UX06 regroupement par poste et réorganisation des priorités ; UX07 persistance de l'ordre relatif par poste et indépendance des deux configurations ; UX08 confirmation de sauvegarde et conservation des brouillons ; UX09 indisponibilité visible sans effacer les préférences ; UX10 aucune règle de remplacement en match inventée ; UX11 aucun nouveau champ requis pour les priorités.
## Transmission
COMP03 : Amelia, migration et API selon COMP01, préserver l'ordre de substitutes et les priorités relatives par poste. COMP04 : Amelia, écran fonctionnel selon COMP01/COMP02, composants existants, tests des interactions et états. COMP05 : qualification.
Les maquettes haute fidélité ne sont pas livrées ni validées ; reprendre la direction artistique avec le porteur ultérieurement. Ce contrat autorise la préparation fonctionnelle, pas une validation artistique définitive. Aucun changement code, moteur ou Jira dans COMP02.
