# CLEAN-07 — Qualification globale

Statut : ouverte. Base qualifiée CLEAN-06 : a985fb1ef766837ca6cac7630583690d3579fd47.
## Mesure initiale exacte
Somme des tailles Git des blobs par chemin, sans compression : clean 1 573 fichiers / 84 359 219 octets ; graphique historique 8 040 / 3 546 302 823 ; main 546 / 4 829 966 ; moteur de match 803 / 5 704 850. Réduction par rapport au graphique historique : 97,62 % en octets, 80,44 % en chemins. Arbre assets identique bb17ee15d0f5103ee9820297614b40750cdce9c8, 615 fichiers / 62 149 461 octets. La taille du stockage Git et du clone complet historique n'est pas cette mesure.
## Sauvegarde
Référence backup/bb-clean-2026-12-03 : 52d8d495027285c50dd9329b6196305781c5461f. Son parent ca665744002c77171a60a9339da0b3f4846883d9 épingle exactement les huit pointes sources. Sauvegarde logique GitHub, pas copie indépendante hors site. La CI vérifiera l'intégralité des chemins/identités Git des manifestes et restaurera les 25 objets exclus de la provenance graphique ; pas de récupération massive de 3,5 Go.
## Qualification
CI ciblée : clone neuf peu profond isolé, compilation match et tests, environnement Python virtuel, suites V1/V2, migration/restauration sans branche historique, audit des manifestes et liens Markdown relatifs. La configuration BMAD déclare 6.12.4, mais le README précise que l'installation officielle complète n'est pas certifiée. Aucun agent/skill/workflow BMAD exécuté. Le test de reprise inter-conversations est préparé séparément ; aucune nouvelle conversation revendiquée.
## Garde-fous
Pas de modification main, Jira ou autres branches. Pas de suppression. Les tests précédents CLEAN-05 et CLEAN-06 restent des preuves spécifiques, sans prétention à l'homologation artistique ou réglementaire exhaustive. Résultats CI et rapport final à consolider.
