# TER01-A-R2 — transfert et revue V2

Déposer les deux PNG exacts, dans un même commit sur spike/world-map-ux : assets/world/textures/TER01-A-R2.png (original 1254×1254 validé) et assets/world/textures/TER01-A-R2-1024.png (normalisation). Ne pas écraser TER01-A.png (R1). SHA-256 fixés dans le workflow de revue et le catalogue R2, à partir des fichiers réellement vérifiés en conversation. Le catalogue est préparé mais les PNG ne sont pas encore publiés au moment de ce commit. Le workflow déclenché par le dépôt vérifie les empreintes des deux fichiers, compose via V2 depuis le commit exact, contrôle la conservation de R1 et publie le ZIP ter01-a-r2-review. Aucune écriture sur main ou Jira. La validation artistique acquise concerne l'original R2 ; vérifier la normalisation et les raccords en situation séparément. Pas de certification avant succès du run.

Commande locale après dépôt : python -m scripts.world.v2.ter01 produce --revision R2 --commit SHA_COMPLET --output ter01-r2-review
