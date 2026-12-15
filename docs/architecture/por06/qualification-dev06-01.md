# DEV06-01 — Qualification technique initiale
Base 2eec89c2a6418f50162dd44bdbc96c5eb6c106ca. Arbitrages A01–A07 validés par le propriétaire. Verdict ouvert, CI non encore acquise.
G06-01 : prédicats SQL OR/AND sur les deux sources, sans changement du schéma.
G06-02 : sollicitation POR05 de tout joueur persisté visible, y compris sans source.
G06-03 : IntersectionObserver, nettoyage et AbortController lors du changement de vue ; aucune promesse d'annulation serveur.
G06-05 : en-têtes HTTP existants, distinction N01/rendu réel/indisponibilité ; pas de nouvel endpoint.
G06-09 : diagnostic indépendant du profil 512, portrait courant basé sur record et non draft.
Preuves réutilisées par référence : GAP25 CI 49475634350 (profils HTTP), 49488802836 (session), 49490608811 (quotas), 49477887825 (originaux), 49496732911 (runtime Windows), POR04 49383162089. Aucun rejeu historique.
CA01/02/03/05/06/07/08/09/10/46 : intégration à qualifier. CA04 : signalement seul, résolution DEV06-02 non commencée. CA41/42 : contrat administratif existant, comportement client à qualifier. CA49 : réutilisation documentée.
Tests nouveaux : PostgreSQL isolé quatre combinaisons ; navigateur Chromium avec module réel et réponses HTTP contrôlées. Ces fixtures ne prouvent pas le rendu natif ni la session réelle ; preuves historiques distinctes. Les scénarios de concurrence, refus et pagination effective restent à compléter si non couverts. Aucune clôture POR06/POR05 ; réserves suspendues inchangées.

## CI initiale 49534046609 — verdict vérifié
Job 152505552487 SUCCESS ; PostgreSQL 1/1, Chromium PASS (différé, N01, conservation du portrait après erreur 512, navigation). G06-01/02/03/09 démontrés dans le périmètre des scénarios exécutés. G06-05 partiel. CA02/03/05/09 démontrés ; CA01/07/08/46 partiels, CA06/10/42 intégration résiduelle. UX-CA57 démontré pour l'erreur ordinaire ; UX-CA62 registre seulement ; UX-CA74 partiel. Aucun rejeu.
## A08–A14 validés — campagne résiduelle
Correction réelle : libellés procédural/personnalisé distincts ; réponse HTTP non réussie conservée pour distinguer 401/403 ; retrait de l'image protégée si refus explicite lors de l'agrandissement, sans modifier la règle de conservation en cas d'erreur ordinaire ; statut accessible du portrait courant. Aucun changement de contrat serveur. Workflow limité à Chromium résiduel, PostgreSQL et campagne initiale conservés par référence. Tests : labels, refus, pagination effective, réponse tardive ancien joueur avec transport ignorant AbortSignal, dialogue Échap et retour focus. Les fixtures HTTP ne démontrent pas la session native ni les rendus Pillow ; invalidation globale de session DEV06-07 et recette exhaustive DEV06-08 hors de cette campagne. Preuves de fermeture avec réponse en cours et focus pendant réponse ordinaire restent à compléter. Verdict ouvert en attente CI.

## R02 et R06 — complément isolé
CI 49535455972 job 152510436808 : syntaxe PASS, campagne résiduelle en cours au moment de la consultation. Aucun échec établi. Nouvelle campagne strictement limitée à R02 (fermeture avec réponse en cours, observation des mutations de l'ancien avatar, transport ignorant l'annulation) et R06 (focus clavier maintenu durant une réponse graphique ordinaire). Aucun changement applicatif. A01–A14 validés par le propriétaire ; preuves CI initiale conservées. Verdict DEV06-01 ouvert jusqu'au résultat des deux campagnes résiduelles et consolidation finale. Aucun rejeu historique, aucun changement main/Jira.
