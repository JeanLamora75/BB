# CLEAN-08-E — preuve de bascule

Date : 3 décembre 2026. Autorisation explicite du porteur. Fast-forward de main sans force-push, sans suppression de branche, sans mutation Jira ni activation supplémentaire BMAD.

## Contrôles préalables
main avant : ee84ed704eda976e9b081dc542ad6b347b0747c2.
Cible : c4dd2ed408f1cea6fae95d6b5082d37d2dc1e81e.
Comparaison GitHub avant bascule : ahead 15, behind 0, merge base = ancien main.
CI 47198322320 completed/success sur la cible ; audit et fresh-clone réussis.
Sauvegarde backup/bb-clean-2026-12-03 : 52d8d495027285c50dd9329b6196305781c5461f ; parent ca665744002c77171a60a9339da0b3f4846883d9 épingle les huit pointes historiques, toutes conformes avant bascule.
Rapport CLEAN-08-D1 conservé sur chore/bb-clean, commit 1458d277b726951d2fe2b6180ad83756a7555913, un seul fichier documentaire ajouté à la cible qualifiée.

## Exécution et vérification
Mise à jour de la référence main avec force=false et expected_sha=ancien main ; succès retourné par GitHub.
Relecture après opération : main = c4dd2ed408f1cea6fae95d6b5082d37d2dc1e81e, arbre aac82e7fd34d9d26efa2ec8acfe8e0b738b9c110 (identique à la cible qualifiée). Les dix branches recensées avant bascule sont toujours présentes ; les neuf références autres que main sont inchangées lors de cette vérification. La sauvegarde conserve l'ancien main.
Aucune exécution Actions sur main retournée par la consultation après bascule. Cela ne vaut pas une qualification CI post-bascule.

## CLEAN-08-F proposé
Vérifier le clone neuf depuis main, les deux moteurs, dépendances, intégrité des assets et des preuves, liens documentaires, reprise depuis une nouvelle conversation et procédure de retour arrière. Préparer une qualification CI explicitement adaptée à main ; autorisation distincte pour toute modification ou exécution nécessaire. Éviter les workflows historiques de publication et toute mutation Jira. Ne pas modifier main sans autorisation. La sauvegarde est logique et non indépendante de GitHub ; homologation artistique et compatibilité SC01-B01 restent en attente. En cas de retour arrière, privilégier un commit de restauration plutôt qu'une réécriture forcée.

Preuves : https://github.com/JeanLamora75/BB/actions/runs/47198322320
https://github.com/JeanLamora75/BB/compare/ee84ed704eda976e9b081dc542ad6b347b0747c2...c4dd2ed408f1cea6fae95d6b5082d37d2dc1e81e
https://github.com/JeanLamora75/BB/commit/c4dd2ed408f1cea6fae95d6b5082d37d2dc1e81e
