# WL04 — Registre des 95 décisions

Date : 8 décembre 2026 | Agent : Winston, Architecte BMAD v6.12.4 | Projet BB — spike.

Statut : WL04.1–WL04.9 validées par le porteur ; WL04.10 préparée, soumise à validation. Aucun développement ni publication autorisés.

Les formulations ci-dessous sont une transcription synthétique des décisions validées, non un nouveau vote. D66 précise AC27 ; D93 précise D24/D14. Les paramètres expérimentaux restent à qualifier.

## WL04.1 — Cadrage

| ID | Décision | Portée validée |
|---|---|---|
| D01 | Rendu hybride | Image artistique + SVG + HTML ; pas de moteur généraliste. |
| D02 | Réutilisation du socle BB | TypeScript, ES Modules, HTML/CSS, Node/pnpm existants. |
| D03 | Architecture modulaire côté client | Monolithe modulaire ; pas de nouveau framework, serveur cartographique ou base dédiée. |
| D04 | Séparation des ressources | Originaux, preuves artistiques et ressources runtime distincts. |
| D05 | Moteur commun | Mode joueur et laboratoire utilisent le même moteur. |
| D06 | Progressivité et performances | Paliers 50/250/500/1000 et objectifs WL01. |
| D07 | Feuille de route | Dix étapes WL04 avec validation intermédiaire. |

## WL04.2 — Moteur

| ID | Décision | Portée validée |
|---|---|---|
| D08 | Intégration indépendante | Page World Lab séparée, serveur et socle BB partagés ; pas de chargement croisé des ressources métier. |
| D09 | Séparation TypeScript et navigateur | Calculs purs src/world ; DOM et interactions lab/world. |
| D10 | Sept composants logiques | Repository, Renderer, Camera, Interaction, AssetLoader, Simulation, Diagnostics ; pas sept services. |
| D11 | Séparation des données | Référentiels immuables, art, simulation, état de session. |
| D12 | Géographie unique | Douze vues dérivées du maître sans redessin. |
| D13 | Machine d’états centralisée | Retour avec contexte ; aucun écran État intermédiaire. |
| D14 | Arborescence d’intégration | Organisation sous src/world, lab/world, scripts/world, tests ; ajustée par D93. |
| D15 | Rendu progressif | Mises à jour ciblées, pas de moteur spécialisé prématuré. |
| D16 | Intégrité et testabilité | Erreurs explicites ; tests indépendants ; aucune correction silencieuse. |

## WL04.3 — Ressources

| ID | Décision | Portée validée |
|---|---|---|
| D17 | Classification | GEO, SRC, REV, REF, RUN. |
| D18 | Pipeline reproductible | Préparation hors runtime, contrôle, traçabilité et dérivés. |
| D19 | Fusion sélective | Fond statique fusionné, éléments interactifs séparés ; inspection WL03 requise. |
| D20 | Formats | SVG géométrie, WebP candidat prioritaire, PNG conservés ; autres formats conditionnels. |
| D21 | Profils et budgets | 1024/2048/4096 px côté long ; budgets expérimentaux ; pas d’agrandissement artificiel. |
| D22 | Alignement géographique | Raccord au maître W05 ; aucun déplacement des destinations. |
| D23 | Manifeste et versionnement | Identifiants, dimensions, transformations, dépendances, empreintes. |
| D24 | Organisation des ressources | Séparation physique sources et runtime ; sous réserve d’inspection WL03 et D93. |
| D25 | Mutualisation des symboles | Catalogue M/V/P/L et états dynamiques. |
| D26 | Simplicité du rendu | Pas de tuiles ni nouvelle infrastructure de stockage au premier spike. |
| D27 | Contrôles artistiques | Comparaison PNG/WebP sans perte et qualités 95/90/85/80 ; 15 AC-GFX. |

## WL04.4 — Coordonnées

| ID | Décision | Portée validée |
|---|---|---|
| D28 | Référentiel canonique | W05, 1448 × 1086 unités SVG, seule référence permanente. |
| D29 | Quatre espaces | Maître, région, image et écran. |
| D30 | Cadrage régional | Vues dérivées de toutes les surfaces validées ; emprise géométrique distincte du cadrage artistique. |
| D31 | Contain | Cadrage initial entier et proportions conservées. |
| D32 | Transformations affines réversibles | Matrice commune, précision décimale, sans rotation. |
| D33 | Alignement artistique documenté | Transformation individuelle par carte ; aucune marge inventée. |
| D34 | Indépendance de la résolution | Interactions en px CSS ; DPR réservé au rendu et au choix de ressources. |
| D35 | Zoom ancré | Point sous curseur/centre du geste conservé hors limites. |
| D36 | Contexte | Centre maître et zoom relatif par vue. |
| D37 | Contrat MapCamera | Calculs TypeScript purs, adaptateur SVG navigateur, 14 AC-COORD et tolérances. |

## WL04.5 — Interactions

| ID | Décision | Portée validée |
|---|---|---|
| D38 | Familles de zones | Régions, territoires, destinations, regroupements. |
| D39 | Sélection régionale unifiée | Toutes les surfaces rattachées partagent le comportement régional. |
| D40 | Détection hybride | Événements SVG natifs, calcul géométrique complémentaire. |
| D41 | Priorité des interactions | Interface > destinations/groupes > régions > inspection > fond. |
| D42 | Zones tactiles indépendantes | Ancrage, symbole et cible séparés ; objectif 44 × 44 px CSS. |
| D43 | Taille écran des marqueurs | Lisibilité maîtrisée indépendamment du zoom. |
| D44 | Plages de zoom | Monde ×1–3 ; régions ×1–6, expérimentales. |
| D45 | Interactions unifiées | Pointer Events, souris, toucher, pincement, commandes accessibles. |
| D46 | Reconnaissance des gestes | Sélection au relâchement ; seuils 5 px souris et 10 px tactile ; annulation au pan/pinch. |
| D47 | Limites caméra | Déplacements bornés, recentrage, pas d’inertie initiale. |
| D48 | Panneaux et contexte | Panneaux adaptatifs PC/mobile ; conserver la caméra. |
| D49 | Accessibilité et contrats | Listes complémentaires, clavier, MapInteraction ; 20 AC-INT. |

## WL04.6 — Densité

| ID | Décision | Portée validée |
|---|---|---|
| D50 | Stratégie hybride | Regroupement temporaire, zoom ciblé, liste contextuelle. |
| D51 | Collisions écran | Véritables zones interactives en px CSS ; vérifier la forme réelle. |
| D52 | Algorithme simple | Comparaison directe des candidats et regroupement déterministe ; index avancé si besoin mesuré. |
| D53 | Intégrité des groupes | Objets temporaires ; membres uniques ; aucun changement du référentiel ; pas de groupe interrégional. |
| D54 | Résolution | Zoom utile en une opération ou liste directement accessible. |
| D55 | Noms progressifs | Priorités sélection/focus, M, V, P/L ; collision des textes ; accès toujours possible. |
| D56 | Stabilité | Hystérésis 48/56 px pour cibles circulaires de référence ; équivalent rectangulaire à tester. |
| D57 | Accessibilité des groupes | Accessible, mixte, verrouillé ; compte exact et états membres. |
| D58 | Performances progressives | Filtrage régional, réutilisation DOM, calculs limités. |
| D59 | Scénarios de densité | 12 scénarios ; quatre paliers ; préserver WL02 ; fixtures synthétiques sur autorisation seulement. |
| D60 | Contrat MapDensity | Responsabilité spécialisée, pas de service indépendant ; 20 AC-DEN. |

## WL04.7 — Performance

| ID | Décision | Portée validée |
|---|---|---|
| D61 | Mobile-first | Un moteur commun PC et mobile. |
| D62 | Trois profils | Économique, Standard, HD ; pas d’agrandissement inutile. |
| D63 | Qualité adaptative | Choix automatique et manuel ; pas d’oscillation. |
| D64 | Budgets | Téléchargement et mémoire expérimentaux, dimensions WL03 documentées. |
| D65 | Optimisation du rendu | requestAnimationFrame, réutilisation DOM, filtrage et regroupements. |
| D66 | Qualification des transitions | 500 ms en cache, feedback à froid ≤100 ms, complet à froid ≤2 s NET02. |
| D67 | Cycle de vie | Un fond principal, deux maximum en transition ; libérer références inutiles. |
| D68 | Dégradation maîtrisée | Réduire effets, libellés, résolution ; aucune perte fonctionnelle. |
| D69 | Environnements | Quatre catégories d’appareils et réseaux ; Android/iOS physiques. |
| D70 | Protocole | Paliers, répétitions, FPS, distributions et endurance. |
| D71 | Diagnostics | Rapports reproductibles ; 20 AC-PERF. |
| D72 | Simplicité et WL03 | Pas de WebGL/tuiles prématurées ; conserver l’arborescence artistique transmise. |

## WL04.8 — Cache

| ID | Décision | Portée validée |
|---|---|---|
| D73 | Chargement progressif | Monde d’abord, régions selon les besoins. |
| D74 | Budget de démarrage | 600 Ko Éco, 900 Ko Standard, à vérifier. |
| D75 | Service Worker BB | Évolution ciblée, pas de SW concurrent au même périmètre. |
| D76 | Séparation des caches | Simulation Lab, moteur World Lab, géographie, art. |
| D77 | Lecture | Cache prioritaire pour ressources versionnées ; manifeste cohérent. |
| D78 | Préchargement limité | Un anticipé simultané, 800 Ko mobile par ouverture, jamais verrouillé ; délai survol 350 ms. |
| D79 | Stockage | 32/48 Mio mobile ; 64/96 Mio PC ; distinct de mémoire décodée. |
| D80 | Nettoyage ciblé | LRU, protéger ressources indispensables, ne pas effacer autres caches. |
| D81 | Versions | Manifeste figé pendant session, activation à point sûr. |
| D82 | Concurrence | Annulation, déduplication, dernière intention valide seule active. |
| D83 | Hors ligne partiel | Ressources compatibles disponibles ; aucun contournement de verrouillage. |
| D84 | AssetLoader et qualification | Cycle de vie, diagnostics, 16 scénarios et 20 AC-CACHE. |

## WL04.9 — Contrats

| ID | Décision | Portée validée |
|---|---|---|
| D85 | Hiérarchie | N1 invariants, N2 contrats, N3 objectifs expérimentaux, N4 optimisations conditionnelles. |
| D86 | Contrats géographiques | Sources, registre des 12 régions, W05/WL02 préservés. |
| D87 | Données et ressources | Structures, manifestes, traçabilité et versions compatibles. |
| D88 | Composants | Responsabilités, entrées/sorties et dépendances. |
| D89 | Navigation et interactions | Transformations, caméra, densité, parcours nominal/exceptionnel. |
| D90 | Budgets consolidés | Graphisme, mémoire, stockage et chargement. |
| D91 | Qualification | Conserver 142 critères historiques ; rapprocher de 36 contrôles Q. |
| D92 | Statistiques | P95 pour latences, fluidité et conditions reproductibles ; valeurs individuelles et max. |
| D93 | Arborescence | Préserver organisation WL03, isoler runtime. |
| D94 | Portes | GATE 0 à GATE 5, distinctes de la validation documentaire. |
| D95 | Transmission | Cinq documents consolidés, traçabilité exhaustive, réserves maintenues. |

## Sources et références

- [Commit de référence](https://github.com/JeanLamora75/BB/tree/4fdc0dea347963b810c256acf9357074cbc74398) ; branche `spike/world-lab-w05` (tête constatée à WL04.1, non revérifiée à WL04.10).
- [AGENTS.md](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/AGENTS.md) ; [Winston — SKILL.md](https://github.com/JeanLamora75/BB/blob/main/.agents/skills/bmad-agent-architect/SKILL.md).
- [W05 maître](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/W05-maitre.svg), [catalogue](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/catalogue-55-entites.json), [surfaces](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w05/surfaces-222.csv), [W06 clôture](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-w06/CLOTURE.md).
- [WL01](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl01/WL01-cadrage-fonctionnel.md), [WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-referentiel-destinations.md), [CSV WL02](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl02/WL02-destinations-50.csv).
- [package.json](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/package.json), [tsconfig](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/tsconfig.json), [serveur](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-server.mjs), [build offline](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/scripts/bb-lab-offline.mjs), [Service Worker](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/sw.js), [app Lab](https://github.com/JeanLamora75/BB/blob/4fdc0dea347963b810c256acf9357074cbc74398/lab/app.mjs).
- ZIP local `BB-WL04-transmission-Winston(1).zip` : TRANSMISSION.md, archives.json, wl03-catalogue.json, C05-geometrie.json, C05-V2-harmonisation.json. Rapports relus lors de la consolidation ; pas de certification binaire.
- D01–D95 et critères AC-* : validations successives dans la conversation WL04, transcrites dans ce dossier.

