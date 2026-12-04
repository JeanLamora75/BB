# Test de reprise indépendant — tatouage BB-GFX V2

Statut : protocole proposé, non exécuté. À réaliser après validation et intégration des corrections sur main.

## Message à transmettre dans une nouvelle conversation

Activer Sally uniquement, sans workflow automatique ni historique. Lire docs/BB-GFX-V2-REFERENCE.md sur main et les règles BB-GFX-10 à 16 dans le protocole normatif. Produire un seul candidat de tatouage M sur le front humain masculin, avec gabarit original, yeux, nez, bouche et cheveux existants. Ne jamais utiliser V1 ni une génération IA comme assemblage. Respecter toutes les autres règles applicables. Avant production, déclarer moteur, SHA source, manifeste, catalogue, disponibilité du déclenchement et du transfert binaire. Demander l'autorisation avant toute écriture sur main ou publication de preuves ; arrêter si un prérequis manque.

## Exécution et preuves

1. Vérifier la référence V2 et les ressources au commit choisi ; créer uniquement le candidat et les contrats nécessaires après autorisation. Ne pas présumer que la famille tatouage est certifiée.
2. Utiliser la CLI V2 dans un checkout ou le workflow bb-clean-06-publication.yml sur main via la commande autorisée (manifest, catalogue) ou manuellement (source_commit, manifest, catalogue). Ne pas lancer un ancien workflow V1.
3. Récupérer uniquement l'artefact binaire nécessaire, vérifier CRC et SHA-256, afficher le vrai calque et les assemblages Pillow. Ne jamais renvoyer les chaînes Base64 dans le contexte textuel.
4. Fournir un résumé compact : moteur, commit, run, manifeste, catalogue, empreintes, états des règles 10 à 16, autres règles applicables, technique, artistique, compatibilité, publication, blocages et prochaine action. Attendre la validation humaine.
5. Mesurer appels, volumes textuels observables, images exposées et nombre d'échanges avant interruption ; distinguer mesures et estimations. Continuer avec des échanges successifs sur le même candidat ; comparer au symptôme initial de deux à trois échanges. Une conversation sans interruption ne garantit pas la résolution universelle.

Critères : V2 démontrée, aucune substitution V1/IA, aucun Base64 textuel, véritable assemblage visible, validation humaine séparée, aucune saturation pendant le scénario effectivement testé. En cas d'échec, noter l'étape exacte et le dernier outil utilisé ; ne pas prétendre avoir prouvé la cause interne de ChatGPT.

## Orchestration depuis ChatGPT

Depuis ChatGPT, ne pas tenter une connexion réseau GitHub dans Python. Après autorisation, publier sur main les ressources et contrats nécessaires puis modifier via le connecteur `scripts/portraits/v2/certification/bb8-clean-request.json` avec exactement `manifest` et `catalogue` (chemins V2 distincts, identifiant de production inédit). Relever le SHA du commit de commande, chercher son run push nominal, vérifier la conclusion, récupérer uniquement `bb8-candidate-<run_id>` via le téléchargement binaire du connecteur et ouvrir le ZIP matérialisé avec Pillow. En cas d'échec ou de commande déjà publiée, inspecter le run et les preuves ; ne pas relancer aveuglément. Aucun Base64 dans le contexte.

Une seule commande à la fois : vérifier la fin du run nominal précédent avant tout nouveau dépôt. GitHub Actions sérialise les productions mais peut annuler une exécution en attente si une troisième commande arrive ; inspecter les runs annulés. Les deux commits de preuve et de reprise sont publiés ensemble en une seule mise à jour distante, sans force-push. En cas d'échec, vérifier l'état distant avant toute relance.
