# DS-DEV02.6 — Transactions et persistance

TR01–TR08 : gestionnaire transactionnel sur une connexion réservée, rollback et libération, contraintes CHECK/FK, concurrence stock et déduplication occurrence/contribution/paiement, fixtures DS05 et preuve de persistance après redémarrage. Banc dédié bb_test uniquement, garde d'identité du cluster et du rôle. Chaque essai crée un préfixe unique tr_ ; aucune purge automatique, aucun changement de schéma ni écriture de qualification dans bb. Les fixtures reprennent les quatre tables de résultats DS05 ; elles ne sont pas des règles finales.

Serveur actif : node scripts/data-studio/qualify-transactions.mjs. Après phase 1 OK, arrêter proprement le BAT puis le relancer. Exécuter la commande --verify imprimée par le banc. La phase 2 compare l'état durable et l'heure de démarrage du postmaster, sans réécriture. Les données de test restent dans bb_test.

Les requêtes du banc démontrent des primitives transactionnelles, pas les services métier définitifs : consommation sans effets dans le test stock, survenance forcée, règlement fictif à deux faits, talisman initial enregistré sans cycle complet d'équipement. Le moteur de résolution, les durées, le calcul des paliers, l'éligibilité, CSV, localisation et les 24 contrôles DS05 restent à réaliser. Le marqueur de redémarrage est stocké dans message_key de la notification de test uniquement, sans table supplémentaire. Les tests unitaires sont fournis, non exécutés côté agent ; banc PostgreSQL réel à exécuter sur Windows.

## Reprise après décision de séparation
Le banc reste exclusivement bb_test, dont les 22 tables et les définitions n'ont pas changé. Exécuter apply-schema.mjs avant la phase 1 ; résultat cible 22 tables accessibles dans bb_test, 11 dans bb. Aucun changement de fixture ni du protocole TR01–TR08 nécessaire. Les preuves TR restent à obtenir.
