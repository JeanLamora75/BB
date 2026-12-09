# WM-DA04 — intégration réelle des panneaux PAN01–PAN04

- Source : 1940dda4abbc0aee252e8f734646c2705752bf14 ; branche spike/world-map-wm-da04-ui.
- Références D93 : PNG immuables dans assets/world/ornaments, CSS et HTML dans lab/world, serveur dans scripts/world/runtime, tests dans tests.
- PAN01 : panneau latéral des vues monde, région, destination, défi (utilisation élargie proposée à la validation).
- PAN02 : informations contextuelles, région sans destination, équipes disponibles/absentes, défi accepté. Messages et noms existants préservés.
- PAN03 : titre World Lab et titre de la vue ; PAN04 : niveau de navigation et zoom. Les libellés restent de vrais textes HTML.
- Découpage CSS en neuf zones, sans modification de pixels ni duplication de PNG. Fond uni de secours, contraste du texte sombre, couleurs forcées, titres et notes multilignes.
- Mobile : le panneau suit la carte dans le défilement de la page, pour éviter une zone de liste trop petite. Desktop : défilement interne existant conservé.
- Serveur portable : liste d'autorisation étendue à quatre PNG explicitement nommés. Les autres ornements et textures ne deviennent pas accessibles.
- Boutons, identifiants, focus, événements, carte, géométrie, progression et simulation inchangés. Aucun changement dans main ni Jira.
- Les quatre panneaux sont déjà validés artistiquement en tant qu'assets ; la nouvelle disposition, les proportions, le rendu des bords et les contrastes réels restent à valider en navigateur. Aucune nouvelle composition BB-GFX V2.
- Recette : node --test tests/world-wm-da04-ui.test.mjs ; puis Test-BB-World-Lab-Portable.bat. Vérifier S01/S05/S07/S09, Monde/Région/Destination/Défi/Retour, liste longue, région vide, clavier, écran étroit, couleurs forcées, assets indisponibles. Le test Node couvre les fichiers et le serveur, pas le parcours visuel complet. 
