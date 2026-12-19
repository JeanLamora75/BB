# ENT01 — Contrat fonctionnel des entraînements
19 décembre 2026 — Roughby (BB) — Winston, BMAD v6.12.4.
Statut : publication documentaire autorisée par le porteur. ENT-D01 à D05 validées ; paramètres ouverts ci-dessous non arbitrés. Aucun développement autorisé par ce document.

## Objet
Le manager sélectionne un joueur de son club et un entraînement de Force (ST), Agilité (AG) ou Mouvement (MA). Il s'agit de caractéristiques, non de compétences Blood Bowl. Le Data Studio configure les règles ; le serveur exécute et contrôle les opérations.

## Règles validées
- ENT-D01 : une seule tentative par joueur entre deux matchs du club, tous entraînements confondus, quel que soit le résultat.
- ENT-D02 : D6 uniforme : 1 déclenche un tirage sur une table de blessures ; 2–3 aucun bonus ni blessure issue du tirage ; 4–6 +1 à la caractéristique choisie pour le prochain match. Probabilités initiales : 1/6, 2/6, 3/6.
- ENT-D03 : expiration au prochain match joué par le club, même si le joueur ne participe pas. La validation définitive du match est le point de règlement proposé ; un match annulé ne compte pas.
- ENT-D04 : chaque tentative entraîne un coût en PO et une augmentation de fatigue, indépendamment du résultat.
- ENT-D05 : le bonus est cumulable avec les objets et autres effets compatibles. Aucun second bonus d'entraînement dans le même intervalle.

## Parcours
Afficher les joueurs, leurs caractéristiques de base et effectives, fatigue, disponibilité, coût, chances et état du droit à l'entraînement. Sélectionner un joueur et une activité, présenter les conséquences possibles, confirmer. Le serveur vérifie l'appartenance, l'éligibilité et les ressources, puis règle la tentative une seule fois. Afficher résultat, variation, blessure éventuelle, coûts et verrouillage. Un échec métier ou technique avant validation ne consomme ni ressources ni droit. Une réponse perdue après validation doit permettre de retrouver le résultat sans nouveau tirage. Après le prochain match admissible, le bonus expire et le droit est renouvelé.

## Paramétrage
Trois événements manuels, trois résolutions D6, une table de blessures réutilisable, effets de coût/fatigue et bonus temporaires. Probabilité de déclenchement initiale 100 % ; aléatoire dans la résolution. Les paramètres sont administrés dans le Data Studio et validés avant utilisation. Les modifications ne changent pas rétroactivement les tentatives réglées ni leurs bonus actifs.

## Points ouverts (bloquants pour activation en production)
- Montants PO et fatigue par entraînement ; seuil de fatigue et traitement des dépassements.
- Table de blessures : issues, poids/faces, conséquences et compatibilité avec les règles de blessures existantes. Aucun contenu de table inventé.
- Éligibilité médicale précise ; proposition : exclure les joueurs indisponibles ou blessés selon les règles de disponibilité validées.
- Matchs admissibles, notamment amicaux ; proposition : match officiel définitivement validé, aucun match annulé. Politique de transfert/changement de club et entraînement avant premier match (proposé autorisé).
- Libellés, illustrations et maquettes UX à concevoir. Aucune valeur d'équilibrage illustrative n'est contractuelle.
Trésorerie suffisante et appartenance au club sont des garanties d'intégrité ; aucune dépense négative ou gratuite par défaut en cas de configuration manquante.

## Acceptation
1. ST/AG/MA disponibles selon configuration valide.
2. Chaque face D6 produit l'issue prévue ; blessure résolue via table secondaire.
3. Coûts et fatigue appliqués une seule fois à chaque tentative réussie techniquement, même sans bonus.
4. Deux tentatives concurrentes pour un même joueur/intervalle ne peuvent aboutir toutes deux.
5. Échec, blessure et réussite verrouillent les trois activités.
6. Bonus séparé de la caractéristique de base ; cumul compatible avec autres effets.
7. Bonus utilisable au prochain match admissible puis expiré, même sans participation ; autres effets préservés.
8. Validation répétée du match sans double expiration ; annulation sans renouvellement.
9. Paramètres modifiables sans redéploiement dans le périmètre des types pris en charge ; configuration invalide refusée.
10. Reprise après erreur ou redémarrage sans double débit ni nouveau tirage.
11. Contrôles serveur indépendants de l'interface ; traductions et affichage cohérents.

## Références
- [DS-FIX01](../data-studio/DS-FIX01-modele-metier.md)
- [Configuration Data Studio](../../admin/data-studio/config/references.json)
- [Contrat architectural ENT02](../architecture/training/ent02-training-architecture-contract.md)
