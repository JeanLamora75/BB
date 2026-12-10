# BB Data Studio — Transmission unique à Amelia : images d'items et sponsors enrichis
Winston / Architecte BMAD — 10 décembre 2026 — Spike.
Statut : DS-SP02 V2 amendée et DS-IMG02 V2 validées et clôturées. Transmission documentaire uniquement. Aucune réalisation autorisée par le présent commit.

## 1. Entrées minimales et ordre de préséance
- [DS-IMG02 V2 clôturée — architecture et matrice images](DS-IMG02-architecture.md).
- [DS-SP02 V2 amendée — architecture et matrice sponsors](https://github.com/JeanLamora75/BB/blob/aa2b6beb55ccad8b3f757080b5ae259c26c09710/_bmad-output/planning-artifacts/architecture/spike-data-studio-sponsors/DS-SP02-architecture.md).
- [DS-IMG01 V2 — cadrage fonctionnel](../../product/spike-data-studio-images/DS-IMG01-cadrage-fonctionnel.md).
- [DS-SP01 V2 — cadrage fonctionnel](https://github.com/JeanLamora75/BB/blob/aa2b6beb55ccad8b3f757080b5ae259c26c09710/_bmad-output/planning-artifacts/product/spike-data-studio-sponsors/DS-SP01-cadrage-fonctionnel.md).
- [DS-FIX02 — protection des données](https://github.com/JeanLamora75/BB/blob/689abd2db77041946f192c7fff8824333270661d/docs/data-studio/DS-FIX02-protection-donnees.md) : vérifier la version courante sur la base de réalisation avant toute opération.
Lire d'abord les deux architectures et ce dossier ; consulter les cadrages uniquement pour les CA et règles nécessaires à l'étape. Les amendements V2 les plus récents prévalent sur les mentions historiques de catalogue graphique (y compris DS-SP-D08), secteurs/sous-secteurs, et anciennes propositions de champs. Aucun besoin de recharger les autres checkpoints BMAD. Les références relatives pointent vers les documents du même commit que ce dossier ; les références sponsors sont figées sur le commit ci-dessus.

## 2. Contrat non négociable
- 0 nouvelle table ; inventaire 11 tables métier bb / 22 bb_test à la base auditée. Si main a évolué, vérifier l'écart et ne pas supprimer de table existante.
- 7 colonnes TEXT NULL : items.icon_file, items.illustration_file ; sponsors.description_key, slogan_key, logo_file, origin_destination_id, reach. CHECK reach : local/territorial/regional/interregional/global ; code et relations existants inchangés. Ni logo_asset_code ni catalogue graphique SQL, ni secteurs/sous-secteurs.
- Nom de fichier seul ; racines assets/items/ et assets/sponsors/, plates ; PNG/WebP statiques, alpha, limites validées 5 Mio, 2048 px par côté, 4 194 304 pixels ; conventions recommandées <code>_icon.webp / <code>_illustration.webp / <code>_logo.webp, choix non lié au code. Liste/aperçu sûrs, fichier partagé autorisé, fallback et signalement, aucune gestion physique depuis Data Studio. Une image absente ne bloque pas la mécanique.
- Nom/description/slogan traduits via JSON existants, origine par identifiant exact du catalogue World Map en lecture seule, rayonnement descriptif. Objectifs, paliers, récompenses, résolutions, effets, prix, consommation et équipement inchangés. Duplication sans copier objectifs.
- CSV items : code;name_key;kind;resolution_code;price;icon_file;illustration_file. CSV sponsors : code;name_key;description_key;slogan_key;logo_file;origin_destination_id;reach. Préserver champs absents des en-têtes historiques ; vide optionnel dans format complet = dissociation explicite ; aperçu/empreinte/transaction selon contrat existant. Pas de binaire ni CSV graphique autonome.
- Labs historiques autonomes. Aucun nouveau moteur, framework, production graphique, import massif de ressources, économie ou interface joueur.

## 3. Branche et réalisation progressive
Base auditée main : 689abd2db77041946f192c7fff8824333270661d. Les branches documentaires sont des sources de spécifications, non des bases de code. Après autorisation, créer une branche dédiée issue du main distant actualisé (nom proposé spike/data-studio-sponsors-images). Ne pas fusionner les branches documentaires pour récupérer leur code ancien. Conserver les liens immuables des entrées dans le rapport de réalisation. Aucun changement de main ou Jira.
|Lot|Travail|Sortie attendue|
|---|---|---|
|DS-SP03.1 + DS-IMG03.1|Audit ciblé base actuelle, migration coordonnée 7 colonnes, schema/bootstrap/prepare, droits et contraintes ; qualification sur base isolée et copie restaurée si disponible|Preuves installation neuve/upgrade/rejeu/rollback, inventaires et empreintes avant/après ; signaler manque d'accès local|
|DS-SP03.2 + DS-IMG03.2|Enrichir CRUD sponsor, origine World Map, sélection des fichiers et aperçus sûrs, fallback dans fiches items/sponsors|Tests service/API/UI, références indisponibles préservées, aucune incidence mécanique|
|DS-SP03.3 + DS-IMG03.3 + DS-SP03.4|Localisation, duplication, CSV métier anciens et nouveaux, mêmes exports global/filtré/modèle|Roundtrip, conflits, erreurs, rollback et non-effacement legacy|
|DS-SP04 + DS-IMG04|Qualification commune et synthèse des preuves|12 CA images + 14 CA sponsors = 26 actifs ; non-régression, persistance, preuves de sécurité et restauration|
Ne pas créer un document par lot ni réinventer l'architecture. Une synthèse de qualification suffit, avec résultats et liens vers preuves. Les critères sponsors CA05/06 annulés ne sont pas comptés. Un échec ou test non exécuté ne vaut pas réussite.

## 4. Protection et autorisations
La première intervention est strictement limitée au lot migration coordonnée en environnement isolé, après autorisation de réalisation. Aucune migration sur les données locales réelles sans Go explicite distinct et preuves de sauvegarde froide/restauration selon DS-FIX02 (pgsql, locales, config, images locales présentes ; empreintes SHA256). Ne jamais déclencher le lanceur sur la base réelle avec un schéma susceptible d'être migré automatiquement avant ce Go. Ne pas inventer une preuve de restauration si le poste utilisateur est inaccessible. Respecter les transactions séparées bb/bb_test, bloquer lancement sur état partiellement migré et conserver les données existantes. Utiliser uniquement des fixtures temporaires hors données utilisateur pour les essais. Pas de DROP/TRUNCATE ni UPDATE des anciennes lignes métier pour la migration. Ne pas lancer le lot suivant si les prérequis sont non conformes ; remonter l'écart et la preuve manquante. Les lots suivants ne nécessitent pas de micro-validation si autorisés et critères satisfaits ; fusion ou migration réelle requièrent leurs autorisations propres.

## 5. Prompt minimal à copier dans une nouvelle conversation
Active Amelia, agent Développeur BMAD v6.12.4 du projet BB.

Lis uniquement le dossier DS-IMG-SP-transmission-amelia.md sur la branche spike/data-studio-images, dans _bmad-output/planning-artifacts/architecture/spike-data-studio-images/, puis les entrées nécessaires indiquées dans ce dossier. DS-IMG02 V2 et DS-SP02 V2 amendée sont validées et clôturées.

Je t'autorise à commencer exclusivement DS-SP03.1 + DS-IMG03.1 : migration additive coordonnée de sept colonnes facultatives, aucune nouvelle table, sur une branche dédiée issue de main à jour. Qualifie sur environnement isolé ; respecte DS-FIX02. Ne lance aucune migration sur les données locales réelles sans preuve de sauvegarde/restauration et mon Go explicite. Préserve toutes les données et les Labs. Aucune modification de main ou Jira. Aucun moteur économique ni production graphique. Présente les preuves et les éventuels blocages à la fin de ce premier lot, sans commencer le suivant.

## 6. État de transmission
Dossier prêt. Aucun code, fichier image, répertoire runtime, base, test ni migration modifiés ou exécutés par Winston. Les conventions techniques et les architectures sont validées ; leur implémentation et la qualification des 26 CA restent à réaliser. Le nom de branche de réalisation est une proposition.
