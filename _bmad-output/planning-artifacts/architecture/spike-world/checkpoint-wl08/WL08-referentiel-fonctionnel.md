# WL08 — Référentiel fonctionnel

Projet BB — John (PM BMAD) — 11 décembre 2026

Branche : spike/world-map-roads. Source WL07 : a8efb747d7aa7751bfdcca2298045280b4a53a1a. WL08.10 validée intégralement. GO fonctionnel pour R01, pas certification applicative.

Registre normatif : [70 décisions](WL08-decisions.md). [Résultats R01](WL08-R01-experimentation.md). [Transmission](WL08-transmission-Amelia.md).

## Invariants

Graphe mondial unique, généré procéduralement, contrôlé, persisté puis affiché dynamiquement. WL07 : 340 destinations (50 M, 214 V, 76 P), 12 régions, 50 États ; pilote exclusif R01 (WA, OR, CA, NV), 28 destinations (4 M, 18 V, 6 P). Identifiants, catégories, coordonnées, géométrie et textures immuables. Nœuds techniques distincts des destinations. Longueurs en unités BB ; exceptions GPS WL07 non routières.

## Typologie et maillage (D01–D13)

| Voie | Rôle | Connexions directes entre destinations |
|---|---|---|
| RP | Axe structurant | M–M, M–V, V–V |
| RS | Maillage territorial | M–M, M–V, V–V |
| CH | Desserte locale | M–P, V–P, P–P |
| LM-L | Traversée locale | Desserte insulaire et côtière |
| LM-M | Liaison majeure | Ensembles éloignés, métropoles prioritaires |

Toutes bidirectionnelles. Trois passes terrestres, puis désenclavement maritime. Prioriser métropoles proches (via villes si pertinent), raccorder villes aux axes, relier villes voisines, raccorder villages, ajouter alternatives utiles. Cibles souples M 3–6, V 2–4, P 1–2 ; géographie et connexité prioritaires. Pas de doublons ni boucle sur soi. Frontières non bloquantes. Degré du graphe et nombre d'itinéraires candidats sont deux mesures distinctes.

## Géographie (D14–D20)

Terrestre entièrement dans surfaces autorisées ; mers/lacs interdits, ponts/gués seulement si identifiables. Coefficients de recherche de tracé : plaine 1, désert 1,2, forêt 1,5, marais 3, montagne 4 ; aucun coût de gameplay. V1 : surfaces vectorielles disponibles, ne pas inventer données de relief, hydrographie ou biomes ; V2 si données exploitables. Signaler cas isolés sans forcer une route. Conformité aux polygones ne signifie pas qualification des obstacles uniquement graphiques.

## Tracés (D21–D28)

Calculer, simplifier, lisser, recontrôler. Courbes naturelles sans sinuosité artificielle ; conserver portion polygonale si lissage invalide. Sinuosité = longueur / distance directe ; RP 1–1,15, RS 1–1,25, CH 1–1,40 (cibles souples). Ancrages exacts ; carrefours terrestres au même niveau fonctionnels ; mutualiser tronçons communs avec catégorie supérieure. Largeurs relatives expérimentales 100/60/35 % RP/RS/CH.

## Interrégional (D29–D35)

Voisinage selon géométrie BB, pas géographie réelle. Une identité et un tracé mondial, affichés par portions régionales ; catégorie conservée. Cibles par paire voisine : 1–2 RP, 1–3 RS, 0–2 CH si possible ; tenir compte des connexions internes et externes. R01 : passages candidats, pas de routes actives fictives jusqu'à frontière ni génération R02/R03 complète.

## Maritime (D36–D43)

LM-L : bacs/traversées locales, archipels ; LM-M : axes structurants entre ensembles éloignés. Détecter ensembles habités, pas de desserte obligatoire des îles vides. Priorité terrestre valide, puis désenclavement, ensuite liaisons optionnelles. Port = caractéristique de destination ou nœud technique littoral. Continuité terrestre/embarquement/traversée/débarquement/terrestre. Maritime sur eau hors extrémités, recontrôler après lissage. Pas de carrefours automatiques en mer. R01 : liaisons locales nécessaires, ports candidats, pas R11/R12.

## Affichage (D44–D51)

Couches : fond, maritime, terrestre, destinations, libellés/interactions. Routes non interceptantes ; réseau masquable. Aucun recalcul au zoom ou navigation. Styles distincts : RP/RS continus, CH fin discontinu, maritime discontinu différencié local/majeur. Palette indicative, charte existante prioritaire. Épaisseurs adaptatives bornées, seuils numériques à éprouver, éviter oscillations de visibilité, fondu facultatif.

| Élément | Monde | Région | Local |
|---|---|---|---|
| Métropoles | oui | oui | oui |
| Villes et villages | non | oui | oui |
| RP et LM-M | oui | oui | oui |
| RS et LM-L | non | oui | oui |
| CH | non | non | oui |
| Carrefours techniques | non | non | non |
| Ports | non | non | si nécessaire |

## Cycle de vie (D52–D61)

Générer hors chargement du Lab, contrôler puis activer le fichier validé. Déterminisme : sources, paramètres, version et seed éventuelle identiques. Référentiel indépendant : identité du tronçon, catégorie, nœuds départ/arrivée, tracé, longueur BB, régions traversées, origine automatique/manuelle, protection, version. Nœuds techniques séparés ; identifiants stables, format libre. Corrections, ajouts, suppressions protégeables ; mémoriser exclusions volontaires ; signaler conflits si tronçon protégé invalide. Comparer avant adoption ; historique Git pour restauration.

Régénération volontaire ; nom, style, zoom, vue et ouverture ne déclenchent rien. Ajout/suppression/déplacement de destination, changement de catégorie, obstacle ou règle : analyse des connexions affectées, périmètre local si possible, contrôle global ; élargir explicitement si nécessaire. Automatisation partielle différée. Pas d'éditeur, Data Studio ni PostgreSQL.

## Expérimentation et acceptation (D62–D70, WL08.10)

V0.2 preuve de faisabilité : 28 accessibles, 42 raccordements terrestres candidats + 6 LM-L, 12 ports, 9 carrefours, 78 segments terrestres uniques + 6 maritimes. Référence non quota. Cinq écarts de densité acceptés, trois détours redondants supprimés. Raccordements portuaires, lissage, quasi-superpositions, obstacles graphiques, reproductibilité, rendu, interactions et fluidité à qualifier. Aucun test applicatif exécuté par John.

Critères : 28/28 accessibles ; aucun déplacement ni modification géométrie/texture ; zéro franchissement interdit connu ; carrefours et tronçons communs cohérents ; lissage contrôlé ; deux générations indépendantes identiques ; persistance et corrections protégées ; rendu sur texture R01, catégories distinctes, zoom progressif, réseau masquable ; interactions et fluidité préservées ; tests existants exécutés, réserves documentées, commits distants vérifiés. Ne pas activer un candidat non qualifié.

Exclus : extension hors R01, moteur de déplacement, temps/prix, éditeur, Data Studio, PostgreSQL, main et Jira.
