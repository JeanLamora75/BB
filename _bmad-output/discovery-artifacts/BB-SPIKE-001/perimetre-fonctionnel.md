# Mary — Périmètre fonctionnel validé du premier prototype
Statut : VALIDÉ par le porteur (BB-PF-01 à 12 et BB-PF-ARB-01 à 05), 29 novembre 2026. Mandat exploratoire BB-SPIKE-001, pas un MVP ni un PRD.
## But
Deux coaches autonomes résolvent un match LRB6 complet sur 26×15 ; score, journal, statistiques individuelles/collectives et replay ; comparaison de trois configurations du même moteur.
## Équipes de référence
Profils vérifiés dans LRB6 anglais fourni, pages imprimées 57,59,60 ; elfes également dans traduction française p55. Colonnes M/F/AG/VA, coûts PO. Compositions et noms issus de l'étude Mary.
| Équipe | IDs | Poste | Profil | Compétences | coût unitaire |
|---|---|---|---|---|---|
| Lions d'Acier | H01–06 | Trois-quarts | 6/3/3/8 | — | 50000 |
| Lions | H07–08 | Lanceurs | 6/3/3/8 | Dextérité, Passe | 70000 |
| Lions | H09–10 | Receveurs | 8/2/3/7 | Réception, Esquive | 70000 |
| Lions | H11–12 | Blitzeurs | 7/3/3/8 | Blocage | 90000 |
| Crânes Rouges | O01–06 | Trois-quarts | 5/3/3/9 | — | 50000 |
| Crânes | O07–08 | Lanceurs | 5/3/3/8 | Dextérité, Passe | 70000 |
| Crânes | O09–10 | Orques noirs | 4/4/2/9 | — | 80000 |
| Crânes | O11–12 | Blitzeurs | 6/3/3/9 | Blocage | 80000 |
| Flèches d'Émeraude | E01–06 | Trois-quarts | 7/3/4/7 | — | 70000 |
| Flèches | E07 | Lanceur | 7/3/4/7 | Passe | 90000 |
| Flèches | E08–09 | Receveurs | 8/2/4/7 | Réception, Esquive, Sprint | 90000 |
| Flèches | E10–11 | Danseurs de guerre | 8/3/4/7 | Blocage, Esquive, Saut | 120000 |

Valeurs joueurs seules : humains 760000, orques 760000, elfes 930000. 35 personnages, 12+12+11. Trois relances collectives par mi-temps validées pour chaque équipe, sans prétendre équilibrer leur valeur : coûts 50000,60000,50000 respectivement ; totaux hors autres éléments 910000,940000,1080000. Aucun bonus de rareté. Confrontations miroir avec IDs distincts.
## Inclus
PF-01 terrain, placement légal, réserves et sélection automatique jusqu'à 11 ; PF-02 deux mi-temps de huit tours par équipe, transitions, score et nul ; PF-03 engagement, météo, dispersion, rebonds, renvoi et touchback, table d'engagement (y compris décisions hors tour) ; PF-04 six actions normales, activation, limites collectives, redressement, zones de tacle, esquives, mouvements supplémentaires ; PF-05 blocage/blitz, dés, soutiens, repoussements en chaîne, poursuites, chute, armure, sonné/KO/blessé, récupération KO ; PF-06 ramassage, passe toutes distances légales, interception, maladresse, réception, transmission ; PF-07 agression, soutien, expulsion ; PF-08 relances individuelles/collectives, décisions optionnelles ; PF-09 sept compétences de base : Blocage, Esquive, Dextérité, Passe, Réception, Sprint, Saut (plus leurs interactions dans ce périmètre) ; PF-10 IA A/B/C, placements, plans, risque, menaces et adaptation ; PF-11 score, stats, journal et replay ; PF-12 laboratoire Web/CLI, lancement bat, exports, campagnes, tests et mesures.
Règles de match applicables aux profils retenus : aucune simplification silencieuse. Les effets d'engagement et météo exigent leurs propres tests ; déterminer facteurs de popularité, public, staff et relances associées avant codage. Règles générales et FAQ du LRB6 anglais pp 6–23, 43–48 ; numérotation imprimée. Inventaire des cas limites à établir avant implémentation.
## Hors périmètre initial validé
Autres équipes, champions, gros joueurs, armes secrètes, mutations, compétences absentes des trois compositions, primes de match, cartes spéciales, progression persistante, économie, banque/porte-monnaie, gestion ligue, prolongations, multijoueur officiel, gacha, monétisation. Les blessures sont résolues pour le match ; gravité persistante D68 et XP de ligue reportées ou comptabilisées séparément à arbitrer. Aucun mélange LRB4/2e éd. Aucune allégation de fidélité intégrale à tout LRB6.
## Arbitrages validés et précisions
F01 version de référence : anglais fourni pour règles de terrain, français pour terminologie et contrôle ; divergence bloquante soumise au porteur, ne pas traiter le PDF anglais comme officiel sans preuve. F02 trois compositions fixes et 3 relances chacune, pas de compensation TV dans campagne de base (asymétrie assumée, pas test d'équilibrage de races). F03 match isolé, pas de prolongations, réinitialiser équipes entre matchs ; pas de progression persistante ; rapporter XP événementiels éligibles hors MVP aléatoire à préciser. F04 météo/table engagement complètes ; FF=0, assistants=0, cheerleaders=0, FAME calculé selon le LRB6, pas imposé égal. F05 critères de succès détaillés dans protocole-experimental.md, aucune mesure inventée.
## Critères de passage validés et détaillés dans le protocole
100% cas réglementaires du périmètre testés et passants ; zéro violation d'invariant sur campagne ; même résultat et journal canonique pour mêmes entrées/versions/graine entre Node et navigateur ; J0/J2/J3 résultat identique ; replay reconstruit état final ; A/B/C comparées sur scénarios et campagnes équilibrées ; mesures p50/p95/p99, mémoire et énergie sur matériel réel avant conclusion mobile. Une victoire contre A n'est pas preuve de niveau humain. Évaluation de scénarios par Mary et revue indépendante Murat.
## Sources et limites
PDF anglais LRB6, pp 57/59/60 profils ; PDF français correctif 16, p55 elfes et p28 porte-monnaie ; PDF anglais section banque et note éditoriale. Les éditions 2 et 4 sont historiques. Documents tiers non republiés. Audit exhaustif des interactions encore à réaliser. Aucun code/test/CI lancé pour ce mandat. Voir protocole-experimental.md pour les paramètres expérimentaux et critères précis.
