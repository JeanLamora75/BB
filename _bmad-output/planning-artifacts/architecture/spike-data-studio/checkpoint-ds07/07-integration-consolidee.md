# DS07 — Intégration architecturale consolidée
10 décembre 2026 — Winston, architecte BMAD v6.12.4. Validation explicite du porteur : DS07.1, DS07.2, DS07.3, DS07.3 bis et DS07.4, D01–D54, quatre livrables et plan DS-INT. Publication documentaire autorisée exclusivement sur spike/data-studio. Clôture de la conception DS07 ; publication à vérifier à distance. Aucune intégration effective autorisée.

## Références immuables et faits vérifiés
- Dépôt JeanLamora75/BB ; source technique aba11dc3194ded6ea444ebb31adabb044cf1e162 ; clôture fonctionnelle e9287fabf944c4547202d25ea928fe49c4aee581 ; main vérifié 41e1f6de040690d10bfe49106901b052c2b242a9.
- Comparaison figée : https://github.com/JeanLamora75/BB/compare/41e1f6de040690d10bfe49106901b052c2b242a9...e9287fabf944c4547202d25ea928fe49c4aee581
- main ancêtre du spike : 65 commits d'avance, 0 de retard, 147 fichiers (144 ajouts, 3 modifications). Entre référence technique et clôture : 3 commits, 5 fichiers documentaires seulement.
- World Lab : comparaison observée en DS07.1 avec main, 62 commits d'avance et 4 de retard ; chevauchements package.json (build:world) et .gitignore (ressources World Lab générées), pas de conflit de fusion démontré. Ne pas réconcilier dans DS-INT.
- DS06 D01–D08 : conformité statique D01–D04/D08 ; D05–D07 corroborées par dossier qualifié. Node >=22, TypeScript 5.8.3, pnpm 10.11.0, ES Modules conservés, pg 8.16.3 ajouté ; build/check/test/lab inchangés ; db:init et test:data-studio ajoutés. Exclusions /pgsql/ et /.bb-data-studio-runtime/ ajoutées.
- 24/24 DS05, 53/53 groupes historiques, 304/304 tests historiques, 8/8 références après R05, compilation et build/cache 56 ressources, trois Labs démarrés et Data Studio fonctionnel sur le poste du porteur. Preuves locales transmises, pas de réexécution indépendante. Populations recouvrantes, ne pas les additionner. Voir docs/data-studio/DS-DEV07.4-consolidation-finale.md au SHA source.
- 8 décisions DS06 préservées ; PostgreSQL portable 18.7-3, bb (11 tables métier), bb_test (22 dont 11 de qualification), JSON EN référence, backend .mjs et noms de bases actualisés conformément aux décisions ultérieures. Aucun moteur final, aucune migration de WL02, aucun changement de géographie.

## Stratégie finale
Option B révisée : créer integration/data-studio depuis main, transférer exclusivement le contenu final des 118 fichiers du manifeste à l'identique (71 A + 47 B ; 115 ajouts, 3 modifications), garder 29 fichiers sur le spike. Ne pas importer les 65 commits ni les quatre documents DS07 par cette opération. Ne jamais fusionner directement le spike. Le SHA source reste immuable même si la branche reçoit des documents de clôture. Les choix ultérieurs D43–D54 prévalent sur l'origine de branche et l'identité d'arbre initialement envisagées. Si main change, recertifier et soumettre tout écart ; ne pas écraser les évolutions historiques. GitHub Desktop uniquement pour les opérations Git utilisateur. Aucun développement ni refonte. Les Labs restent autonomes, les exports futurs contrôlés ; PostgreSQL local n'est pas une dépendance d'exécution des Labs. Pas de production, pas de Jira.

## Décisions validées
| ID | Décision |
|---|---|
| DS07-D01 | Accepter le résultat favorable de l'audit architectural. |
| DS07-D02 | Conserver e9287fab comme référence immuable du spike clôturé. |
| DS07-D03 | Maintenir intégralement les huit décisions DS06. |
| DS07-D04 | Accepter les évolutions techniques intervenues pendant la réalisation. |
| DS07-D05 | Maintenir Data Studio comme application locale autonome. |
| DS07-D06 | Préserver les Labs, W05, WL02, WL03 et la géographie maître. |
| DS07-D07 | Conserver les qualifications acquises et privilégier les contrôles différentiels. |
| DS07-D08 | Traiter séparément l'intégration de Data Studio et de World Lab. |
| DS07-D09 | Conserver les réserves techniques dans un registre de dette explicite. |
| DS07-D10 | Soumettre toute intégration effective à une autorisation distincte. |
| DS07-D11 | Retenir l'option B : branche candidate dédiée. |
| DS07-D12 | Nommer la branche integration/data-studio. |
| DS07-D13 | Préserver intégralement le spike clôturé et son historique. |
| DS07-D14 | Intégrer Data Studio indépendamment des autres spikes. |
| DS07-D15 | Limiter l'intégration au périmètre qualifié et aux trois fichiers partagés autorisés. |
| DS07-D16 | Interdire toute réinitialisation automatique des bases existantes. |
| DS07-D17 | Préserver les modifications linguistiques locales avant intégration. |
| DS07-D18 | Adopter le processus progressif I01 à I08. |
| DS07-D19 | Réutiliser les preuves de qualification selon leur périmètre de validité. |
| DS07-D20 | Conditionner l'intégration à une décision Go / No-Go explicite. |
| DS07-D21 | Prévoir un retour arrière distinct pour le code, les bases et les catalogues. |
| DS07-D22 | Exclure toute modernisation architecturale non indispensable. |
| DS07-D23 | Adopter les six familles et les 32 contrôles définis. |
| DS07-D24 | Privilégier l'identité des arbres Git pour la certification du contenu (adaptée par D50–D52 à l'identité individuelle des fichiers retenus). |
| DS07-D25 | Rendre obligatoire la vérification des ressources historiques protégées. |
| DS07-D26 | Contrôler les secrets sur l'ensemble de l'historique destiné à être intégré. |
| DS07-D27 | Exiger des sauvegardes restaurables de bb et bb_test. |
| DS07-D28 | Préserver séparément les catalogues JSON. |
| DS07-D29 | Interdire les restaurations de qualification sur les bases existantes. |
| DS07-D30 | Adopter une qualification adaptative et différentielle. |
| DS07-D31 | Limiter les contrôles fonctionnels aux écarts réellement justifiés. |
| DS07-D32 | Adopter les quatre portes de validation G01 à G04. |
| DS07-D33 | Adopter les critères Go / No-Go définis. |
| DS07-D34 | Centraliser les preuves dans une matrice unique de certification. |
| DS07-D35 | Maintenir explicitement le statut de spike. |
| DS07-D36 | Adapter toutes les opérations Git utilisateur à GitHub Desktop. |
| DS07-D37 | Reconnaître la validation opérationnelle locale du porteur. |
| DS07-D38 | Établir un inventaire exhaustif des fichiers candidats. |
| DS07-D39 | Classer chaque fichier selon son utilité et ses dépendances. |
| DS07-D40 | Ne conserver dans main que les fichiers utiles et pérennes. |
| DS07-D41 | Préserver les éléments expérimentaux écartés sur le spike historique. |
| DS07-D42 | Certifier le différentiel final avant autorisation de fusion. |
| DS07-D43 | Certifier l'inventaire des 147 fichiers concernés. |
| DS07-D44 | Retenir les 71 fichiers opérationnels A. |
| DS07-D45 | Retenir les 47 fichiers de pérennité B. |
| DS07-D46 | Conserver exclusivement sur le spike les 29 fichiers C. |
| DS07-D47 | Préserver les migrations nécessaires au démarrage et aux installations existantes. |
| DS07-D48 | Préserver les fixtures DS05 et les catalogues test.json. |
| DS07-D49 | Préserver les 22 fichiers de tests et les sept bancs réutilisables. |
| DS07-D50 | Créer la branche candidate depuis main, et non depuis le spike complet. |
| DS07-D51 | Transférer les fichiers retenus sans modifier leur contenu technique qualifié. |
| DS07-D52 | Certifier individuellement les 118 fichiers et leurs dépendances. |
| DS07-D53 | Ne pas importer les 65 commits expérimentaux par fusion directe du spike. |
| DS07-D54 | Limiter les interventions du porteur aux opérations GitHub Desktop et à la validation locale nécessaire. |

## Réserves et dette (non corrigées)
R01 réconciliation future des branches parallèles (moyen) ; R02 sauvegarde/restauration non qualifiée (élevé) ; R03 atomicité SQL/JSON non garantie (moyen) ; R04 dérive de schéma non exhaustivement détectée (moyen) ; R05 contrainte SQL d'appartenance des résultats incomplète (moyen) ; R06 reçu navigateur après erreur définitive (moyen) ; R07 CSV BOM/formules (moyen) ; R08 scan de secrets non exhaustif (élevé) ; R09 sélecteur métrique non rejoué au navigateur (faible) ; R10 ergonomie résiduelle (faible) ; R11 synchronisation linguistique (moyen). Anciennes métriques invalides non migrées automatiquement. Pas de qualification production, mobile, charge, hors ligne indépendante. Conserver les réserves, ne pas assimiler à des défauts reproduits lors du dernier banc. Pas de correction automatique ; No-Go si risque bloquant.

## Retour arrière
Avant intégration, suspendre la candidate en cas d'écart. Après autorisation et intégration, annuler par commit traçable, jamais par réécriture forcée de main. Un retour Git ne restaure ni PostgreSQL ni les fichiers linguistiques locaux. Sauvegardes hors Git, restauration isolée, état sans écritures concurrentes, aucune réinitialisation ni migration destructive.

## État
DS07.1–DS07.4 et DS07.3 bis validées par le porteur, conception clôturée. Les 32 contrôles DS-INT restent à exécuter ou à couvrir par preuve applicable. Voir [manifeste](08-manifeste-integration.md), [protocole](09-protocole-certification.md), [transmission](10-transmission-amelia.md). Aucun test, développement, création de branche candidate, fusion, modification de main ou Jira dans DS07.4.
