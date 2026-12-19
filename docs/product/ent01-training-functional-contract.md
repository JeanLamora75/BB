# ENT01 — Contrat fonctionnel des entraînements
19 décembre 2026 — Roughby (BB) — Winston, BMAD v6.12.4.
Statut : publication documentaire autorisée par le porteur. ENT-D01 à D08 validées ; paramètres ouverts ci-dessous non arbitrés. Aucun développement autorisé par ce document.

## Objet
Le manager sélectionne un joueur de son club et un entraînement de Force (ST), Agilité (AG) ou Mouvement (MA). Il s'agit de caractéristiques, non de compétences Blood Bowl. Le Data Studio configure les règles ; le serveur exécute et contrôle les opérations.

## Règles validées
- ENT-D01 (révisée, remplace la limitation à une tentative par match) : un joueur peut répéter les entraînements tant qu'il ne possède aucun bonus d'entraînement actif et satisfait les autres conditions d'éligibilité. Sur 1, nouvelle tentative possible après expiration de l'indisponibilité médicale et rétablissement selon les règles applicables ; sur 2–3, nouvelle tentative immédiatement possible sous réserve des ressources et de la fatigue ; sur 4–6, les trois entraînements sont verrouillés jusqu'au prochain match admissible du club. Aucun cumul de bonus d'entraînement, toutes caractéristiques confondues.
- ENT-D02 : D6 uniforme : 1 déclenche un tirage sur une table de blessures ; 2–3 aucun bonus ni blessure issue du tirage ; 4–6 +1 à la caractéristique choisie pour le prochain match. Probabilités initiales : 1/6, 2/6, 3/6.
- ENT-D03 : expiration au prochain match joué par le club, même si le joueur ne participe pas. La validation définitive du match est le point de règlement proposé ; un match annulé ne compte pas.
- ENT-D04 : chaque tentative entraîne un coût en PO et une augmentation de fatigue, indépendamment du résultat. La fatigue est appliquée à la fin de l'entraînement, jamais au démarrage.
- ENT-D05 : le bonus est cumulable avec les objets et autres effets compatibles. Aucun second bonus d'entraînement tant qu'un bonus d'entraînement est actif.

## Arbitrages complémentaires — 19 décembre 2026
- ENT-D06 : coût initial 1 000 PO, fatigue initiale +15 points sur une jauge 0–100, indisponibilité médicale initiale 2 heures uniquement sur un résultat de 1 ; paramètres modifiables dans le Data Studio.
- ENT-D07 : sur 1, sélection uniforme parmi les blessures légères du catalogue existant, sans duplication. Vérifier la classification et les conséquences existantes avant activation ; ne pas inventer de blessure.
- ENT-D08 : entraînement résolu immédiatement. Sur 1, blessure légère et indisponibilité médicale de 2 heures par défaut ; sur 2 à 6, aucune indisponibilité liée à l'entraînement. La fatigue est ajoutée à la fin de la résolution dans tous les cas. Les indisponibilités indépendantes restent inchangées.

## Parcours
Afficher les joueurs, leurs caractéristiques de base et effectives, fatigue, disponibilité, coût, chances et état du droit à l'entraînement. Sélectionner un joueur et une activité, présenter les conséquences possibles, confirmer. Le serveur vérifie l'appartenance, l'éligibilité et les ressources, puis enregistre et débite la tentative, résout immédiatement le D6, applique les conséquences et ajoute la fatigue à la fin de la résolution, une seule fois dans une transaction. Sur 1 uniquement, persister une indisponibilité médicale jusqu'à l'échéance configurée ; sur 2 à 6, le joueur reste disponible sous réserve des autres règles existantes. Afficher résultat, variation, blessure éventuelle, coûts et état d'éligibilité ; verrouillage des trois entraînements uniquement en présence d'un bonus d'entraînement actif. Chaque nouvelle tentative autorisée consomme à nouveau le coût et la fatigue configurés. Un échec métier ou technique avant validation ne consomme ni ressources ni droit. Une réponse perdue après validation doit permettre de retrouver le résultat sans nouveau tirage. Après le prochain match admissible, le bonus expire et le verrou associé est levé.

## Paramétrage
Trois événements manuels, trois résolutions D6, une table de blessures réutilisable, effets de coût/fatigue et bonus temporaires. Probabilité de déclenchement initiale 100 % ; aléatoire dans la résolution. Les paramètres sont administrés dans le Data Studio et validés avant utilisation. Les modifications ne changent pas rétroactivement les tentatives réglées ni leurs bonus actifs.

## Points ouverts (bloquants pour activation en production)
- Seuil de fatigue et traitement des dépassements ; les valeurs initiales de coût et fatigue sont désormais fixées par ENT-D06.
- Vérification technique de la classification des blessures légères et de leurs conséquences existantes ; tirage uniforme validé par ENT-D07.
- Éligibilité médicale précise ; proposition : exclure les joueurs indisponibles ou blessés selon les règles de disponibilité validées.
- Matchs admissibles, notamment amicaux ; proposition : match officiel définitivement validé, aucun match annulé. Politique de transfert/changement de club et entraînement avant premier match (proposé autorisé).
- Libellés, illustrations et maquettes UX à concevoir. Les valeurs initiales ENT-D06 sont contractuelles et paramétrables.
Trésorerie suffisante et appartenance au club sont des garanties d'intégrité ; aucune dépense négative ou gratuite par défaut en cas de configuration manquante.

## Acceptation
1. ST/AG/MA disponibles selon configuration valide.
2. Chaque face D6 produit l'issue prévue ; blessure résolue via table secondaire.
3. Coût débité une seule fois ; fatigue ajoutée une seule fois à la fin de la résolution, même sans bonus ; indisponibilité persistée uniquement sur 1 pendant la durée configurée. Sur 2 à 6, aucune indisponibilité d'entraînement.
4. Les tentatives concurrentes sont sérialisées par joueur ; chaque commande distincte relit l'éligibilité après la précédente. Aucun double bonus ni double règlement d'une même commande.
5. Sur 2–3, nouvelle tentative possible immédiatement ; sur 1, après rétablissement ; sur 4–6, les trois activités sont verrouillées jusqu'au prochain match admissible. Les autres conditions d'éligibilité restent applicables.
6. Bonus séparé de la caractéristique de base ; cumul compatible avec autres effets.
7. Bonus utilisable au prochain match admissible puis expiré, même sans participation ; autres effets préservés.
8. Validation répétée du match sans double expiration ; annulation sans levée du verrou.
9. Paramètres modifiables sans redéploiement dans le périmètre des types pris en charge ; configuration invalide refusée.
10. Reprise après erreur ou redémarrage sans double débit ni nouveau tirage ; échéance médicale persistante et résultat enregistré.
11. Contrôles serveur indépendants de l'interface ; traductions et affichage cohérents.

## Références
- [DS-FIX01](../data-studio/DS-FIX01-modele-metier.md)
- [Configuration Data Studio](../../admin/data-studio/config/references.json)
- [Contrat architectural ENT02](../architecture/training/ent02-training-architecture-contract.md)
