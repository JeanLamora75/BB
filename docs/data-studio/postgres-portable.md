# PostgreSQL portable — contrats techniques

Le spike utilise la distribution candidate EnterpriseDB Windows x64 18.7-3 fixée dans postgres-distribution.json. Le SHA-256 de la révision 18.7-3 correspond aux deux résultats PowerShell communiqués par l’utilisateur (archive locale et fichier officiel EnterpriseDB). Le nom original postgresql-18.7-3-windows-x64-binaries.zip est conservé. La révision 18.7-1 est obsolète. La qualification réelle du runtime reste ouverte. Aucun téléchargement ni redistribution dans ce lot.

Le module postgres-contract.mjs valide les paramètres figés et calcule les chemins sans créer de fichiers ni lancer de processus. Les chemins sont lexicaux : le contrôle des liens symboliques, jonctions Windows et permissions reste obligatoire avant toute écriture dans les lots suivants.

Le runtime .bb-data-studio-runtime/ est exclu de Git. Les archives, binaires, données pgdata, configuration, journaux, staging et recovery sont distincts. Aucune opération de réparation ne doit effacer pgdata. Le port 55433 est réservé par convention, non vérifié sur le poste cible. Les bases bb_spike et bb_spike_test sont distinctes par contrat, leur isolation SQL reste à réaliser.

Tests : node --test tests/data-studio/postgres-contract.test.mjs

Qualification locale de fichiers isolés sous Node 22.16.0 : 15 tests de contrats réussis, git check-ignore confirme les exclusions. Aucun PostgreSQL exécuté, aucun build historique exécuté, aucun critère runtime complet certifié. La vérification des licences tierces reste ouverte avant redistribution.

Référence technique SMN : https://github.com/JeanLamora75/SMN/blob/dd1743e825d138e999e8ab775482b8d9024bdd05/scripts/windows/postgres-archive.mjs
