# WM-DA05.1 — écran Monde, composition candidate
Source : 6ff17850638c31009f2879da7e8094a1108ad969. Branche : spike/world-map-wm-da04-ui. Base visuelle : capture du porteur, écran Monde WM-DA04.
- En-tête compact Atlas du Monde ; monogramme BB en CSS/texte, proposition non homologuée.
- Mode reste accessible ; profil, cadre et rechargement masqués en joueur Monde, disponibles en Lab ; rechargement visible en cas de fond indisponible. Les avertissements demeurent affichés, le statut RUN nominal reste accessible aux lecteurs d'écran.
- R00 : 1448 × 1086 (4:3) dans le manifeste. La composition s'ajuste au format natif, sans modification de matrice ni agrandissement forcé ; recadrage avec cadre optionnel peut encore produire des marges. Écran étroit : une colonne.
- Liste compacte, compte de régions dérivé du scénario, icônes de cadenas/coche en CSS et état en texte. Accès direct conservé, y compris le message pour les régions verrouillées ; pas de CTA Explorer supplémentaire ni sélection en deux étapes. Pas de nouvelle logique de progression.
- Les autres vues conservent leurs composants WM-DA04 ; les lignes Monde s'appliquent également en mode Lab pour conserver le contrôle de liste. Pas de nouvelle création PNG, pas de modification des assets, ni intégration des candidats FRM01/HDR01/ICO01 etc. en catalogue.
- D93 : code lab/world, tests tests/, preuve _bmad-output/test-artifacts/world/wm-da05. Aucun changement de main ou Jira.
- Vérification prévue : node --test tests/world-wm-da04-ui.test.mjs tests/world-wm-da05-world.test.mjs puis parcours réel S01/S03/S05/S07/S09, contrôle desktop 1856×828 et mobile, mode, retour, clavier, chargement/échec RUN, cadres optionnels. Validation visuelle et qualification finale par le porteur restent ouvertes. 
