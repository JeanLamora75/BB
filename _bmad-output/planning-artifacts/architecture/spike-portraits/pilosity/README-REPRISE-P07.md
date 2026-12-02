# BB — Reprise P07 (2 décembre 2026)

Archive de travail, PAS un ZIP à décompresser directement à la racine GitHub. Les chemins reproduisent /mnt/data pour les scripts historiques. Extraire sous /mnt/data dans un environnement Python ou adapter explicitement les chemins absolus sur Windows. Ne pas écraser les ressources du dépôt. Les dossiers historiques sont conservés sans les confondre avec les versions validées. Aucun uv.

## Références
- GitHub JeanLamora75/BB, branche docs/spike-portraits-architecture ; Jira BB.
- Lire le protocole _bmad-output/planning-artifacts/architecture/spike-portraits/GRAPHICS-PRODUCTION-PROTOCOL.md (BB-GFX-01 à 46), ADAPTIVE-COMPOSITOR.md, BB-COLOR-V3-BILAN.md et AGENTS.md sur GitHub.
- BMAD v6.12.4, skills .agents/skills/ et configuration _bmad/ ; français. Lire les skills et overrides sans uv.

## Acquis
13 coiffures C01–C13, 11 yeux, 10 nez, 10 sourcils, 10 bouches ; coiffures et BB-COLOR V3 précédemment publiés. BB-COLOR-V3-final.zip inclus pour reprise locale : 16 couleurs, synchronisation cheveux/sourcils et option indépendante, 208 variantes capillaires, 160 variantes sourcils. Homologation sémantique des masques et intégration runtime restent ouvertes.
Gabarit original RGBA 1254x1254 : C07_assembly/human-male-base-original.png ; SHA256 17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844. Composition 512x512 avec LANCZOS.
Lot 1 BB-PILO : BB-PILO-lot1-v3 contient le prototype adaptive_v2.py, 44 masques candidats (30 bouche, 10 nez, 4 guides favoris), audit de 1400 essais historiques (10x10x14). Pas une homologation artistique ni intégration officielle. B07 a ensuite été corrigée : utiliser les 3 masques B07-v2 dans BB-PILO-corrections, pas les anciens. B03_reduced/B03-layer.png est la bouche B03 validée. Recalculer les matrices après changements.

## Versions validées artistiquement (pas homologuées techniquement)
- P01 V2 : BB-PILO-corrections ; référentiel mandibulaire mandibule.json, masque colorisation, B07 V2 45x52 au lieu de 64x74.
- P02 : BB-PILO-P02 ; barbe courte.
- P03 V2 : BB-PILO-P03-v2 ; largeur 134 au lieu de 138, source et script V1 archivés ; script exact V2 non enregistré (traitement exécuté en ligne, redimensionnement 134, x189 y228, paste avec masque alpha). Ne pas prétendre qu'il est présent.
- P04 : BB-PILO-P04 ; barbe longue largeur 134.
- P05 : BB-PILO-P05 ; barbe tressée largeur 134, masque métal anneaux séparé ; vérification colorisation à faire.
- P06 V2 : BB-PILO-P06-v2 ; moustache fine, calque maître et variantes B01/B03/B07/B10, profils de courbure dans assemble.py et audit.json. Préparation hors runtime, pas de déformation à la composition. B10 inchangée. Les 6 autres profils restent à définir/valider. Ne pas utiliser P06 V1 par défaut.
Toutes ces validations sont celles du porteur du projet ; les sources IA n'ont pas de certification d'édition locale sur gabarit et restent candidates. Aucun nouveau fichier pilosité de cette session n'est confirmé publié sur GitHub. Les scripts/audits sont archivés, pas réexécutés pour cette sauvegarde.

## Reprise immédiate
P07 moustache classique : aucune source nouvelle ni calque P07, ni assemblage P07. P07-reference-preview.png est uniquement un aperçu du gabarit, pas une moustache. P07 plus fournie que P06, naturelle, centrée ; utiliser les profils de courbure validés, protection nez/lèvres, 4 visages B01/B03/B07 V2/B10 avec les mêmes autres traits que P06 V2. Vérifier la vraie source avant génération. Si édition locale non certifiable, signaler le statut candidat. Ne jamais présenter une génération IA comme un portrait assemblé. Attendre validation artistique avant P08.
Suite : P08 moustache épaisse, P09 favoris courts, P10 favoris longs, P11 bouc, P12 barbe+moustache entretenues, P13 barbe+moustache épaisses ; rasé = aucun calque. Séparer barbe/moustache/favoris ; privilégier réemploi des composants pour presets. Généraliser profils 10 bouches, colorisation et sync cheveux/sourcils/pilosité (ou indépendants), préserver anneaux. Matrices 140 bouche/pilosité, 182 coiffure/pilosité, 208 teintes non rasées ; 1400 bouche/nez/pilosité à actualiser. Homologation technique et intégration runtime restent ouvertes. Documenter BB-PILO-01 à 25 et corrections COR-01 à 10. Mettre à jour protocole mandibule et profils lèvres après validation.

## Publication
Publier spontanément les ressources utiles dès que réellement possible, distinguer candidats/validés/historiques, ne jamais prétendre avoir publié sans vérification. Pas de modification Jira sans accord. Si transfert binaire impossible, ZIP d'import GitHub distinct avec arborescence correcte après lot complet ou demande. Cette archive de reprise n'est pas cet import. Vérifier présence et empreintes sur GitHub avant de déclarer livré (BB-GFX-42 à 46).
