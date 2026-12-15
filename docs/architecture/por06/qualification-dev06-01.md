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
