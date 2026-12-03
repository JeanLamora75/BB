# BB-21 — Dossier de transmission technique Amelia → Murat

Périmètre : BB-GFX V2, branche docs/spike-portraits-architecture. Ce document est un état technique, pas une certification indépendante ni une autorisation de bascule.

CI consolidée : .github/workflows/bb21-acceptance.yml. Les résultats doivent être lus sur le commit exact testé.

| AC | État avant CI consolidée | Limite |
|---|---|---|
| 01–05 | Contrôles de résolution testés | Vérifier CI consolidée |
| 06–08 | Contrôles sur fixtures | Pas toutes les familles réelles |
| 09 | Partiel | Ancrages mesurés et BB-4 incomplets |
| 10 | Contrôles sur fixtures | Compatibilités réelles non exhaustives |
| 11 | Bloqué | Quatre vrais assemblages tatouage non produits |
| 12 | Contrôle déclaratif testé | Liaison aux PNG réels non vérifiée |
| 13 | Planche Pillow testée | Preuves par production à compléter |
| 14 | Planification testée | 110 et 140 assemblages réels non exécutés |
| 15 | Partiel | Palettes réelles et stratégie CLI à intégrer |
| 16 | Contrôle sur fixtures | Profils et genres réels non validés |
| 17 | P06-v2 déjà comparé | Rejouer sur commit consolidé |
| 18 | Archive testée | Lot réel à vérifier |
| 19 | Partiel | Publication automatique réelle non démontrée |
| 20 | Non exécuté | Reprise réelle nouveau chat |
| 21–22 | Partiel | Mesure nominale réelle à établir |
| 23 | Garde-fous testés | Revue indépendante requise |
| 24 | Extension déclarative testée à confirmer | Gabarits réels à valider |
| 25 | Rapport 46 règles disponible | Preuves individuelles à renseigner |

## Blocages et dette d'intégration
- BB-4 : géométrie et profils PNG ; BB-11 à BB-17 : stratégies spécialisées pas toutes raccordées à la CLI.
- BB-18 : références de variation à lier aux ressources réelles et contrôle des ressources homologuées à généraliser.
- BB-19 : validation artistique par gabarit et composition effective des extensions.
- BB-20 : index historique distinct du catalogue de production ; migration complète non démontrée.
- BB-9/10 : publication distante réelle, reprise et mesure du contexte à démontrer.
- SC13 et T03 non homologués. Aucun écart approuvé implicitement.

## Statuts indépendants
Technique : NOT_RUN pour la suite consolidée jusqu'à preuve CI.
Artistique : PENDING_HUMAN.
Compatibilité : NOT_RUN pour les matrices réelles.
Publication : code publié ; livraison de production non certifiée.

Murat doit contrôler les preuves, établir le bilan des 46 règles, puis rendre sa décision indépendante. Aucune bascule V1/V2 sans décision explicite.
