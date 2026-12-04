# BB Portrait Lab — atelier exploratoire local

Depuis un clone complet de main, installer Python 3.12 avec le lanceur Windows py, puis double-cliquer sur Test-BB-Portrait-Lab.bat. Le premier lancement installe les dépendances verrouillées dans un environnement virtuel dédié (Internet nécessaire pour pip). Le navigateur ouvre http://127.0.0.1:3017/. Fermer la console pour arrêter le serveur. Le simulateur de match reste indépendant.

Assemblage : gabarit PNG humain masculin original, yeux, sourcils, nez, bouche, tatouage facultatif, cheveux facultatifs. Aperçu Pillow 512 × 512 et export PNG. Génération aléatoire : 1 à 50 configurations distinctes, ouverture dans l'éditeur. Les fichiers PNG sont découverts dans les répertoires dédiés ; aucun asset n'est créé ou modifié.

Le laboratoire appelle le compositeur BB-GFX V2 standard-overlay / skin-overlay, mais n'exécute pas la chaîne de qualification nominale : les empreintes des ressources, matrices, ancrages, masques indépendants (hors tatouage), palettes, stratégies adaptatives et les 46 règles ne sont pas certifiés. Les calques directs sont exploratoires, y compris les coiffures ; aucune homologation, publication de preuve ou mutation Jira. Les combinaisons distinctes ne garantissent pas des pixels distincts. Les autres gabarits et familles nécessitent des adaptateurs spécifiques.

Tests : python -m unittest scripts.portraits.v2.tests.test_portrait_lab -v
