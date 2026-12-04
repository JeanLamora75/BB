# Qualification autonome de main — suivi CI

3 décembre 2026. Commit initial 19ae0363a16c54c8274c225130f47525475fcddc. Exécutions : [match](https://github.com/JeanLamora75/BB/actions/runs/47213162183), [graphique](https://github.com/JeanLamora75/BB/actions/runs/47213162188), [globale](https://github.com/JeanLamora75/BB/actions/runs/47213162542).

Les jobs audit et resume-integrity ont échoué sur le dossier historique BB21-matrix-candidates : noms de preuves imbriqués (contrôle initial trop restrictif), et commits source/preuve hors ascendance de main. Son manifeste historique contient 539 empreintes ; 4 fichiers sont présents dans main, 535 absents. Le manifeste original reste inchangé et épinglé par son blob Git. Les quatre preuves restantes sont vérifiées en SHA-256 ; l'ascendance et la restauration intégrale historiques ne sont pas certifiées. Toute autre reprise reste soumise à la vérification exhaustive et bloquante des preuves et de l'ascendance. SC01-B01 : huit preuves présentes, commits source et preuve ancêtres de main. La nouvelle CI doit confirmer leurs SHA-256. Les nouveaux contrôles ne remplacent pas une sauvegarde externe.

Au moment de la correction, les suites V1/V2, les quatre variantes SC01 et la régression historique de pilosité ont réussi dans la CI graphique ; les conclusions finales des trois exécutions restent à vérifier. Aucune modification du moteur, des assets ou de Jira. Qualification de la correction en attente de CI.

## Clôture technique — 4 décembre 2026

Statut : CLOSED / SUCCESS pour la qualification autonome de main au commit `f01dada43f47c199ea7f06b5177aea98a22fea0a`. Les trois CI sont completed/success : CLEAN-05 [47213162183](https://github.com/JeanLamora75/BB/actions/runs/47213162183) (Linux, Windows, navigateur), CLEAN-06 [47213162188](https://github.com/JeanLamora75/BB/actions/runs/47213162188) (qualification graphique), globale [47213678707](https://github.com/JeanLamora75/BB/actions/runs/47213678707) (audit, reprise, clone neuf). CLEAN-05 et CLEAN-06 portent sur le parent 19ae0363a16c54c8274c225130f47525475fcddc ; le correctif suivant ne modifie aucun moteur ni asset.

Journal fresh-clone (job 144637404207) : 304 tests match réussis, 9 V1 réussis, 253 V2 réussis, soit 566 tests ; restauration de 135 sources et rejeu de 4 PNG sans différence de pixels. Audit : 615 assets protégés, 80 ressources actives vérifiées, 25 preuves d'appartenance historique, 65 liens relatifs sans erreur, 2 dossiers de reprise contrôlés. SC01-B01 : contrôle d'ascendance et des huit empreintes réussi ; BB21 historique reste partiel (4/539 preuves présentes), sans certification de restauration ou d'ascendance.

### Preuves CI (SHA-256 déclarés par GitHub)
| Artefact | ID | SHA-256 |
|---|---|---|
| Clone neuf | 15780000609 | 233627cf9b6bc6bb1ea5d59753038298779444ae0e2afff6db3cbb572c3e06fd |
| Audit global | 15779171002 | 8210cdc07a0a2fc9cc638e423b95b69bddc323c298074986118a671738080832 |
| Reprise | 15777638531 | bd7ad0ccdd883ca76e7fb3b06b6738aa5c770726551f1db9a5941cd02dcd1c3c |
| Navigateur | 15778366805 | 76c72a0e97e80229ce9a1d5867d1bbbc6dad2998804eb88c878f6063e059b3cc |
| Graphique | 15778531292 | 7235ab6747ba9370f62bf0197232b70ba8d0e27fa4df2a025c64655675f3689e |

Empreintes des artefacts déclarées par GitHub, non recalculées sur les ZIP ; disponibilité temporaire, pas une sauvegarde externe. Aucune certification de récupération des branches supprimées, ni de validation artistique globale, ni de publication nominale manuelle nouvellement exécutée. V2 référence du spike, V1 conservée. Prochaine action : revue QA et validation humaine de SC01-B01 conformément au [protocole de reprise](BB-CLEAN-08-F-REPRISE.md). Clôture technique du périmètre CI, sans mutation Jira. La publication documentaire de ce rapport peut déclencher une nouvelle CI ; le verdict ci-dessus reste attaché au commit qualifié.
