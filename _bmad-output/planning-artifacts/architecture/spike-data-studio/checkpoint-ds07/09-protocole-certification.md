# DS07 — Protocole de certification ciblée
10 décembre 2026 — Winston. 32 contrôles validés, à exécuter ou couvrir par preuves applicables durant DS-INT. Aucun contrôle exécuté à cette étape. Source et périmètre : [manifeste](08-manifeste-integration.md).

| ID | Contrôle / critère d'acceptation | État initial |
|---|---|---|
| C01.1 | HEAD main : SHA identifié avant intervention. | À certifier |
| C01.2 | Référence spike : SHA source immuable confirmé ; HEAD documentaire distingué. | À certifier |
| C01.3 | Ancêtre commun : divergence examinée, pas de collision non maîtrisée. | À certifier |
| C01.4 | Candidate issue de main, origine et historique conformes, aucun des 65 commits importé. | À certifier |
| C01.5 | Identité individuelle des 118 blobs/modes et absence d'écarts ; périmètre ajusté uniquement après autorisation. | À certifier |
| C02.1 | Arborescence DS06 respectée. | À certifier |
| C02.2 | package.json : commandes/dépendances historiques préservées, seuls ajouts autorisés. | À certifier |
| C02.3 | pnpm-lock.yaml : écarts limités aux dépendances pg autorisées. | À certifier |
| C02.4 | .gitignore : exclusions historiques préservées et ajouts DS. | À certifier |
| C02.5 | Labs : aucun changement direct imprévu. | À certifier |
| C02.6 | W05, WL02, WL03, géographie maître et branches parallèles : intégrité des chemins/objets protégés. | À certifier |
| C03.1 | Aucun fichier sensible suivi dans le différentiel. | À certifier |
| C03.2 | Contrôle de secrets sur historique source concerné (65 commits) et tous commits candidats ; aucune valeur sensible dans les preuves. | À certifier |
| C03.3 | Aucun runtime/cluster/donnée PostgreSQL/ZIP/binaire/sauvegarde ajouté. | À certifier |
| C03.4 | Serveur et base réservés aux accès locaux prévus ; contrôle de configuration et preuve applicable. | À certifier |
| C03.5 | Build navigateur sans secret ni composant backend incorporé. | À certifier |
| C04.1 | Identité des bases bb et bb_test et des rôles vérifiée. | À certifier |
| C04.2 | Sauvegardes séparées disponibles hors Git, état sans écritures concurrentes. | À certifier |
| C04.3 | Restaurabilité démontrée dans environnement isolé, jamais sur bases existantes. | À certifier |
| C04.4 | Schéma conforme ; pas de migration inattendue/destructive. | À certifier |
| C04.5 | Catalogues JSON et modifications locales sauvegardés séparément. | À certifier |
| C04.6 | Intégrité des données : inventaires, comptages et empreintes pertinentes avant/après ; aucune mutation non autorisée. | À certifier |
| C05.1 | Cohérence lockfile ; installation verrouillée seulement si justifiée. | À certifier |
| C05.2 | Compilation TypeScript : preuve acquise ou contrôle conditionnel. | À certifier |
| C05.3 | Build historique : preuve acquise ou contrôle conditionnel. | À certifier |
| C05.4 | Tests historiques : preuve acquise ou tests ciblés si changement. | À certifier |
| C05.5 | Démarrages légers des trois Labs, autonomie sans PostgreSQL (selon environnement habituel). | À certifier |
| C05.6 | Démarrage Data Studio candidat, identité et accès lecture ; pas de fixture ou qualification automatique. | À certifier |
| C06.1 | Commit final main identifié et traçable. | À certifier |
| C06.2 | Arbre final conforme à la candidate certifiée. | À certifier |
| C06.3 | Préservation historique sans écart imprévu. | À certifier |
| C06.4 | Dossier final : preuves, réserves et décision de clôture. | À certifier |

## Processus I01–I08 et portes
I01 certifier références ; I02 sécuriser données locales ; I03 préparer candidate depuis main ; I04 certifier périmètre ; I05 contrôles ciblés ; I06 décision Go/No-Go ; I07 intégration effective ; I08 certification finale.
G01 : autorisation distincte de préparer candidate, références certifiées ; G02 : candidate certifiée (périmètre, sécurité, persistance, compatibilité) ; G03 : autorisation explicite de modifier main après présentation des preuves ; G04 : clôture après certification de main et acceptation des réserves. Aucune porte n'autorise automatiquement la suivante.

## Adaptation au spike et au transfert sélectif
118/118 fichiers retenus identiques au SHA source, 115 ajouts, 3 modifications historiques autorisées, zéro suppression historique, zéro exclusion transférée, zéro changement direct Labs/géographie, zéro fichier sensible. Aucun des 65 commits du spike importé. Le SHA source ne change pas avec les nouveaux documents DS07. Comparer les modes et blobs, pas uniquement les noms. Aucun ajout documentaire supplémentaire à la candidate sans autorisation.
Reprendre 24/24 DS05, 304/304 historiques, 53/53 groupes, 8/8 R05, compilation/build/cache, 3 Labs et Data Studio opérationnel localement, sans addition de populations. Pas de rejeu général. Si environnement/dépendances changent : contrôle ciblé ; si fichiers partagés changent : compilation/build/tests concernés ; si fonctions ou SQL changent : suspendre et réévaluer, autorisation distincte de développement. Les exclusions de documentation et deux scripts R05 exigent une vérification statique des dépendances, pas un rejeu automatique. Aucune exécution de bancs sur bb. Les preuves existantes ne couvrent pas les sauvegardes restaurables ni un scan de secrets exhaustif.

## Poste utilisateur
Uniquement GitHub Desktop pour Git : Fetch origin, sélectionner integration/data-studio, Pull si nécessaire, après sauvegardes et arrêt propre de Data Studio. Avant changement de branche, préserver les modifications locales JSON (pas de discard automatique), les bases, et vérifier Changes. Lancer le BAT habituel sur la candidate après certification et sécurisation ; observer données/laboratoire et démarrages légers historiques. Ne demander aucune commande git en terminal, aucun conflit manuel ni sélection de 118 fichiers. Les commandes Node/pnpm éventuelles ne sont utilisées que si justifiées et autorisées. Si doute sur identité du cluster, données ou sauvegardes, arrêter ; aucun reset ni restauration sur les bases réelles.

## Go / No-Go
GO seulement si contrôles obligatoires conformes ou couverts par preuve applicable, périmètre exact, aucun secret détecté par le contrôle défini, sauvegardes restaurables, aucune mutation métier ni régression bloquante, réserves acceptées et autorisation explicite. NO-GO : divergence non maîtrisée, changement historique imprévu, secret, sauvegarde non restaurable, risque de perte/mutation, régression, écart non approuvé, contrôle obligatoire sans preuve ou absence d'autorisation. La production n'est pas un critère du spike.
Matrice unique : ID, SHA/environnement, modalité (nouvelle vérification / preuve réutilisée / non applicable justifiée), résultat (conforme/non conforme/non applicable/à vérifier), référence de preuve, réserve et décision. Ne pas publier de valeurs sensibles ni sauvegardes.
Retour arrière : suspendre candidate avant fusion ; après intégration, commit d'annulation traçable, pas de force push ; bases et catalogues ont une procédure séparée.
