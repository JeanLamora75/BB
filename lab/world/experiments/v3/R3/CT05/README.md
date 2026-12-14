# CT05 — Qualification consolidée des destinations V3

Statut : qualification artistique R3 validée par l'utilisateur ; qualification fonctionnelle Chromium NAV-R2.1 réussie ; sauvegarde préparée, publication binaire pérenne à vérifier séparément. Périmètre expérimental uniquement.

## Références immuables
- Ressources CT04-R3 : 92ef748f5620209e3653b18db0e4b49ca7e12134 (454 tuiles).
- Géométrie officielle SHA-256 : 0561d03b71b1e15e033c6681d7b81a734366f739023a37286a6ed3bd2d0698cf.
- Masque UHD SHA-256 : e70d70eef1a15f4d358a10e85628efba5df44135808ccdd7e7dd8eca2f9b189b.
- R3 Pillow : commit 05d62048c362a27df5bec77268b3b50972faf2f9, CI 49337447040, artefact 16782675097, SHA-256 41ce4910ec83820b7fbcfea17a7fa523b22d8fe74655a8b55ec4d2153d18a700, 97 fichiers, 96 empreintes internes conformes.
- Prototype NAV-R2.1 : fba44d679877bc58755106949fdb6827e41a5fe7.
- Workflow : d5d64f75c67ac459c0bfeb168036b799a76ada15, CI 49344255629, artefact 16785762603, SHA-256 5a202148b84b100033de44543e0db2062f3a947b8967e105b9fdb111bf9a9046, 23 fichiers.

## Verdict
CT05.1–CT05.7 : qualification dans le périmètre statique et artistique validé. 340 destinations (50 M, 214 V, 76 P), 1360 transformations, 340 ancrages terrestres au masque officiel, 13 côtiers, 12 régions. R3 : 337 destinations uniques visibles dans les vues régionales, 52 preuves de détail, 0 construction tronquée affichée et 0 collision selon seuil alpha 16. Les trois cas BB-D0074, BB-D0101, BB-D0296 sont localisables dans Chromium.

NAV-01 : 908/908 décodages. NAV-02 : 680/680 localisations. NAV-03 : 6/6 cas résiduels. NAV-04 : 24/24 cadrages régionaux. NAV-05 : quatre niveaux par viewport. NAV-06/07/08 : déplacement souris, clavier et zoom réussis sur les deux configurations. NAV-09 : un groupe et une localisation catalogue testés par configuration ; 23 catalogues non vides vérifiés (74+350 occurrences). NAV-10 : aucune collision significative selon le masque échantillonné, aucune collision des badges selon DOM. NAV-11 : aucun marqueur tronqué détecté. NAV-12 : aucune erreur JS. NAV-13 : 680/680 ancrages DOM individuels conformes à 0,5 px CSS par axe, maxima 0,015020718 et 0,015366022 px.

Transitions : Z-1 vers Z1, 18 et 24 échantillons, fondu observé sur les deux configurations. Rendu JS : ordinateur médiane 23,6 ms, p95 52,7 ms, max 1496,2 ms ; mobile simulé médiane 14,1 ms, p95 40,6 ms, max 1046,5 ms. Aucun budget de performance de production déclaré satisfait.

## Réserves et suite
CT09 : profiler les pics de rendu, mesurer cache froid/chaud et présentation GPU, qualifier toutes les transitions, appareils réels, gestes tactiles, autres navigateurs et technologies d'assistance. Le masque officiel ne garantit pas les eaux intérieures ni l'emprise intégrale des bâtiments. Les ombres sont hors test de collision. Les catalogues sont exhaustifs pour les vues testées, mais chaque chemin de groupe n'a pas été cliqué. La fidélité pixel à pixel Pillow/CSS n'est pas revendiquée. Licences des poids de super-résolution à qualifier avant production. Aucun changement de main ni Jira.

## Sauvegarde CT05.8
Destination proposée : lab/world/experiments/v3/R3/CT05/ ; sous-dossiers artistic/, browser/, provenance/. Conserver les archives originales et preuves, empreintes SHA-256, manifeste et sources du prototype/workflow. Vérifier la copie pérenne contre ces empreintes avant de déclarer CT05.8 clôturée. Les ressources CT04 et B04 demeurent référencées, non dupliquées. Les artefacts GitHub temporaires expirent le 21 décembre 2026.
