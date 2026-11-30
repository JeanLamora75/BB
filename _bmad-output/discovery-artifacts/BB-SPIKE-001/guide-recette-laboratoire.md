# BB Simulation Lab — Guide de recette Windows 11
## 1. Récupération
Dans GitHub Desktop, cloner JeanLamora75/BB si nécessaire, choisir Current Branch > study/bb-spike-001, puis Fetch origin / Pull origin. Repository > Show in Explorer. Ne pas utiliser main pour cette recette. Node.js >=22 et pnpm accessibles dans PATH ; aucun IDE, droit administrateur ni uv. Double-cliquer Test-BB-Lab.bat. Première installation éventuellement en ligne ; le script privilégie le cache pnpm, compile puis démarre http://127.0.0.1:3007 et tente d'ouvrir le navigateur. Si ouverture impossible, saisir cette adresse. Garder la fenêtre de commande ouverte. Si port occupé, fermer l'ancien serveur BB, relancer. En cas d'échec, transmettre le message exact, sans secret. 
## 2. Simulation
Humains H vs Orques O, A/B, graine 17, receveur équipe 1. Simuler, vérifier score, 390 cases, navigation début/fin/précédent/suivant, lecture/pause/vitesse, journal et stats. Exporter manifest.json, fingerprints.json et ui-timing.json. Relancer même configuration : empreintes identiques, durées potentiellement différentes. Essayer E et C. Les règles ne sont pas entièrement qualifiées.
## 3. Campagnes
Choisir HH, BA, 1 bloc, graine 20261130 : 8 matchs ; vérifier compteurs, export JSON/CSV et absence d'IC (moins de 5 blocs). Refaire avec 5 blocs : 40 matchs, IC descriptif si tous réussis. HH+OO+EE permet agrégat miroir. Annuler une campagne : conserver les résultats traités, autres manquants. Exporter avant fermeture. Pas de G5/G6.
## 4. Performances
Choisir H/O, A/A, graine 17, 1 échauffement, 2 mesures, 1 stabilité. Vérifier 4 matchs, N=2 dans percentiles, export JSON/CSV. Refaire B/B puis C/C mêmes paramètres : graphique comparatif. Résultats en mémoire de session, exporter avant rechargement. Volumes P06 10/100/50 par configuration uniquement si souhaité. Pas de qualification G7 sur PC. 
## 5. Hors ligne
Attendre « Ressources hors ligne activées ». Couper la connexion Internet (garder serveur local ouvert), recharger et répéter un petit match/benchmark. Ce contrôle ne prouve pas l'absence de serveur ; CI utilise émulation offline. Ne pas vider le cache. 
## 6. Compte rendu
Noter branche/commit, OS, navigateur/version, configuration/graine, résultat attendu/observé, captures et exports. Aucun test utilisateur n'est présumé effectué. Ne pas envoyer de données personnelles. Le laboratoire n'est pas le jeu final ; pas de gacha, progression persistante, ligue. 
## 7. Appareils physiques
P06 : appareils entrée/milieu/haut, modèle/OS/runtime, batterie/température/charge, même commit et mêmes graines, 10 échauffements +100 mesures +50 stabilité, froid séparé, mémoire/énergie selon instrumentation réelle. Les appareils et méthodes restent à identifier ; accès mobile au serveur loopback non prévu par le lanceur Windows. G7 NON EXECUTE. Ne pas exposer le serveur sur Internet.
