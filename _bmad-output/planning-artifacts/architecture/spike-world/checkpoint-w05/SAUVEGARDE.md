# BB World Lab — point de reprise avant W06

Sauvegarde demandée par le porteur le 8 décembre 2026. Branche dédiée `spike/world-lab-w05`, basée sur main au commit `982e8b8b4fe1ff4ed1fa7b27a0bc882e3bc7cd77`. Aucun changement de main ni de Jira demandé. W06 non commencé. W04.4 validé ; statut candidat historique W05 conservé dans les livrables d'origine.

Les 14 fichiers texte du checkpoint et de ses sources ont été vérifiés à l'octet près par concordance des SHA Git avec les fichiers locaux. Le maître a 222 surfaces, 54 groupes géographiques, 55 entités au catalogue (DC sans géométrie), quatre autonomies. Le rapport W05 est une certification locale de géométrie, pas un test navigateur.

## Reprise
Depuis ce dossier, suivre README.md : `python polygoniser.py sources sortie` avec les versions documentées. Vérifier les SHA-256 de reproductibilite.json. Les PNG de contrôle peuvent ainsi être régénérés. Le maître et le catalogue existants sont les entrées de W06 ; ne pas modifier leur géométrie.

## Limites de la sauvegarde distante
Les PNG, la carte portulane raster originale et les ZIP historiques W01–W04.4 n'ont pas été transférés (le connecteur disponible ne prend pas les fichiers binaires locaux en entrée). Ils sont conservés dans le complément local `BB-WORLD-sauvegarde-W01-W05.zip` (39 430 846 octets, 43 entrées), SHA-256 `88ec6f3f330cb14de556c58b8ebb1406b0df9b0cd1287bf3b6f3e252f35ee49b`. Il contient le checkpoint complet W05, les livraisons historiques, la source et un manifeste de vérification. Il peut être extrait à la racine d'un clone sur la branche dédiée pour compléter les fichiers manquants sans écraser des modifications ultérieures ; vérifier les différences avant un commit.

Le chemin de checkpoint suit la structure d'architecture existante du spike portraits ; il est provisoire pour World Lab, sans homologation d'une arborescence d'intégration par Winston. Pas de PR, de fusion ou de déploiement.
