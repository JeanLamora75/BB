# Contrats de données BB-GFX V2
Statut : spécification approuvée dans son orientation ; schémas exécutables à implémenter et tester.
Six schémas JSON proposés : registry.schema.json, template.schema.json, component.schema.json, production-manifest.schema.json, compatibility.schema.json, audit.schema.json. Conserver les formats V1 et adapter explicitement, sans conversion silencieuse. Version de schéma obligatoire ; rejeter une version inconnue.

## Gabarit
Champs : schemaVersion=2, templateId stable, speciesId, gender, revision, source {path, sha256, nativeWidth, nativeHeight}, canvas {width:512,height:512}, anchorProfileId, maskProfileId, paletteProfileId, status. Pour l'humain masculin, original natif 1254x1254 documenté ; ne pas généraliser à d'autres gabarits. Repères PNG mesurés et versionnés, points non applicables explicites. Normalisation native déterministe, jamais remplacement de l'original.

## Composant
Champs : schemaVersion, componentId, revision, categoryId, status, compatibleTemplates (références versionnées et empreintes résolues), layers [{slot,path,sha256}], masks (références et empreintes résolues), colorRoles, compositionStrategy, validationProfile. Déclarer ancrages, emprise et dépendances de visibilité selon le registre. Ressources PNG RGBA 512x512 ; masques L 8 bits, géométrie et support contrôlés. Les palettes et gabarits ont leurs propres types. Identifiants historiques préservés via migration explicite.

## Manifeste de demande
Exemple indicatif, non exécutable tant que les références ne sont pas validées :
```json
{"schemaVersion":2,"productionId":"T03-r1","componentId":"T03","componentRevision":1,"templateId":"human-male-png-v1","mode":"candidate","scenarioProfileId":"tattoo-artistic-4-v1","compatibilityProfileId":"tattoo-compatibility-v1","outputProfile":"standard","publicationPolicy":"candidate-evidence"}
```
Un candidat unique. Mode exploratoire/candidat distinct du mode homologation. Aucun binaire embarqué. Résolution sur commit exact : révisions, chemins, SHA-256, profils, palettes, sélections et paramètres effectifs, version Python/Pillow/moteur, ordre de composition, scénarios. Émettre manifest.resolved.json ; aucune sélection aléatoire non tracée. Vérifier chemins internes au dépôt, absence de traversée ou liens sortants, fichiers existants, formats, identifiants uniques, références et compatibilités. Échec explicite si une dépendance manque.

## Compatibilité
Profil versionné : catégories et gabarits applicables, scénarios nommés, axes de variation, couverture exhaustive obligatoire ou ciblée, exclusions justifiées, ressources homologuées exigées, règles BB-GFX applicables, résultats attendus et preuves. Pour quatre portraits tatouage, cinq axes (yeux, sourcils, nez, bouche, coiffure) distincts sur les quatre. Ne pas déclarer une combinaison non testée certifiée.

## Audit
schemaVersion, productionId, sourceCommit, pipelineVersion, technicalStatus, artisticStatus, compatibilityStatus, publicationStatus, checks, inputHashes, outputHashes, artifacts. Chaque check : ruleId, scenarioId, status, mesure, attendu, preuve ou motif. Statuts de contrôle PASS/FAIL/NOT_RUN/NOT_APPLICABLE/BLOCKED/PENDING_HUMAN. Statuts de validation indépendants ; références d'approbation humaine explicites. Rapport complet durable et résumé compact. Les exemples T03 ne prouvent ni publication ni homologation.

## Reprise
production-state.json : schemaVersion, activeLot, activeCandidate, candidateRevision, currentStage, sourceCommit, evidencePath, technicalStatus, artisticStatus, compatibilityStatus, publicationStatus, nextAction, blockers. Vérifier les références avant reprise. Ce contrat est détaillé dans [contexte](BB-GFX-CONTEXT-OPTIMIZATION.md).
