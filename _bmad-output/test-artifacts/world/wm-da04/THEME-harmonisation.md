# WM-DA04 — harmonisation de l'atlas médiéval

Source : 9755ed0382624bda7172d1f12e0cec9e0189486a. Branche : spike/world-map-wm-da04-ui. Périmètre exploratoire : habillage CSS uniquement, aucune nouvelle production graphique BB-GFX V2.

- Palette commune : fond #211a15, bois #3e3025, surfaces #30241b, laiton #c8a575, parchemin #dfc79c, encre #291d12 et ivoire #f2e4c9.
- Typographie : Georgia/Times New Roman pour les titres, police système pour les contrôles et textes. Aucune police externe ni dépendance réseau.
- Cadre de la carte : réemploi du PNG PAN01 par border-image sans fill ; aucune couche sur l'image de carte ou sa géométrie. La carte et ses marqueurs gardent leur apparence, leurs coordonnées et leurs règles.
- Barre supérieure, commandes du Lab, contrôle caméra, aide, statut, titres et panneaux partagent les mêmes couleurs et espacements. Focus visible sur fond sombre ou clair. États natifs conservés.
- Mobile : une colonne, commandes compactes de 44 px, cadre moins épais, listes et libellés multilignes. Couleurs forcées prévues ; pas d'animation supplémentaire.
- D93 : aucun déplacement de ressource ; seule la nouvelle feuille CSS dans lab/world est chargée par index.html. Aucun changement de app.mjs, serveur, cartes, simulation, PNG, main ou Jira.
- Les choix de palette, de proportions et de typographie sont proposés à la validation du porteur. Les assets PAN01–PAN04 restent validés individuellement ; les cinq états BTN02 restent à valider artistiquement. Aucun nouveau statut artistique ni certification runtime.
- Recette : node --test tests/world-wm-da04-ui.test.mjs puis Test-BB-World-Lab-Portable.bat. Vérifier l'ensemble des scénarios, navigation, mode Lab, focus, commandes compactes, textes longs, mobile et couleurs forcées. Le nouveau test Node vérifie le contrat CSS, le contraste des aplats de secours et la référence PAN01 ; il ne valide pas les contrastes réels sur textures.
