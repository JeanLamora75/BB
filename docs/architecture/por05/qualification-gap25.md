# GAP25 — Qualification ciblée

Statut OUVERT. Référentiel original inchangé. N01 et R26-01 à R26-05 restent clos. Aucun rejeu.

## Preuves réutilisées
- POR04 qualification.md et transmission-por05.md : CI 49383162089, commit code bef24db480acae79d63cece9527ac0cb88b376c3, C1–C6 ; limites maintenues, aucune homologation graphique.
- POR03 transmission-por04.md : CI 49341599851 / 49349845832 ; 38 PASS et deux dérogations propriétaire conservées.
- POR01/POR02 : preuves intégrées par les clôtures POR03/POR04 ; dossier direct POR02 qualification.md non trouvé sur la branche, références détaillées à retrouver par lecture ciblée ultérieure, pas de rejeu.
- POR05 CI 49390433706 : 30/30 Linux et Windows, journaux vérifiés. CI GAP26 réutilisées par ligne des matrices.

## Réserves ciblées
- R25-01 : HTTP réel trois endpoints, JSON, Content-Type, 304, confidentialité.
- R25-02 : 44 champs, preuve de schéma inchangé et lecture seule de l'adaptateur.
- R25-03 : validation native POR01, références historiques et absence de substitution à la frontière API.
- R25-04 : contextFor studio vide et réévaluation entre inspect/render ; contexte faisant autorité et snapshot cohérent.
- R25-05 : protections Node readCustom et frontière HTTP ; mutualisation POR04 et publication native réutilisées.
- R25-06 : valeurs WebP par défaut, profils réels HTTP autres que PNG128.
- R25-07 : inspect personnalisé renvoie systématiquement associated:false ; association immutable custom à corriger sans contourner l'autorisation.
- R25-08 : autorisations et confidentialité HTTP ; adapter jeu non intégré, règles métier non inventées.
- R25-09 : CA59/CA60 et D70, qualification finale et traçabilité ; sécurité D131–160/CA101–120 non déclarée close.

## Neuf exigences communes
D61/D63/D64 : partiels ; CA52 partiel. D65/D69 validés par réutilisation native et revue. D70/CA59/CA60 restent ouverts pour la clôture conjointe. Ne pas rouvrir GAP26.

Les validations matricielles sont une consolidation de preuves ciblées et de revue des composants, pas un rejeu sur le dernier HEAD. Les nouvelles campagnes ne traiteront que les écarts ci-dessus.

## R25-01 / R25-06 — qualification HTTP ciblée

Écart constaté : une exception non gérée du résolveur pouvait sortir du handler HTTP ; correction par réponse JSON 500 INTERNAL_ERROR sans détail interne, no-store et nosniff. 405 annonce GET. Aucun changement de POR04, des profils ou des politiques GAP26.

Nouvelle campagne : serveur HTTP loopback réel, fixture native POR04 préalimentée pour les 16 profils sur une configuration qualification, trois endpoints (courant, metadata, immuable procédural), dimensions/MIME, ETag SHA-256, cache, valeurs par défaut, profil rejeté, identifiant immuable inconnu, 304, confidentialité 404 et révocation. Zéro matérialisation attendue durant HTTP. Les variantes sont préparées uniquement comme fixtures, pas une nouvelle campagne de qualification POR04. Adaptateur autorisation injecté ; association immuable personnalisée réservée à R25-07. Statuts matriciels inchangés jusqu'à preuve CI.
