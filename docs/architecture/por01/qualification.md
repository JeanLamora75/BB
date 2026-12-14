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
