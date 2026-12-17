# Roughby (RB) — Contrat UX CLUB03
Version 1.0 — 17 décembre 2026 — Sally — Parcours et direction graphique validés par Jean.
Références : [CLUB01](../../product/club01-club-creation-contract.md), [CLUB02](club02-club-creation-architecture-contract.md), [APP04](../application/public-site-ux-contract.md), [APP05](../application/application-shell-ux-contract.md).

## Parcours
Première connexion : consulter l'état serveur du club et de la demande existante. Club finalisé : bureau ; demande existante : suivi/reprise ; sinon onboarding. Quatre étapes de configuration, puis génération et découverte. Enveloppe dédiée RB, sans navigation privée avant initialisation. Retour et progression cohérents, choix modifiables avant confirmation uniquement selon CLUB02.
1. Manager : nom libre, validation selon contrat technique, erreurs explicites.
2. Race : quatre cartes de poids visuel égal (Humains, Elfes, Nains, Orques), portraits originaux, descriptions et postes réellement disponibles, aucune note comparative inventée. Race définitive après confirmation.
3. Village : World Map existante, routes visibles, villages admissibles sélectionnables sans restriction raciale ; villes et métropoles visibles mais non sélectionnables. Aucun déplacement ni coût de voyage. Panneau de sélection, recherche par nom si faisable via interface existante, sans modification du moteur non autorisée.
4. Confirmation : nom du manager, race, village, effectif initial de 16 joueurs, trésorerie issue de la configuration (référence initiale 100 000 PO), coût de création nul. Expliquer la génération automatique du nom, de l'abréviation, de la bannière, des couleurs et de l'effectif ; aucun aperçu permettant de rejeter le tirage. Action explicite « Fonder mon club », protection contre soumissions multiples. Après engagement, paramètres figés selon CLUB02.
5. Génération : décor de vestiaires, messages narratifs distincts des états techniques. Afficher uniquement les étapes confirmées par le serveur ; compteur de joueurs/portraits uniquement si fiable, sinon attente indéterminée. Aucun délai fictif ni promesse de traitement en arrière-plan non garantie.
6. Découverte : identité réellement générée, bannière, couleurs, village, effectif et trésorerie réels, quelques portraits originaux, accès au bureau. Aucun nouveau tirage. Pas de personnalisation préalable de l'identité du club.
7. Premier jour : bureau permanent APP05, raccourcis contextualisés vers les fonctions réellement disponibles (effectif, finances, monde, club). Aucun tutoriel obligatoire. Connexions ultérieures : bureau normal.

## États et reprise
En attente : demande enregistrée ; en cours : suivi réel ; erreur : message compréhensible et action de reprise si autorisée ; terminé : accès au bureau seulement après finalisation serveur. Reconnexion ou interruption : retrouver la même demande, sans nouveau tirage ni création supplémentaire. Erreurs de portraits/persistance : reprise selon CLUB02, diagnostics techniques réservés à l'administration. Session expirée : authentification puis récupération de l'état. Club incomplet : accès privé bloqué. Ne pas promettre de reprise automatique si non supportée. Aucun état fictif en production.

## Identité et ergonomie
Roughby/RB exclusivement pour la marque publique. Palette APP05 : ardoise #263340, ivoire #F0E9DA, brique #913E35, laiton #B49A65, terrain #536B4B, bois #87684D. Fantasy sportive satirique, club modeste, décors immersifs, ornements discrets, typographie fonctionnelle lisible. Mobile paysage prioritaire, PC adaptatif ; mêmes parcours et hiérarchie. Cartes de race compactes, panneau cartographique escamotable sur mobile, commandes accessibles, aucun débordement horizontal involontaire, focus visible, contrastes et zones tactiles APP05. Bureau : Game Shell mutualisé, menu inférieur Bureau / Équipe / Club / Monde / Plus.

## Références graphiques
Maquettes haute fidélité validées pour race, village, confirmation, génération, découverte et premier jour ; nom du manager et reprise validés au stade wireframe. Les planches sont des références de composition, non des assets de production. Corriger lors de l'implémentation les marques tierces, villages fictifs, portraits et bannières inventés, chiffres illustratifs, indicateurs d'étape incohérents et bannière prématurée à la confirmation. Ne pas reproduire les ornements excessifs ni promettre une génération en arrière-plan. Utiliser quatre étapes de configuration numérotées puis états de génération/découverte distincts. Les maquettes ne sont pas déposées par ce commit ; emplacement proposé : docs/architecture/club/mockups/ (01-manager-identity.png, 02-race-selection.png, 03-village-selection.png, 04-club-confirmation.png, 05-club-generation.png, 06-club-reveal.png, 07-generation-recovery.png, 08-first-day-office.png).

## Acceptation
- [ ] Parcours complet conforme CLUB01/CLUB02, sans choix métier supplémentaire.
- [ ] Quatre races, village admissible, confirmation explicite, génération gratuite de 16 joueurs selon règles métier.
- [ ] Ressources initiales issues de la configuration administrative ; aucune valeur fictive.
- [ ] Identité et effectif générés une seule fois ; reprise et double soumission sans nouveau tirage.
- [ ] États serveur fiables, accès au bureau uniquement après finalisation.
- [ ] Ressources originales, marque RB, World Map existante et Game Shell APP05 préservés.
- [ ] Lisibilité PC/mobile paysage et accessibilité vérifiées sur interface réelle.
Priorité : CLUB01 et CLUB02 pour les règles métier et techniques, APP04/APP05 pour le cadre applicatif, CLUB03 pour le parcours UX, puis maquettes. Recherche cartographique et suivi détaillé à confirmer techniquement ; qualification réelle à réaliser après implémentation. Toute divergence significative requiert validation. Aucun changement de code ni Jira dans CLUB03.
