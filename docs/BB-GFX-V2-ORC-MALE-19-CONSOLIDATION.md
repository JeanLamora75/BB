# Orc Male V1 — décision de qualification et preuves persistantes

## Approbation du porteur
Le porteur du projet a confirmé définitivement les 19 PNG et les assemblages présentés par Sally. Cette décision n'est pas une affirmation de revue individuelle des 432 cas. Aucun nouveau contrôle artistique de rendus identiques n'est demandé.

## Preuves vérifiées sur GitHub
- Source immuable : 8dc9fd7bbec86d9a17545ec0a6ee2708ce5a8bc0.
- Exécution : https://github.com/JeanLamora75/BB/actions/runs/47378122860 (SUCCESS), commit e7093ad3e21ad36b01f44d84b7136be55f1ea7ab.
- 19 sources préservées, 62 empreintes d'import, 18 manifestes, 432 rendus identiques, 216 compositions T01 via compose_ornaments, 283 tests V2 réussis.
- Empreinte de la matrice RGBA triée : ae63b853d8049fa323ca2af5b725a7bf970b61a29afc2a3057652982ef227e24.
- Archive Actions 15862356603, 36629531 octets, SHA-256 annoncé par GitHub 7a772eba257cfa473caf1c1a845dd2b81e5b6b7af0d2b15338ea51b0808be3de. Expiration 2027-01-03. Téléchargement via connecteur réussi; relecture indépendante des octets non confirmée (environnement indisponible). Ne pas confondre avec une sauvegarde pérenne.
- Reproduction : python -m scripts.portraits.v2.orc_male_contract --root . --commit "$(git rev-parse HEAD)" --output /tmp/orc-contract (répertoire absent).
- T01 : racines anatomiques (222,275), (290,275) conservées ; contacts dérivés (221,270), (292,270), alpha 4 et 96. Contrat officiel primitif testé, manifeste générique non intégré.
- Masques indépendants : B01/B02/B03/B04/B06 passent le test d'opacité stricte. B05 : 652 pixels non opaques sur 827 dans le masque d'ouverture; compatibilité pilosité bloquée, sans modification de source. Les contours restent des candidats sémantiques. 

## Revue des 46 règles
PASS_SCOPE signifie preuve limitée au lot et à l'opération décrite, pas certification générale. APPROVAL signifie décision du porteur, non preuve rétroactive de procédure. DEFERRED signifie hors périmètre du lot actuel, à réexaminer lors de l'ajout du composant. OPEN signifie preuve manquante ou blocage; aucune dérogation implicite.

| Règle | Statut | Preuve / limite |
|---|---|---|
|01|PASS_SCOPE|Source originale et dérivée épinglées.|
|02|OPEN|Historique de génération initiale non intégralement audité.|
|03|OPEN|18 productions individuelles exécutées; historique initial multi-composants non régularisé.|
|04|APPROVAL|Validation artistique; identité des rendus après adaptation.|
|05|APPROVAL|Lot présenté accepté; historique complet non prouvé.|
|06|PASS_SCOPE|Gabarit préservé; dimensions contrôlées.|
|07|PASS_SCOPE|Comparaison RGBA et empreintes.|
|08|APPROVAL|Calques acceptés; extraction historique non auditée exhaustivement.|
|09|PASS_SCOPE|19 RGBA 512.|
|10|PASS_SCOPE|432 compositions Pillow.|
|11|APPROVAL|Assemblages présentés par Sally acceptés; pas de revue exhaustive revendiquée.|
|12|APPROVAL|Confirmation définitive du porteur.|
|13|PASS_SCOPE|Preuves CI Pillow.|
|14|OPEN|Pas de promotion de ressources bloquées.|
|15|OPEN|Provenance et pixels importés historiques à résoudre.|
|16|PASS_SCOPE|Rendus de qualification Pillow, non IA.|
|17|PASS_SCOPE|SHA original et immutabilité contrôlés.|
|18|OPEN|Localité RGBA démontrée; peau importée historique non exclue.|
|19|APPROVAL|Lot accepté; séquence historique non intégralement attestée.|
|20|PASS_SCOPE|Illustrations originales conservées; seuls masques dérivés calculés.|
|21|PASS_SCOPE|Identité RGBA après adaptation; extraction historique non attestée.|
|22|OPEN|Recalages historiques à documenter.|
|23|APPROVAL|Approbation artistique; preuve de contrôle natif historique incomplète.|
|24|PASS_SCOPE|Aucun changement des 432 rendus.|
|25|OPEN|Ressources catalogue candidates; compatibilité homologuée non déclarée.|
|26|DEFERRED|Aucune pilosité dans le lot.|
|27|PASS_SCOPE|Profil PNG versionné; racines T01 conservées.|
|28|OPEN|12 masques dérivés; catalogue et validation sémantique manquants; B05 non opaque.|
|29|DEFERRED|Recouvrements pilosité non introduits.|
|30|DEFERRED|Pilosité absente; B05 bloque son futur usage strict.|
|31|DEFERRED|Matrice pilosité non applicable au lot; 432 visages ne la remplacent pas.|
|32|PASS_SCOPE|Sources et pixels des rendus conservés.|
|33|PASS_SCOPE|Pas de déformation des composants à l'assemblage; partition T01 sans déplacement.|
|34|PASS_SCOPE|Adaptations calculées Pillow.|
|35|PASS_SCOPE|Approbation individuelle séparée de la compatibilité exhaustive.|
|36|DEFERRED|Sourcils absents.|
|37|DEFERRED|Sourcils absents.|
|38|DEFERRED|Sourcils absents.|
|39|DEFERRED|Sourcils absents.|
|40|DEFERRED|Sourcils absents.|
|41|DEFERRED|Adaptation sourcils absente.|
|42|PASS_SCOPE|ZIP CI créé et téléchargé.|
|43|OPEN|Archive intégrale durable avec sources et tous rendus non vérifiée.|
|44|PASS_SCOPE|Inventaire SHA import et preuves CI.|
|45|PASS_SCOPE|Sources publiées, CI et artefact présents sur GitHub.|
|46|OPEN|Sauvegarde pérenne non vérifiée.|

Décision : validation artistique acquise; homologation normative et livraison définitive ouvertes. Aucune fusion main ni mutation Jira.
