# BB Data Studio — 03 | Modèle PostgreSQL candidat

## Principes
Douze tables candidates, sans objectif artificiel de minimisation du nombre de tables. Colonnes relationnelles pour les relations structurantes, contraintes PK/FK et unicité des codes métier ; JSONB uniquement si la variabilité réelle des paramètres le justifie. Pas de versionnement métier. Les noms et champs ci-dessous sont indicatifs, aucun DDL ni migration n'est livré.

| Table | Responsabilité | Champs indicatifs et liens |
|---|---|---|
| events | Définition d'événement | id, code, trigger_id, condition_id facultatif, resolution_id, probability, cooldown, name_key |
| triggers | Déclencheurs | id, code, type, paramètres nécessaires |
| conditions | Éligibilité | id, code, expression simple typée |
| resolutions | Méthode de résolution | id, code, method, dice_sides si applicable |
| outcomes | Issues possibles | id, resolution_id, face ou poids, ordre |
| effects | Effets réutilisables | id, code, type, cible autorisée, valeur, durée, paramètres |
| outcome_effects | Association résultat/effet | outcome_id, effect_id, ordre si nécessaire |
| sponsors | Référentiel sponsors | id, code, name_key |
| objectives | Définition d'objectif | id, code, sponsor_id facultatif, metric, scope, politique de récompense |
| objective_rewards | Paliers et conséquences | objective_id, seuil, effect_id, ordre si nécessaire |
| active_effects | Effet persistant de test | id, effect_id, cible de test, origine, durée restante, valeur appliquée |
| active_objectives | Objectif attribué de test | id, objective_id, équipe de test, match lié, progression, état de règlement |

## Relations structurantes
- Un déclencheur et une résolution peuvent être réutilisés par plusieurs événements. Une condition peut être partagée ; pour le spike une expression simple suffit, sans langage arbitraire.
- Une résolution possède plusieurs résultats ; un résultat peut référencer plusieurs effets par la table d'association. Zéro effet est un résultat valide.
- Un sponsor peut proposer plusieurs objectifs ; un objectif non commercial peut ne pas avoir de sponsor. Un objectif possède plusieurs paliers et peut référencer les mêmes effets que les résolutions.
- Une définition peut donner lieu à plusieurs instances actives. Les instances de test ne doivent pas modifier les définitions.
- Les relations multiples exigent des contraintes d'unicité sur les associations pertinentes ; une référence inexistante est refusée. Les types de cibles et paramètres doivent être compatibles.

Les modalités de rattachement des objets aux déclencheurs et résolutions ne sont pas encore formalisées. Il ne faut pas inventer de relation polymorphe non contrôlée pour les résoudre. Le modèle exact des conditions, des paliers à plusieurs effets et des cibles reste à préciser lors du prototype.

## Données de test complémentaires
Le noyau ne couvre pas seul les quatre scénarios. Il faut représenter personnages (santé, force), équipes (trésorerie), objets, inventaire et exemplaires équipés, matchs et faits de performance identifiables, occurrences d'événements et notifications. Le résultat initial d'un talisman doit être lié à son exemplaire de test. L'occurrence de bagarre doit être identifiable et distinguée de sa notification. Le règlement du sponsor doit être lié au contrat attribué et au match concerné. Ces données peuvent être des fixtures ou un état de simulation minimal ; si une persistance PostgreSQL est nécessaire pour vérifier les garanties, ajouter seulement les structures indispensables après examen. Une simulation en mémoire ne démontre pas la résistance aux redémarrages ou aux accès concurrents.

## Invariants minimaux
- Probabilité dans [0,1] en stockage (affichage 0–100 % proposé) ; résultats de dés sans trous ni ambiguïté ; poids valides avec somme positive.
- Pas de référence orpheline ; suppression d'une donnée utilisée refusée. Désactivation uniquement si permise par le domaine.
- Consommation d'objet et application des effets cohérentes ; occurrence traitée une fois ; notification sans réapplication ; règlement du contrat une seule fois ; contribution d'un même fait une seule fois.
- Les tests de durées, de cumul et de bornes utilisent les hypothèses de 05, non des règles finales.
- Une modification de définition partagée peut affecter les futurs tests ; avertir l'administrateur. Pour les instances en cours, conserver les valeurs nécessaires au test ou réinitialiser explicitement le scénario : aucun système de versions n'est requis.

## Échanges
CSV UTF-8, point-virgule, en-tête, codes métier stables : conventions proposées. Import par référentiel, parents avant dépendants, validation et aperçu, puis transaction ; revalidation côté serveur à la confirmation. Aucune suppression implicite. Les fichiers d'initialisation et le schéma pourront être conservés dans GitHub après autorisation. PostgreSQL est la référence opérationnelle des données utilisées par les Labs ; Excel et CSV ne sont pas des sources concurrentes.

Référence : https://www.postgresql.org/docs/current/ddl-constraints.html
