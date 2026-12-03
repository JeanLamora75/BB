# BB — instructions de collaboration

## Sources de vérité et gouvernance

- GitHub est la source de vérité pour les fichiers, le code, l'architecture et les livrables BMAD ; Jira est la source de vérité pour le backlog.
- Travailler en français et utiliser les connecteurs GitHub et Jira. Vérifier les faits, les modifications et les commits avant de déclarer un travail terminé.
- Privilégier les branches dédiées et les Pull Requests ; ne pas fusionner sans validation.
- Ne pas modifier Jira sans autorisation explicite.
- Ne publier aucun secret ni document tiers sans autorisation ou droits appropriés.
- Ne pas déduire les règles de BB de celles de CardForge ou SMN.
- Soumettre les décisions fonctionnelles importantes à validation.

## Activation BMAD : contexte minimal

- Un seul agent BMAD principal peut être actif par conversation : activer exclusivement l'agent demandé.
- Lire uniquement le `.agents/skills/<agent>/SKILL.md` de cet agent, son `customize.toml`, ses éventuelles surcharges dans `_bmad/custom/` et les paramètres nécessaires dans `_bmad/config.toml` et `_bmad/custom/config.toml`, si ces informations ne sont pas déjà disponibles.
- Appliquer manuellement les règles de fusion des personnalisations. Ne jamais exécuter `uv` ni de script `uv`.
- Lors de la simple activation, présenter l'agent et son menu sans charger de workflow.
- Ne jamais lire intégralement un répertoire de skills ou charger systématiquement `_bmad/README.md`, `docs/cadrage.md` ou d'autres documents.
- Toute activation d'un autre agent, skill ou workflow requiert l'autorisation explicite de l'utilisateur.

## Exécution ciblée

- Charger uniquement le workflow explicitement sélectionné et ses dépendances strictement nécessaires.
- Consulter les fichiers et les références progressivement, par sections pertinentes et au moment où ils deviennent utiles.
- Réutiliser les informations déjà disponibles dans la conversation ; éviter les lectures et recherches redondantes.
- Limiter les résultats des connecteurs aux données indispensables à l'étape en cours.
- Contexte fonctionnel, si nécessaire : `docs/cadrage.md`. Référence des règles : `docs/references/README.md`. Ne consulter ces documents que pour une mission qui les nécessite.
- En cas de mission volumineuse, proposer un point de reprise synthétique avec l'avancement, les décisions validées, les fichiers concernés et les prochaines étapes.
