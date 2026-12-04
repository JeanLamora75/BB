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

## Production graphique : aiguillage obligatoire V2

- Pour toute nouvelle production graphique, lire en premier `docs/BB-GFX-V2-REFERENCE.md`, puis uniquement les sections applicables de `GRAPHICS-PRODUCTION-PROTOCOL.md`. Les 46 règles restent normatives ; V1 est réservée à la régression et à la reproduction historique, jamais à une nouvelle production.
- Avant composition, déclarer moteur V2, commit source complet, manifeste et catalogue V2 ; résoudre les ressources depuis ce commit. Ne jamais substituer V1 ou une génération IA en cas de blocage.
- Utiliser Python/Pillow V2 dans un checkout ou GitHub Actions ; zéro PNG/Base64 dans le contexte textuel. Récupérer les preuves par transfert binaire d'artefact, présenter les véritables assemblages et attendre validation humaine. Ne charger aucun catalogue intégral ni document historique sans nécessité.
- Le workflow nominal est `.github/workflows/bb-clean-06-publication.yml`, déclenchement automatique par modification autorisée de `scripts/portraits/v2/certification/bb8-clean-request.json` sur main ou déclenchement manuel, avec écriture de preuves sur main : obtenir l'autorisation de publication avant exécution. Si le déclenchement ou le transfert binaire est indisponible, signaler le blocage et ne pas basculer vers V1. Voir `docs/BB-GFX-V2-TATTOO-REPRISE.md` pour le test de reprise.

- Depuis ChatGPT, ne pas tenter une connexion réseau GitHub dans Python. Après autorisation, publier sur main les ressources et contrats nécessaires puis modifier via le connecteur `scripts/portraits/v2/certification/bb8-clean-request.json` avec exactement `manifest` et `catalogue` (chemins V2 distincts, identifiant de production inédit). Relever le SHA du commit de commande, chercher son run push nominal, vérifier la conclusion, récupérer uniquement `bb8-candidate-<run_id>` via le téléchargement binaire du connecteur et ouvrir le ZIP matérialisé avec Pillow. En cas d'échec ou de commande déjà publiée, inspecter le run et les preuves ; ne pas relancer aveuglément. Aucun Base64 dans le contexte.

- Une seule commande à la fois : vérifier la fin du run nominal précédent avant tout nouveau dépôt. GitHub Actions sérialise les productions mais peut annuler une exécution en attente si une troisième commande arrive ; inspecter les runs annulés. Les deux commits de preuve et de reprise sont publiés ensemble en une seule mise à jour distante, sans force-push. En cas d'échec, vérifier l'état distant avant toute relance.

## Exécution ciblée

- Charger uniquement le workflow explicitement sélectionné et ses dépendances strictement nécessaires.
- Consulter les fichiers et les références progressivement, par sections pertinentes et au moment où ils deviennent utiles.
- Réutiliser les informations déjà disponibles dans la conversation ; éviter les lectures et recherches redondantes.
- Limiter les résultats des connecteurs aux données indispensables à l'étape en cours.
- Contexte fonctionnel, si nécessaire : `docs/cadrage.md`. Référence des règles : `docs/references/README.md`. Ne consulter ces documents que pour une mission qui les nécessite.
- En cas de mission volumineuse, proposer un point de reprise synthétique avec l'avancement, les décisions validées, les fichiers concernés et les prochaines étapes.
