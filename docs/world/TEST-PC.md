# BB World Lab — édition de test PC

Distribution de test compatible avec la racine BB, commit e5f8b5353a6b9838489a9a4d01c7126cf4211c1c. Runtime qualifié jusqu'au commit aa5a16cd43e29d39a58484819fed5794bf7d02da. Aucun moteur sportif réel, aucune progression persistante.

Nouveautés : cadrage décoratif complet au recentrage, cache WebP persistant vérifié, repli sans cadre, protection contre les demandes obsolètes et diagnostics. R3 conserve le fond régional pendant la consultation d'une destination et le défi, délègue les événements du panneau et retire explicitement les sources des images libérées. Fermer l'ancien serveur World Lab avant extraction. Ne pas remplacer les fichiers partagés de BB.

## Démarrage Windows
1. Extraire entièrement le ZIP à la racine du dossier BB (ou dans un dossier de test vide). Aucun fichier partagé de main n'est fourni.
2. Prérequis : Node.js 22 ou plus récent (https://nodejs.org/), et un navigateur moderne.
3. Double-cliquer sur Test-BB-World-Lab-Portable.bat. Autoriser uniquement le serveur local si nécessaire.
4. Si le navigateur ne s'ouvre pas, ouvrir http://127.0.0.1:3008/lab/world/index.html.
5. Pour arrêter, fermer la fenêtre de commande ou faire Ctrl+C.

Aucun npm install, Python, compte GitHub ou connexion réseau nécessaire pendant le test (si Node est installé).
Si le port est occupé, ouvrir un terminal dans ce dossier et exécuter :
node scripts/world/runtime/serve-pc.mjs 3009
Puis ouvrir http://127.0.0.1:3009/lab/world/index.html.

## Recette
- Joueur / Début : sélectionner Pacifique puis une destination ; tester une région verrouillée.
- Laboratoire / Intégral : visiter les 12 régions, dont les 3 sans destination ; vérifier Alaska et Hawaï.
- Zoom, déplacement, regroupement, retour, clavier, sélection d'une équipe et défi simulé.
- Comparer Économique / Standard / HD ; cadre facultatif (affichage complet au fit lorsque le budget mémoire le permet).
- Laboratoire / Destination verrouillée puis Sans équipe : vérifier les informations, sans contourner les règles.
- Noter les anomalies avec région, profil, zoom, scénario et capture.

- Recharger la page en ligne, revisiter une région et vérifier le cache ; le démarrage complet hors ligne n'est pas garanti.
- En cas d'anomalie, ouvrir la console du navigateur et saisir bbWorldDiagnostics() pour joindre les diagnostics.

Réserves : qualification tactile/accessibilité exhaustive, objectifs P95 et fluidité respectés sur Chromium émulé (50 destinations), confirmation longue Q31 sans biais de mesure en cours, mémoire GPU réelle, protection multi-onglets et transitions de version. Ceci n'est pas une release finale.
