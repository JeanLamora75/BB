# BMAD — BB
Configuration reconstruite pour BMAD Method 6.12.4 à partir des fichiers CardForge consultés, sans exécution de l'installateur ni de uv. La version complète de la bibliothèque n'est pas certifiée par un manifeste d'installation.

## Activation dans ChatGPT
Lire .agents/skills/<skill>/SKILL.md, customize.toml si présent, puis les surcharges d'équipe et la configuration _bmad/config.toml et _bmad/custom/config.toml. Fusionner manuellement selon les règles du skill. Charger les références nécessaires à la mission. Ne jamais exécuter uv. Les agents sont des rôles instruits, pas des processus autonomes.
## Organisation
- Mary : analyse et règles ; John : PRD et backlog ; Sally : UX ; Winston : architecture ; Amelia : implémentation ; Murat : qualité ; Camille : documentation.
- _bmad-output/planning-artifacts : cadrage, PRD, architecture, epics.
- _bmad-output/implementation-artifacts : stories et preuves de développement.
- _bmad-output/test-artifacts : preuves et rapports QA.
- docs : connaissance projet.
## Gouvernance
GitHub JeanLamora75/BB est la source de vérité des fichiers ; Jira BB est la source de vérité du backlog. Accord utilisateur avant toute mutation Jira sauf mandat explicite. Branches dédiées et PR par défaut ; main directe uniquement sur autorisation. Aucun secret. Toute validation non exécutée doit être signalée.

## Passation active
Pour le spike BB-SPIKE-001, lire [passation avant L06](../_bmad-output/discovery-artifacts/BB-SPIKE-001/passation-L06.md) sur study/bb-spike-001, puis les documents liés. Ce point d'entrée complète les instructions de rôle ; aucune exécution autonome ou uv.
