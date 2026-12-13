# CI01 — Optimisation de la qualification BB (phase 1)

## Référence mesurée
PL07.1 : commit a157dbb656c84be58776ceb9cf6e6cedd8dde958 ; cinq workflows, deux shared-references sur le même changement. CLEAN-05 Linux 12 min 50 s, Chromium 5 min 35 s ; Windows étape pnpm test répétée après compilation. 32 workflows présents sur main au démarrage. Les workflows de production BB-GFX ne sont pas modifiés.

## Politique
- PR : qualification fonctionnelle selon chemins et dépendances ; cache pnpm et pip ; annulation uniquement des PR obsolètes (pas de production ni de main).
- Main : conserver les qualifications exhaustives CLEAN-05 et CLEAN-07 existantes comme filet post-fusion.
- Manuel : shared references, joueurs, lanceurs et CLEAN-05 accessibles via workflow_dispatch ; ne pas supprimer les commandes de test existantes.
- Shared references : un workflow PR, plus de branches historiques automatiques ; fusion de la compilation historique et du contrôle distribution dans un seul job. Les autres jobs (Chromium, morphologie, portraits, portable) restent.
- CLEAN-05 PR : déclencher sur changements du moteur, du build, des profils/compétences/postes, pas sur empreinte seule ni morphologie JSON seule. Main conserve le déclenchement antérieur. Attention : les nouveaux chemins de dépendance doivent être réévalués lors des changements d'architecture.
- Launcher : le serveur HTTP seul ne déclenche plus les migrations ; joueurs couvre l'intégration HTTP/PG ; les changements des scripts de lancement, schémas, DB et dépendances restent couverts.
- Les workflows spécialisés CSV, effets et géographie conservent leurs déclenchements historiques et manuels ; optimisation conservatrice.
- Aucun test de production graphique annulé, aucun changement de permissions, aucun changement applicatif.

## Qualification
Vérifier syntaxe et contrats de déclenchement, puis exécuter les workflows modifiés pertinents. Comparer durées et minutes runner pour le même périmètre, séparer cache froid/chaud. Les objectifs 1–8 min ne sont pas encore mesurés. Protection de branche non lisible via le connecteur (403), vérifier les checks obligatoires avant fusion. Pas de modification main ni Jira.
