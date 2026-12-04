# Optimisation du contexte ChatGPT — BB-GFX V2
Statut : objectifs approuvés ; V2 est la référence opérationnelle selon [la décision du 3 décembre](../../../../docs/BB-GFX-V2-REFERENCE.md) ; efficacité contextuelle à mesurer, aucune garantie de longueur de conversation.
Le pipeline V1 a déjà validé un transport ZIP depuis la CI, sans transfert manuel des PNG en Base64 ([preuve et procédure](BB-GFX-PRODUCTION-PIPELINE.md)). La saturation exacte n'est pas diagnostiquée par télémétrie interne.

## CTX-01 à 12
1. Un agent principal par conversation ; aucun autre skill/workflow sans autorisation.
2. Zéro transfert manuel PNG Base64.
3. Checkout des ressources par GitHub Actions.
4. Aucun catalogue graphique intégral injecté dans ChatGPT.
5. Un manifeste candidat par exécution.
6. Une planche principale réelle de quatre assemblages lorsque requis.
7. Un résumé QA compact.
8. Audit détaillé et matrices conservés sur GitHub.
9. Sauvegarde durable et état de production vérifié.
10. Reprise par état et références ciblées, sans historique complet.
11. Découverte d'outils exacte et résultats filtrés ; lecture de sections utiles, pas de chargement répétitif.
12. Réutiliser scripts et manifestes existants.

Budget nominal : 1 candidat, 1 manifeste, 1 run de production hors corrections, 1 planche et 1 calque isolé, 1 résumé QA ; zéro relecture redondante de skill. Gabarit visuel original, source native, agrandissements et preuves supplémentaires lorsqu'exigés : aucune réduction de qualité ou suppression de BB-GFX. Les fichiers traités dans Python/CI ne doivent pas être renvoyés comme chaînes dans le contexte. Télécharger l'artefact ZIP par le connecteur prévu, vérifier CRC, ouvrir PNG via Pillow et contrôler SHA. Si transfert de nouvelle source vers GitHub ou présentation réelle impossible, signaler le blocage, fichiers concernés et lien du run ; ne rien inventer.

Résumé : productionId, technical, artistic, compatibility, publication, portraitsProduced, baseShaUnchanged, pixelsOutsideAllowedArea, failedChecks, blockedChecks, preview, component. État de reprise : lot, candidat/révision, étape, commit, evidencePath, quatre statuts indépendants, nextAction, blockers. Vérifier références et empreintes avant reprise, ne pas dépendre de /mnt/data historique.

## Test expérimental
CTX-A activation seule ; B documentation ciblée ; C un assemblage (test isolé, pas homologation) ; D quatre assemblages ; E plusieurs candidats successifs ; F reprise nouveau chat. Relever appels, volumes observables, images exposées au modèle, lectures redondantes, nombre de candidats avant interruption. Objectif proposé : cinq candidats successifs avec quatre assemblages et validations, sans saturation ; à mesurer, pas une limite officielle. Comparer à conditions équivalentes. Les images et échanges continuent à consommer du contexte ; reprise durable indispensable.

## Prompt opérationnel V2
Activer Sally et uniquement son skill. Utiliser exclusivement le périmètre certifié du pipeline V2. Reprendre depuis l'état GitHub. Un candidat à la fois, BB-GFX-01 à 46 applicables, original réel, scripts existants. Confier calculs et matrices à Python/Pillow CI, sans catalogue intégral ni Base64 dans le chat. Présenter calque isolé, planche réelle, résumé QA et preuves nécessaires. Vérifier sauvegarde et attendre validation artistique. Signaler tout blocage, ne rien inventer. V2 est la référence opérationnelle ; cela ne certifie pas toutes les familles. Utiliser le workflow bb-clean-06-publication.yml sur main par commande JSON autorisée ou déclenchement manuel, ou un checkout V2 ; signaler toute indisponibilité sans recours à V1.

## Orchestration depuis ChatGPT

Depuis ChatGPT, ne pas tenter une connexion réseau GitHub dans Python. Après autorisation, publier sur main les ressources et contrats nécessaires puis modifier via le connecteur `scripts/portraits/v2/certification/bb8-clean-request.json` avec exactement `manifest` et `catalogue` (chemins V2 distincts, identifiant de production inédit). Relever le SHA du commit de commande, chercher son run push nominal, vérifier la conclusion, récupérer uniquement `bb8-candidate-<run_id>` via le téléchargement binaire du connecteur et ouvrir le ZIP matérialisé avec Pillow. En cas d'échec ou de commande déjà publiée, inspecter le run et les preuves ; ne pas relancer aveuglément. Aucun Base64 dans le contexte.

Une seule commande à la fois : vérifier la fin du run nominal précédent avant tout nouveau dépôt. GitHub Actions sérialise les productions mais peut annuler une exécution en attente si une troisième commande arrive ; inspecter les runs annulés. Les deux commits de preuve et de reprise sont publiés ensemble en une seule mise à jour distante, sans force-push. En cas d'échec, vérifier l'état distant avant toute relance.
