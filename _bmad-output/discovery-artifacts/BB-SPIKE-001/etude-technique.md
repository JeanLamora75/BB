# Synthèse technique Winston — BB-SPIKE-001
Statut : étude théorique validée, implémentation non engagée. LRB6 retenu pour le spike ; arbitrages entre variantes non résolus.
| Axe | Conclusion |
|---|---|
| BB-TECH-01 | TypeScript, Node/pnpm, bibliothèque sans UI, Worker, tests unitaires et de propriétés. |
| BB-TECH-02 | 26×15, index y*26+x, tableaux typés, voisinage statique, zones de tacle incrémentales, profils immuables. |
| BB-TECH-03 | Machine à états, actions déclarées et opérations atomiques, validation, transitions exceptionnelles et invariants. |
| BB-TECH-04 | Registre indexé de compétences, points d'intervention, effets contrôlés, choix facultatifs de coach et ordre réglementaire explicite. |
| BB-TECH-05 | Légalité distincte du filtrage tactique, génération progressive, décisions intermédiaires et revalidation. |
| BB-TECH-06 | BFS simple, Dijkstra multidestinations, A* ciblé, labels mouvement/risque/ressources ; comparer à recherche exhaustive. |
| BB-TECH-07 | Utility AI sur possession, score, tours, sécurité, progression, menace, soutien, coût et probabilité. |
| BB-TECH-08 | Plans génériques adaptables, Beam Search bornée, anticipation probabiliste sans accès au RNG réel, replanification. |
| BB-TECH-09 | Xoshiro128** candidat, état/graine/version, rejet modulo, RNG isolés et départage stable. |
| BB-TECH-10 | Événements versionnés, statistiques et replay dérivés, instantanés, narration par modèles, diagnostic optionnel. |
| BB-TECH-11 | Mesurer durée médiane/p95/p99, allocations, mémoire, énergie, thermique et réactivité sur vrais mobiles. |
| BB-TECH-12 | Laboratoire Web local et CLI Node, lanceur bat, configurations exportables, simulation par lots, replay et diagnostics. |

## Configurations expérimentales
A : Utility simple, profondeur 1, largeur 1, 250 états/tour ; B : Utility complète + modèles, profondeur 2, largeur 4, 1000 états/tour ; C : profondeur 3, largeur 8, 3000 états/tour. Toutes partagent règles et pathfinding. Ces budgets sont hypothèses, non mesures. Ajouter plafonds pour pathfinding et branches probabilistes ; budgets déterministes par tour, pas par temps. Comparaisons complémentaires par ablation pour isoler l'effet de chaque module.
Objectifs indicatifs : médiane <1 s sur mobile milieu de gamme, 2 s entrée, 0,5 s haut ; mémoire supplémentaire <32 Mio ; démarrage <3 s (à préciser). Aucun test matériel n'a été réalisé. Aucun benchmark antérieur non accompagné de code/log n'est une preuve.
Journal J0 résultat/stats, J1 synthèse, J2 replay intégral, J3 diagnostic. Le flux exhaustif est disponible en J2/J3, J0/J1 peuvent agréger sans persister tout ; mêmes résultats pour tous niveaux.
Campagne indicative : 6 confrontations de trois équipes (3 miroirs, 3 interraciales) × 6 comparaisons A/A, B/A, C/A, C/B, B/B, C/C × 100 puis 1000 matchs = 3600 puis 36000. Inverser attribution IA aux races, côtés et réception, équilibrer graines ; analyser nuls, intervalles d'incertitude, distribution scores, légalité, qualité et temps. Murat doit préciser protocole avant exécution.
Aucune décision de serveur multijoueur, UI du gacha, économie ou rareté. Pas de Monte Carlo, ni WASM initialement. Les objectifs de performance ne dispensent jamais du respect des règles.
