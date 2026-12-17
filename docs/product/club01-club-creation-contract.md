# CLUB01 — Contrat fonctionnel de création du club

**Produit :** Roughby (RB). **Responsable fonctionnel :** John (PM BMAD). **Date :** 2026-12-17.
Le dépôt BB et les identifiants techniques existants ne sont pas renommés. Ce contrat formalise les décisions produit et distingue les arbitrages ouverts. Il ne prescrit pas de migration SQL ni de solution technique.

## 1. Parcours et identité

Un compte correspond à un manager, un club et une équipe. Après inscription et connexion, un compte sans club initialisé accède au parcours de création ; un club initialisé accède au bureau permanent du manager. Le manager saisit son nom, choisit une race (human, elf, dwarf, orc) et un village de la World Map. Tout village est admissible, sans restriction raciale ; villes et métropoles sont exclues. La localisation courante initiale correspond au village choisi. Le nom du club, son abréviation, sa bannière et ses couleurs sont générés automatiquement. Le manager peut modifier ultérieurement ces éléments et son propre nom ; la race reste immuable. Le déménagement, l'unicité des noms et les modalités de personnalisation restent à arbitrer. La date d'initialisation est conservée et n'est renseignée qu'une fois le club prêt.

## 2. Effectif initial

16 joueurs gratuits, monoraciaux, 100 % masculins tant que les profils féminins ne sont pas opérationnels. Aucun gacha ni recrutement payant lors de la création. Répartition aléatoire des postes autorisés, au moins un joueur par poste, respect des plafonds LRB6 et total exact de 16. Les plafonds du poste ordinaire sont 16 au référentiel, mais le total et les minima des autres postes réduisent son maximum effectif.

| Race | Poste ordinaire (min 1, plafond 16) | Autres postes autorisés (min 1) | Exclus |
|---|---|---|---|
| human | lineman | thrower max 2, catcher max 4, blitzer max 4 | autres profils absents |
| elf | lineman | thrower max 2, catcher max 4 | wardancer |
| dwarf | blocker | runner max 2, blitzer max 2 | troll-slayer |
| orc | lineman | thrower max 2, blitzer max 4 | black-orc |

Les exclusions concernent uniquement l'effectif initial. Les profils existants restent disponibles dans le référentiel. La loi de probabilité de composition (uniforme ou pondérée) et l'équilibrage restent à arbitrer ; aucune distribution particulière n'est imposée par ce contrat.

Réutiliser le générateur individuel existant : identité, âge 20–25 ans, morphologie et lieu de naissance aléatoire parmi toutes les destinations ; caractéristiques MA/ST/AG/AV, compétences et valeur du profil existant ; moral 100, fatigue, XP, réputation et statistiques à zéro, aucune blessure, salaire non renseigné, capitaine non désigné. Ne pas introduire de variation sportive individuelle ni modifier les garanties de conformité des portraits. Les lots existants sont mono-poste ; la création d'équipe doit les orchestrer. Les joueurs doivent être rattachés au club ; aucun club ne doit être déclaré initialisé avec un effectif incomplet. Les échecs de portraits ou de persistance doivent être traités sans permettre au manager de relancer des tirages pour optimiser son équipe (exigence proposée de robustesse à confirmer techniquement).

## 3. Ressources et administration

Le Data Studio devient le back-office central de Roughby. Toutes les ressources initiales doivent être paramétrables, sans modification de code pour changer leurs valeurs. Valeur validée : trésorerie initiale 100 000 PO, sans déduction de la valeur des joueurs. Fan Factor, réputation du club, personnel, infrastructures, inventaire et équipements initiaux restent à définir ; ne pas présenter des valeurs arbitraires comme validées. Historique et palmarès vierges proposés.

La configuration d'initialisation doit permettre de gérer les races et postes admissibles, minima et maxima, effectif, ratio de sexe, règles de gratuité et types de destinations, en plus des ressources. Les valeurs validées ci-dessus constituent la configuration initiale ; les invariants métier (notamment monoracialité, intégrité des références et plafonds applicables) ne doivent pas être contournés par le paramétrage.

Propositions à confirmer avec Winston et le PM : accès réservé aux administrateurs autorisés, validation des configurations avant activation, versionnement et traçabilité de la configuration appliquée, changements non rétroactifs sur les clubs existants. Ne pas imposer de valeurs non validées aux ressources ouvertes ; décider explicitement de leur traitement avant mise en production.

## 4. Comptes et activité

Conserver la distinction entre dernière connexion réussie (last_login_at) et dernière activité authentifiée (last_activity_at), avec actualisation de l'activité au plus toutes les cinq minutes pendant l'activité authentifiée. La réalisation et la migration relèvent de l'architecture.

## 5. Critères d'acceptation

- Un nouveau manager peut choisir une des quatre races et un village, et ne peut pas sélectionner une ville ou métropole.
- L'identité du club est générée automatiquement ; les champs d'identité modifiables ne rendent pas la race modifiable.
- L'effectif initial contient exactement 16 joueurs masculins de la race choisie, respecte tous les minima et plafonds, exclut les trois postes interdits et utilise les profils existants.
- La trésorerie initiale est issue de la configuration active (100 000 PO initialement), sans débit de génération.
- Les ressources initiales sont administrables dans le Data Studio ; les configurations incompatibles avec les invariants sont refusées (modalités à définir).
- Le club n'est initialisé qu'après création et rattachement de l'effectif complet ; les erreurs et reprises ne créent pas de doublons (modalités techniques à qualifier).
- Le manager retrouve son club et son bureau après reconnexion ; aucun club supplémentaire n'est créé.
- Les garanties existantes d'authentification, de propriété et de conformité des portraits sont préservées.

## 6. Suite proposée (aucun ticket créé par CLUB01)

CLUB02 Winston : architecture et persistance, compatibilité APP01/APP03, Data Studio et générateur. CLUB03 Sally : parcours UX PC/mobile paysage et continuité du Game Shell. CLUB04 Amelia : administration. CLUB05 Amelia : création et génération. CLUB06 Amelia : intégration du parcours. CLUB07 TEA : qualification. Les arbitrages ouverts doivent être soumis au PM avant leur implémentation définitive.

## Références

- LRB6 fourni par le porteur du projet, règles de création et tableaux Team Rosters (p. 54 et suivantes).
- [Contrat applicatif](../architecture/application/application-shell-contract.md)
- [Contrat d'authentification](../architecture/application/authentication-contract.md)
- [Profils](../../data/references/player_profiles.json)
- [Générateur](../../src/data-studio/services/player-generation.mjs)
- [Générateur R2](../../src/data-studio/services/player-generation-r2.mjs)
- [Migration d'authentification](../../server/persistence/migrations/001-auth.sql)
