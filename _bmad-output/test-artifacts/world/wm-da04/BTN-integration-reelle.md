# WM-DA04 — intégration réelle BTN01 / BTN02

Source immuable : dd0fa95946a4d04dbff2b9f8fd1a98a897dc094c. Branche : spike/world-map-wm-da04-ui. Périmètre exploratoire UI, sans nouvelle composition artistique ni certification BB-GFX V2.

- index.html charge wm-da04-runtime.css ; app.mjs attribue les familles au moment du rendu réel du panneau.
- Monde/Région : accessibles = BTN01, verrouillées = BTN02 (restent consultables par la logique existante, pas de changement métier).
- Destination : équipes = BTN01. Défi simulé : retour = BTN02. Aucun nouveau CTA ni progression inventée.
- Retour, recentrage, rechargement, réinitialisation et retour à toutes les destinations = BTN02. Flèches et zoom restent compacts (44 px), sans déformation des ornements. Les marqueurs cartographiques ne sont pas touchés.
- Les états CSS natifs conservent les boutons HTML, leurs identifiants, les libellés, le focus et la délégation des événements. Sélection visuelle uniquement pour un éventuel aria-pressed persistant ; aucune sélection persistante fictive ajoutée. Pas de JS du prototype dans l'écran réel.
- Le serveur portable expose exclusivement les 12 PNG BTN01/BTN02 et déclare image/png. Aucun ajout à la liste de cache du Lab partagé.
- PNG historiques inchangés. BTN02 normal validé, cinq nouveaux états en attente de validation artistique. Couleurs du texte désactivé BTN01 adaptées à la lisibilité, à contrôler en contexte. Les dimensions CSS sont une proposition ; étirement sur labels longs à valider visuellement. Les panneaux PAN01–PAN04 restent à intégrer.

Recette locale : `node --test tests/world-wm-da04-ui.test.mjs`, puis `Test-BB-World-Lab-Portable.bat`. Vérifier Monde, Région, Destination, Défi, Retour et destinations verrouillées ; scénarios S01, S05, S07, S09 ; clavier, survol, pression, mobile 360 px, texte long, zoom, absence de PNG et couleurs forcées. Le test Node vérifie le raccordement des sources et le serveur, pas le rendu navigateur. Aucune qualification navigateur déclarée dans ce commit.
