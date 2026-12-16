# Checkpoint BMAD — GEN-PERF clôturé / reprise INT

2026-12-16 — Amelia — spike/player-generation.
Moteur gelé : 66ae72d79fa0bf6c0687256e37168910379a302a. Dossier : [qualification GEN-PERF](qualification-gen-perf.md).
1449/1449 prévisualisations acquises, 20/20 mesures PERF08, 100 joueurs en 4,5414 s médian. Clôture limitée au périmètre mesuré, réserves acceptées. Ne pas rejouer les campagnes.

## Reprise INT01–06
- INT01 : cadrage documentaire antérieur validé ; préconditions opérationnelles à revérifier (têtes main/GEN, ancêtres POR01–06, divergence, chemins en conflit, état local et ressources). Les anciens SHA et chiffres de divergence ne sont pas des preuves actuelles.
- INT02 : préparer une branche d'intégration isolée issue de main, fusion conservant l'historique GEN, sans fusion séparée des POR déjà ancêtres. Non commencé ; aucune branche créée dans cette clôture.
- INT03 : vérifier ressources, World Map, archives, références, build et intégrité des chemins.
- INT04 : tests ciblés sur frontières d'intégration uniquement ; réutiliser R2, EXT et PERF.
- INT05 : recette Windows réelle avant fusion finale ; préserver installation portable, joueurs et PostgreSQL. Migration réelle distincte déjà rapportée réussie sur PC ; ne pas la rejouer automatiquement. Restauration des sauvegardes non démontrée.
- INT06 : préparer PR et dossier de décision ; fusion main uniquement après autorisation explicite.

## Arbitrages INT-A01–06 conservés
Data Studio admin indépendant des futurs services de jeu ; R25-04 et R25-08-M ouverts ; POR06 non globalement clôturé ; migration réelle séparément autorisée ; recette Windows préalable ; réutilisation des preuves. Préserver R25-08-D-DEP, D150/CA120 partiels, GAP12, GAP28, POR07/POR08 suspendus et les six réserves UX. Les dix risques et quinze critères INT antérieurs restent applicables ; leurs formulations originales devront être reprises à INT01, pas reconstituées ici.

## Prochaine action
Amelia : reprendre exclusivement INT01 opérationnel en lecture seule, vérifier les préconditions actuelles et consolider la transmission INT02. Aucun changement de branche, main, Jira, moteur ou données sans autorisation correspondante. Aucun autre agent ni workflow activé.

## INT01 opérationnel — vérification distante du 16 décembre 2026
Main : 92ef748f5620209e3653b18db0e4b49ca7e12134 ; GEN avant mise à jour documentaire : e6b664c2ccaf72908d3d165e2a542b01bfe84454. Ancêtre commun fba8ceed359c7ea8ba7bfdd59425cc43324cc34f. Divergence 344/7 avant ce commit.
Les six têtes distantes suivantes sont confirmées et chacune est ancêtre de GEN (behind=0) :
- spike/por01-portrait-contract : e1acfa2c1a36b76682f2c2067e16ef84ca29457b
- spike/por02-portrait-generator : b98a41a10d1e19dd56680214887f5e4e51e34836
- spike/por03-portrait-composition : 72dad122578e58fe79f07b2128a33d131f312c30
- spike/por04-portrait-cache : 359b4ca5f008c1fea90bd542ad6c57ff4fe1c660
- spike/por05-portrait-api : 75e8943c359aaa38c4aabccb4b270c739af8c7db
- spike/por06-data-studio : 48dfec72b8193c2b46c9c5383707b3c02a7fa389
Comparaison exhaustive des arbres non tronqués (5584/6095/5955 entrées base/main/GEN), chemins non-arbres comparés par mode et SHA : 497 changements main, 369 GEN, intersection vide. Pas de simulation de merge ; risques de renommage, collision de casse Windows, fichier/répertoire et interactions fonctionnelles non exclus.
### Registre de reprise (synthèse de travail, non substitution aux originaux)
Les dix risques et quinze critères historiques restent validés mais leurs formulations originales ne sont pas disponibles dans le contexte exploitable ; aucun nouvel identifiant normatif ni homologation inventés. Points de vigilance à rapprocher du registre original : divergence, dépendances, conflits de chemins, World Map, archives graphiques, référentiels/build, runtime portable, PostgreSQL, non-régression fonctionnelle, réserves et gouvernance. Contrôles de reprise : têtes, base, ascendance, intersection, fusion isolée, historique, ressources, archives, World Map, références, build, tests ciblés, recette Windows, préservation données, PR et autorisation. Cette liste est une synthèse non normative.
Six arbitrages INT-A01–06 inchangés (voir ci-dessus). GEN-PERF gelé, 1449 admissions et 20 mesures préservées, réserves inchangées.
### Décision
INT01 distant vérifié ; INT01 global partiel : retrouver le registre original 10 risques/15 critères et vérifier état local Windows (sans manipulation destructive). INT02 non commencé. Aucun rejeu, aucune fusion, aucun changement de main/Jira/moteur. Ce checkpoint ajoute un seul commit documentaire à GEN ; divergence attendue 345/7 après publication si main inchangé.

## Complément INT01 — diagnostic local préparé
Recherche ciblée dans les fichiers du projet : ancien diagnostic Windows du 16 décembre 11h49 retrouvé, antérieur au runtime portable et aux optimisations ; registre original des dix risques et quinze critères non retrouvé. Ne pas substituer la synthèse aux originaux. Les validations antérieures restent acquises.
Script autonome Test-BB-INT01.ps1 fourni dans la conversation : inventaire Git (y compris GitHub Desktop), protections ignore, versions Node/Python portable/PostgreSQL, composants, ACL, profils. Aucun téléchargement, migration, démarrage/arrêt serveur, changement de branche ou rejeu. Rapport CSV sur Bureau uniquement. Relecture statique, pas d'exécution PowerShell Windows dans cet environnement. Résultat local attendu ; aucune conformité locale présumée.
Transmission INT02 préparée mais non autorisée : après examen du CSV et récupération du registre original, reprendre la fusion isolée depuis main vérifié, conserver l'historique et les six dépendances POR, sans toucher au moteur, aux données locales, à main ni Jira. Vérifications distantes précédentes réutilisées, pas de rejeu. INT01 reste partiel.

## Clôture technique INT01 — validation propriétaire du 16 décembre 2026
Les deux CSV originaux ont été relus et rapprochés sans nouveau diagnostic.
- BB-INT01-20261216T150541205.csv : SHA256 fc79bdba2573a1cd35135d61f7efc348883f6504645bdbe9f384651220ce1833. Branche locale spike/player-generation, HEAD 66ae72d79fa0bf6c0687256e37168910379a302a. Node 24.21.0, Python portable 3.12.10 AMD64, Pillow 11.3.0, NumPy 2.2.6, SciPy 1.15.3 ; PostgreSQL 18.7, cluster 18, pg_dump/pg_restore présents, 16 profils. python/, pgsql/, node_modules/, .bb-portrait-runtime/ ignorés. ACL observées : accès complet au propriétaire seul dans les DACL relevées pour pgdata, config et credentials.json ; pas de qualification exhaustive des droits effectifs. Dossier PERF absent localement car commit documentaire ultérieur. Deux scripts non suivis. SQL non rejoué.
- BB-INT01-LFCRLF-20261216T150918011.csv : SHA256 0720e7540ecdda7d3e688407ec01b4d69ed31baeda68d8586f3512c827d9e35c. 264 lignes, 264 chemins uniques, ensemble exactement égal aux 264 chemins suivis modifiés du premier CSV. 264 IDENTICAL, tailles et SHA256 local/référence égaux pour chaque ligne ; 0 LF_CRLF_ONLY, 0 CONTENT_DIFFERENT, 0 MISSING, 0 ERROR. Référence et HEAD local 66ae72d79fa0bf6c0687256e37168910379a302a. Le signalement Git reste inexpliqué ; ne pas nettoyer ni normaliser. Preuves originales conservées dans la conversation, empreintes et synthèse publiées ici ; pas de publication des CSV bruts contenant des données locales.
Décision propriétaire : 264 fichiers strictement identiques validés ; INT01 technique clôturé sur périmètre contrôlé. Pas de nouvelle recette ni de garantie de fusion.
### Dernière réserve documentaire
Recherche ciblée dans les fichiers du projet et textes locaux : aucune formulation originale intégrale des dix risques et quinze critères retrouvée. La synthèse du checkpoint reste non normative ; six arbitrages préservés. Réserve ouverte jusqu'à récupération du registre ou acceptation explicite de la synthèse comme référence de reprise. Aucun identifiant ou texte original inventé.
### Transmission INT02 prête, conditionnelle
Après levée explicite de la réserve documentaire : vérifier uniquement que les têtes n'ont pas changé depuis le dernier contrôle ; créer une branche d'intégration isolée depuis main 92ef748f5620209e3653b18db0e4b49ca7e12134 si toujours courant, intégrer GEN en conservant l'historique, sans fusion séparée POR01–06. Ne pas changer la branche locale du propriétaire ; préserver les runtimes et joueurs. Arrêter en cas de conflit ou écart non autorisé ; préparer preuves pour INT03. Aucune fusion main, aucun Jira, aucun moteur modifié. INT02 non commencé. 1449 admissions et 20 mesures PERF08 conservées, réserves historiques inchangées.
