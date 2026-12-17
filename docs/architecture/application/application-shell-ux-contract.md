# BB — Contrat UX APP05
Version 1.0 — 17 décembre 2026 — Sally — Référence pour Amelia (APP06).
Référence : [APP01](application-shell-contract.md). Publication autorisée par Jean.

## 1. Objet et périmètre
Identité hybride, immersive, élégante, épurée et fonctionnelle de l'espace privé BB : fantasy sportive satirique, club initial de deuxième ou troisième division. Site public APP04 hors périmètre.

## 2. Game Shell
Un seul Shell réutilisable : barre supérieure permanente, contenu métier autonome, navigation inférieure permanente. Aucun décor commun imposé aux modules.
Barre supérieure : logo BB, identité et nom du club, division/saison, date, trésorerie, courrier, notifications, paramètres. Données réelles uniquement ; états explicites si indisponibles.
Navigation horizontale inférieure obligatoire sur PC et mobile paysage, exactement cinq entrées dans cet ordre : Bureau (fauteuil), Équipe (groupe), Club (bâtiment), Monde (globe), Plus (trois points). Aucun menu latéral permanent. Icônes, libellés, ordre et position cohérents ; sélection identifiable autrement que par la couleur ; retour au bureau en une interaction. Routes conformes à APP01 ; sous-menus propres aux modules.

## 3. Identité graphique
Variables partagées : ardoise #263340 (structure), ivoire #F0E9DA (lecture), rouge brique #913E35 (actions principales et sélection), laiton #B49A65 (accents), vert terrain #536B4B (sport), bois #87684D (décors). Typographie fonctionnelle sans empattement, titres éditoriaux possibles. Textures et ornements discrets. Humour porté par le contenu, non la surcharge.
Réutiliser les portraits, bannières, carte V3 et illustrations originales disponibles ; conserver proportions et identité. Ne pas modifier leurs moteurs.

## 4. Bureau
Accueil permanent après connexion pour un club initialisé. Illustration immersive adaptée au niveau réel du club, bannière, prochaine rencontre, courrier, alertes, informations quotidiennes et progression temporelle si disponible. Les objets décoratifs ne sont jamais l'unique accès aux fonctions.

## 5. Écrans métier
- Effectif : composition et liste, portraits, filtres, tris, accès aux fiches ; panneau contextuel PC, détails à la demande sur mobile.
- Fiche joueur : portrait dominant, identité, poste, personnalité, état physique ; détails par onglets ; caractéristiques et postes réellement définis dans BB.
- Finances : trésorerie, recettes/dépenses distinctes, graphiques simples, échéances ; chiffres prioritaires.
- Infrastructures : illustrations, niveau, coûts et bénéfices, évolution visuelle ; actions indisponibles désactivées.
- World Map : V3 existante, routes visibles par défaut, contrôles conservés, panneaux escamotables, surface maximale, secours Legacy et restrictions P2/T2 conformément à APP01.

## 6. Adaptation et accessibilité
Mobile paysage prioritaire, PC adaptatif ; mêmes composants, navigation, hiérarchie et parcours. Pas de résolution fixe ni de débordement horizontal involontaire. Zones tactiles objectif 48 × 48 dp ou équivalent web ; contrastes texte courant 4,5:1 et grand texte 3:1 ; clavier PC, focus visible, zones de sécurité mobiles, confirmation des actions destructrices, détails à la demande. Aucune information importante uniquement par couleur.

## 7. États applicatifs
Composants communs : chargement, absence de données, module indisponible, erreur, session expirée, notification, action désactivée. Aucun simulacre de fonctionnalité non implémentée.

## 8. APP06 et critères d'acceptation
Réaliser Shell mutualisé, barres, bureau permanent, composants partagés, dispositions adaptatives, intégration des modules existants et états communs. Fonctionnalités métier absentes hors périmètre sauf autorisation distincte.
- [ ] Bureau accueil permanent.
- [ ] Cinq entrées identiques PC/mobile ; aucune navigation globale concurrente.
- [ ] Shell mutualisé et ressources originales préservées.
- [ ] World Map V3 fonctionnelle, routes visibles par défaut.
- [ ] États explicites, aucune fonctionnalité simulée.
- [ ] Contrastes, lisibilité, clavier et absence de débordement vérifiés.
- [ ] Respect APP01 et contrats techniques applicables.

## 9. Maquettes et priorité normative
Références visuelles à déposer dans `docs/architecture/application/mockups/` :
```
01-office-mobile.png
02-office-desktop.png
03-team-mobile.png
04-team-desktop.png
05-player-mobile.png
06-finances-mobile.png
07-facilities-mobile.png
08-world-map-mobile.png
```
Noms proposés ; fichiers non publiés lors de la rédaction. La variante du bureau PC à menu latéral est rejetée et sa correction individuelle reste à finaliser. Les illustrations générées, chiffres, postes, coûts et fonctionnalités fictifs ne sont ni des assets de production ni des règles métier. Ne pas redessiner la carte originale d'après une maquette.
Priorité : APP01 > contrats techniques applicables (dont APP02) > APP05 > maquettes. Toute divergence significative requiert validation. Compatibilité APP02 et lisibilité sur appareil réel restent à vérifier avant qualification finale.
