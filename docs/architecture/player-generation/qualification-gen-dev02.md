# GEN-DEV02 — Interface et persistance

Implémentation initiale publiée ; qualification CI attendue. GEN-DEV01 et ses huit groupes de tests préservés, aucune modification du moteur.

- Formulaire modal Data Studio, catalogue réel, postes compatibles, quantité, ratio et confirmation de l'arrondi ; prévisualisation des 42 valeurs hors horodatages.
- Routes POST locales protégées par le jeton administratif existant ; brouillon serveur unique en mémoire, annulation et nouveau tirage explicites.
- Reçu signé lié au lot, UUID et empreinte de 42 valeurs ; verrou consultatif PostgreSQL par lot, transaction atomique, vérification des lignes existantes sur répétition. Aucun changement de schéma.
- Limite : reçu signé avec secret de session ; après redémarrage, ancien reçu refusé, pas de récupération causale intersession. Les UUID empêchent la réinsertion du même lot ; la reprise d'un lot après redémarrage et modifications ultérieures des joueurs n'est pas démontrée. CA47 reste à qualifier précisément.
- Révision : destinations verrouillées pendant transaction, instantané des fichiers relu avant et après insertions. Modification externe des fichiers entre dernière lecture et COMMIT non exclue ; CA48 à qualifier avec cette limite.
- Aucun catalogue homologué, aucune persistance de candidat. CA37 et CA42 préservés.
- CI ciblée : PostgreSQL 18 et Chromium, CA01–08, CA43–49, CA20 et CA36. Fixtures géographiques SQL isolées ; rôle propriétaire de qualification, qualification des droits applicatifs réels restant à compléter. Aucun verdict technique avant exécution.
- GEN-DEV03/CA50 non commencés ; aucun rejeu historique, aucune modification main ou Jira.
