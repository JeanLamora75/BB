# DS-DEV02.6 — Transactions et persistance

TR01–TR08 : gestionnaire transactionnel sur une connexion réservée, rollback et libération, contraintes CHECK/FK, concurrence stock et déduplication occurrence/contribution/paiement, fixtures DS05 et preuve de persistance après redémarrage. Banc dédié bb_test uniquement, garde d'identité du cluster et du rôle. Chaque essai crée un préfixe unique tr_ ; aucune purge automatique, aucun changement de schéma ni écriture de qualification dans bb. Les fixtures reprennent les quatre tables de résultats DS05 ; elles ne sont pas des règles finales.

Serveur actif : node scripts/data-studio/qualify-transactions.mjs. Après phase 1 OK, arrêter proprement le BAT puis le relancer. Exécuter la commande --verify imprimée par le banc. La phase 2 compare l'état durable et l'heure de démarrage du postmaster, sans réécriture. Les données de test restent dans bb_test.

Les requêtes du banc démontrent des primitives transactionnelles, pas les services métier définitifs : consommation sans effets dans le test stock, survenance forcée, règlement fictif à deux faits, talisman initial enregistré sans cycle complet d'équipement. Le moteur de résolution, les durées, le calcul des paliers, l'éligibilité, CSV, localisation et les 24 contrôles DS05 restent à réaliser. Le marqueur de redémarrage est stocké dans message_key de la notification de test uniquement, sans table supplémentaire. Les tests unitaires sont fournis, non exécutés côté agent ; banc PostgreSQL réel à exécuter sur Windows.

## Reprise après décision de séparation
Le banc reste exclusivement bb_test, dont les 22 tables et les définitions n'ont pas changé. Exécuter apply-schema.mjs avant la phase 1 ; résultat cible 22 tables accessibles dans bb_test, 11 dans bb. Aucun changement de fixture ni du protocole TR01–TR08 nécessaire. Les preuves TR restent à obtenir.

## Clôture validée le 10 décembre 2026
Preuves Windows fournies : apply-schema.mjs confirme bb_test 22 tables, bb 11 tables, retrait des 11 tables de qualification vides. Essai tr_eb8fd9c152e2492fb5914af2ffe570a0 : TR08 fixtures OK, TR02 CHECK/FK OK, TR01/TR03/TR04 transaction/rollback OK, TR06 stock concurrent OK, TR05 occurrence/contribution/paiement uniques OK. Après redémarrage, --verify sur le même identifiant confirme TR07. TR01–TR08 validés par le porteur, DS-DEV02.6 clôturé. Les résultats portent sur les primitives du banc et non sur les 24 contrôles DS05. Aucun nouveau test unitaire exécuté pour cette clôture.
