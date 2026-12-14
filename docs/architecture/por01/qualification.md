# POR01 — qualification intermédiaire
Amelia — 2026-12-14. Base : 86860ffb82f7638aaeba1424a31b153bf7373a92.
Statut : INCOMPLET, non homologué.
S01 : audit statique du SQL et de species-index/species_catalog ; audit SQL en lecture seule publié, base réelle non accessible.
S02 : schéma Draft 2020-12 publié, non testé.
S03 : validation structure et identité/modes publiée, intégration et tests absents.
S04–S05 : normalisation, manifestes et validation graphique non réalisés.
S06 : CI et corpus R2/R3 non rejoués.
## Migration proposée (non exécutée)
1. Sauvegarder la base et toutes les ressources historiques avec leurs versions ; tester restauration.
2. Exécuter audit-players.sql et conserver le rapport en lieu sécurisé.
3. Recenser individuellement les ambiguïtés et chemins non permanents ; aucune suppression ni substitution automatique.
4. Préparer une conversion explicite par joueur avec état avant/après, références exactes et preuve de préservation de l'apparence. Bloquer les conversions non démontrées.
5. Après validation, appliquer transactionnellement les conversions et vérifier les résultats ; conserver les valeurs initiales et les ressources pour retour arrière. Ne poser la contrainte d'exclusivité qu'après audit et résolution complète.
6. Retour arrière : retirer la contrainte ajoutée, restaurer les valeurs sauvegardées et vérifier les ressources historiques. Aucun DDL exécuté par POR01 à ce stade.
## Critères
CA01 : constat statique 44 champs, SQL inchangé.
CA02–03, CA05–07, CA17–18 : implémentation partielle, tests non exécutés.
CA04 : outil disponible, audit réel non exécuté.
CA08–16, CA19 : non démontrés.
CA20 : stratégie proposée, non éprouvée.
GAP13–16 restent ouverts. Aucun résultat de CI revendiqué.

## Reprise du développement
- bundle.py : normalisation native et manifestes locaux adressés par contenu ; quatre candidats, quatre indisponibles.
- graphics.py : contrôle structure, catalogue exact, gabarit, slots, palettes et empreintes locales ; refus candidat en production.
- test_contract.py : 1000 sélections R2 et 200 R3, modes et cas négatifs ; ne recompose aucun portrait.
- traceabilite.md : 30 décisions, six stories, 20 critères, quatre écarts.
- CI 49228205778 : échec avant tests (chemin Unicode échappé par Git). Correction 46f8250a7fde580122f1fb0281f92a0933bdc191. CI 49228366002 et 49228417411 sans verdict définitif au relevé.
- Réserves : audit DB réel, intégration Node et écritures, synchronisation par défaut, granularité des manifestes et archivage durable, révisions et provenance moteur historique exactes, migration éprouvée. Le bundle couvre un inventaire large, pas encore une cartographie exhaustive par composant. Aucun statut graphique homologué.
- Statut : non clôturé, aucun résultat de test positif revendiqué.
