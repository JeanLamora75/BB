# WL08 — Registre des 70 décisions validées

Projet BB — John (PM BMAD) — 11 décembre 2026

Branche : spike/world-map-roads. Source WL07 : a8efb747d7aa7751bfdcca2298045280b4a53a1a. WL08.10 validée intégralement. GO fonctionnel pour R01, pas certification applicative.

Reformulation fidèle des décisions explicitement approuvées en conversation, aucun nouvel arbitrage.

## Typologie — WL08.1

| ID | Règle validée |
|---|---|
| WL08-D01 | RP, RS et CH : trois catégories terrestres. |
| WL08-D02 | LM distincte : aucune liaison maritime n'est une route terrestre. |
| WL08-D03 | Une RP peut desservir des villes intermédiaires. |
| WL08-D04 | Villages raccordés par des chemins. |
| WL08-D05 | Toutes les voies bidirectionnelles en V1. |
| WL08-D06 | Aucune vitesse, durée, tarification ou capacité de transport à ce stade. |

## Connexions — WL08.2

| ID | Règle validée |
|---|---|
| WL08-D07 | R01 Pacifique, 28 destinations, premier pilote (pas R06). |
| WL08-D08 | Trois passes : RP, RS, CH. |
| WL08-D09 | Chaque destination accessible par réseau terrestre ou maritime. |
| WL08-D10 | Cibles de connexions M 3–6, V 2–4, P 1–2, sous réserve de faisabilité. |
| WL08-D11 | Favoriser boucles utiles et limiter détours excessifs. |
| WL08-D12 | Frontières administratives non bloquantes. |
| WL08-D13 | Aucun doublon ni liaison vers soi-même. |

## Géographie — WL08.3

| ID | Règle validée |
|---|---|
| WL08-D14 | Route terrestre sur surfaces autorisées. |
| WL08-D15 | Mers et lacs interdits aux routes ordinaires. |
| WL08-D16 | Ponts et gués si franchissements identifiables. |
| WL08-D17 | Reliefs et biomes influencent le tracé si données exploitables. |
| WL08-D18 | Coefficients expérimentaux : plaine 1, désert 1,2, forêt 1,5, marais 3, montagne 4. |
| WL08-D19 | Si aucun tracé terrestre valide, signaler destination isolée et prévoir liaison adaptée ; ne pas forcer. |
| WL08-D20 | V1 minimale R01 avant enrichissement géographique V2. |

## Tracés — WL08.4

| ID | Règle validée |
|---|---|
| WL08-D21 | Courbes naturelles plutôt que lignes droites systématiques. |
| WL08-D22 | Sinuosité cible RP 1–1,15, RS 1–1,25, CH 1–1,40 ; adaptable aux obstacles. |
| WL08-D23 | Calcul, simplification, lissage et contrôle final. |
| WL08-D24 | Lissage sans franchissement interdit. |
| WL08-D25 | Intersections terrestres au même niveau : carrefours techniques fonctionnels, pas de destinations. |
| WL08-D26 | Tronçons communs uniques, catégorie supérieure. |
| WL08-D27 | Coordonnées destinations immuables. |
| WL08-D28 | Largeurs relatives expérimentales RP 100 %, RS 60 %, CH 35 %. |

## Interrégional — WL08.5

| ID | Règle validée |
|---|---|
| WL08-D29 | Réseau mondial unique dans le repère BB. |
| WL08-D30 | Connexions terrestres fondées sur passages autorisés par géométrie BB. |
| WL08-D31 | Frontière régionale sans changement de catégorie. |
| WL08-D32 | Cibles par paire de régions terrestres voisines : 1–2 RP, 1–3 RS, 0–2 CH si possible. |
| WL08-D33 | Afficher portions régionales d'une route mondiale sans duplication. |
| WL08-D34 | Passages régionaux techniques, pas de destinations. |
| WL08-D35 | R01 : réseau interne et passages candidats ; pas de génération intégrale des régions voisines. |

## Maritime — WL08.6

| ID | Règle validée |
|---|---|
| WL08-D36 | LM-L liaisons locales, LM-M liaisons majeures. |
| WL08-D37 | Chaque ensemble terrestre habité accessible dans réseau mondial final. |
| WL08-D38 | Priorité terrestre, pas de remplacement systématique par maritime. |
| WL08-D39 | Ports associés aux destinations ou points techniques littoraux, sans nouvelles destinations. |
| WL08-D40 | Traversées sur l'eau, contournement des obstacles terrestres. |
| WL08-D41 | Croisement maritime sans connexion automatique. |
| WL08-D42 | Priorité au désenclavement avant axes commerciaux facultatifs. |
| WL08-D43 | R01 : liaisons locales nécessaires et ports candidats ; pas R11/R12. |

## Affichage — WL08.7

| ID | Règle validée |
|---|---|
| WL08-D44 | Couches routières et maritimes indépendantes au-dessus du fond, sous destinations. |
| WL08-D45 | Trois niveaux de détail : monde, région, local, visibilité progressive. |
| WL08-D46 | Cinq catégories distinguées par épaisseur, style, couleur conformément à charte BB. |
| WL08-D47 | Épaisseur adaptative bornée, hiérarchie conservée. |
| WL08-D48 | Afficher/masquer sans modifier données. |
| WL08-D49 | Priorité aux interactions existantes ; aucune interaction routière obligatoire V1. |
| WL08-D50 | Zoom, navigation et visibilité sans régénération. |
| WL08-D51 | Préserver performances, géométrie, textures et UX du World Lab. |

## Persistance — WL08.8

| ID | Règle validée |
|---|---|
| WL08-D52 | Générer, contrôler, sauvegarder avant utilisation. |
| WL08-D53 | Mêmes sources, paramètres, version et éventuelle graine : résultat identique. |
| WL08-D54 | Référentiel voies et nœuds techniques indépendant des destinations et de la géométrie. |
| WL08-D55 | Identifiants stables pour tronçons inchangés, distincts des destinations. |
| WL08-D56 | Régénération volontaire, jamais au chargement/navigation. |
| WL08-D57 | Régénération locale des connexions affectées, contrôle global ; automatisation partielle différée. |
| WL08-D58 | Ajouts, suppressions et corrections manuels préservés lors des générations suivantes. |
| WL08-D59 | Conserver réseau actif tant que candidat non qualifié et validé. |
| WL08-D60 | Historique Git pour conserver/restaurer versions. |
| WL08-D61 | Référentiel fichier ; pas d'éditeur graphique, module Data Studio ni migration PostgreSQL. |

## Expérimentation — WL08.9

| ID | Règle validée |
|---|---|
| WL08-D62 | Examiner six destinations isolées sur vraie carte graphique avant choix du raccordement. |
| WL08-D63 | Éliminer liaisons redondantes, privilégier qualité plutôt que densité artificielle. |
| WL08-D64 | Fusionner tronçons communs, matérialiser carrefours techniques. |
| WL08-D65 | Produire V0.2 et recontrôler critères sans modifier géométrie ni destinations. |

## Validation V0.2 — WL08.9

| ID | Règle validée |
|---|---|
| WL08-D66 | Retenir six traversées locales comme réseau candidat. |
| WL08-D67 | Retenir graphe candidat connexe desservant 28 destinations. |
| WL08-D68 | Accepter écarts de densité ; ne pas ajouter de routes artificielles. |
| WL08-D69 | Confier à Amelia lissage final, reproductibilité, rendu et tests dans World Lab. |
| WL08-D70 | Clôturer expérimentation fonctionnelle R01 sans extension prématurée. |

WL08.10 : dossier et prompt validés, sauvegarde documentaire autorisée. Aucune fusion main autorisée.
