# POR04 — Cache graphique et empreintes — Référentiel fonctionnel original validé

John — Product Manager BMAD 6.12.4 — Projet BB.
Validation du propriétaire : 14 décembre 2026.
Publication documentaire : reproduction des formulations approuvées dans la conversation de qualification POR04, sans nouvel arbitrage. Les critères sont approuvés comme référentiel de recette, non déclarés techniquement satisfaits.

## Décisions fonctionnelles

### A. Identité et empreintes

| ID | Décision |
|---|---|
| POR04-D01 | Utiliser SHA-256 pour les trois empreintes. |
| POR04-D02 | Définir une représentation canonique commune entre Node.js et Python. |
| POR04-D03 | Utiliser identityHash pour l'identité visuelle intrinsèque. |
| POR04-D04 | Utiliser compositionHash pour la composition graphique contextualisée. |
| POR04-D05 | Utiliser renderHash pour chaque variante de diffusion. |
| POR04-D06 | Exclure l'identifiant du joueur des empreintes graphiques. |
| POR04-D07 | Exclure la graine lorsque les choix explicites sont identiques. |
| POR04-D08 | Exclure les données métier sans effet graphique. |
| POR04-D09 | Intégrer les références et révisions graphiques pertinentes. |
| POR04-D10 | Ne jamais mutualiser deux portraits sur leur seule ressemblance perceptuelle. |

### B. Gestion du contexte et des versions

| ID | Décision |
|---|---|
| POR04-D11 | Un changement d'équipe ne modifie pas identityHash. |
| POR04-D12 | Un changement d'équipement effectif modifie compositionHash. |
| POR04-D13 | Une couleur d'équipe sans effet graphique ne modifie pas inutilement l'empreinte. |
| POR04-D14 | Une modification intrinsèque pertinente modifie identityHash. |
| POR04-D15 | Un changement de moteur pertinent modifie compositionHash. |
| POR04-D16 | Une modification des paramètres d'encodage modifie renderHash. |
| POR04-D17 | Une modification de résolution modifie renderHash. |
| POR04-D18 | Conserver les anciennes empreintes sans écrasement. |
| POR04-D19 | Interdire les substitutions silencieuses de ressources historiques. |
| POR04-D20 | Prévoir des vecteurs de référence pour vérifier les empreintes. |

### C. Cache des compositions maîtres — L2

| ID | Décision |
|---|---|
| POR04-D21 | Retenir le PNG RGBA 512 × 512 comme composition maître. |
| POR04-D22 | Identifier chaque maître par compositionHash. |
| POR04-D23 | Stocker les maîtres hors du dépôt GitHub. |
| POR04-D24 | Rendre le répertoire du cache configurable. |
| POR04-D25 | Organiser les fichiers dans une arborescence dérivée des empreintes. |
| POR04-D26 | Ne composer un maître absent que lorsqu'il est nécessaire. |
| POR04-D27 | Réutiliser un maître valide déjà disponible. |
| POR04-D28 | Vérifier l'intégrité avant publication. |
| POR04-D29 | Régénérer les maîtres absents ou corrompus. |
| POR04-D30 | Ne jamais enregistrer un chemin de cache dans portrait_path. |

### D. Cache des variantes — L3

| ID | Décision |
|---|---|
| POR04-D31 | Prendre en charge les résolutions 64, 128, 256 et 512 pixels. |
| POR04-D32 | Générer uniquement les variantes demandées. |
| POR04-D33 | Identifier chaque variante par renderHash. |
| POR04-D34 | Générer les variantes depuis le maître compatible. |
| POR04-D35 | Ne pas recomposer un portrait pour un simple changement de résolution si son maître est disponible. |
| POR04-D36 | Préserver les proportions et la transparence disponible. |
| POR04-D37 | Prendre en charge le PNG sans perte. |
| POR04-D38 | Qualifier techniquement WebP sans perte. |
| POR04-D39 | Qualifier techniquement WebP avec perte, notamment Q85 et Q75. |
| POR04-D40 | Ne pas homologuer artistiquement WebP sans validation du chantier graphique. |

### E. Concurrence et sécurité

| ID | Décision |
|---|---|
| POR04-D41 | Mutualiser les demandes simultanées par empreinte. |
| POR04-D42 | Garantir un seul traitement concurrent par clé dans le périmètre qualifié. |
| POR04-D43 | Revérifier la présence du fichier après acquisition du verrou. |
| POR04-D44 | Écrire les fichiers temporaires sur le même volume que leur destination. |
| POR04-D45 | Publier les fichiers par opération atomique. |
| POR04-D46 | Interdire l'accès aux fichiers partiellement écrits. |
| POR04-D47 | Récupérer les verrous abandonnés. |
| POR04-D48 | Nettoyer les fichiers temporaires abandonnés. |
| POR04-D49 | Refuser les chemins arbitraires et les liens symboliques dangereux. |
| POR04-D50 | Protéger les portraits personnalisés de toute éviction. |

### F. Budgets et exploitation

| ID | Décision |
|---|---|
| POR04-D51 | Définir un budget disque configurable. |
| POR04-D52 | Retenir initialement 10 Go comme budget indicatif à qualifier. |
| POR04-D53 | Déclencher le nettoyage à 90 % du budget par défaut. |
| POR04-D54 | Arrêter le nettoyage à 75 % du budget par défaut. |
| POR04-D55 | Utiliser une politique LRU pondérée par le coût de stockage. |
| POR04-D56 | Autoriser l'éviction indépendante des maîtres et variantes. |
| POR04-D57 | Protéger les fichiers en cours d'utilisation contre l'éviction. |
| POR04-D58 | Garantir la reconstruction depuis les configurations et ressources conservées. |
| POR04-D59 | Mesurer les accès, régénérations, erreurs, évictions et mutualisations. |
| POR04-D60 | Réutiliser les preuves POR01–POR03 et réserver les nouveaux tests aux risques propres au cache. |

## Les 50 critères d'acceptation

Les identifiants suivants sont propres à POR04 et distincts des critères POR03 et PL07.3.

| ID | Critère vérifiable |
|---|---|
| CA01 | Canonicalisation déterministe des configurations. |
| CA02 | Identité des empreintes Node.js et Python. |
| CA03 | Stabilité de identityHash. |
| CA04 | Stabilité de compositionHash. |
| CA05 | Stabilité de renderHash. |
| CA06 | Indépendance vis-à-vis de l'identifiant joueur. |
| CA07 | Indépendance vis-à-vis de la graine non pertinente. |
| CA08 | Exclusion des données métier sans effet visuel. |
| CA09 | Invalidation correcte après changement intrinsèque. |
| CA10 | Conservation de l'identité lors d'un changement d'équipe. |
| CA11 | Distinction des contextes graphiques différents. |
| CA12 | Distinction des versions pertinentes du moteur. |
| CA13 | Distinction des formats et résolutions. |
| CA14 | Absence de substitution historique silencieuse. |
| CA15 | Production d'un maître valide PNG RGBA 512. |
| CA16 | Réutilisation d'un maître existant. |
| CA17 | Absence de recomposition sur cache valide. |
| CA18 | Régénération d'un maître absent. |
| CA19 | Détection et régénération d'un maître corrompu. |
| CA20 | Stockage configurable hors dépôt. |
| CA21 | Génération d'une variante 64 px. |
| CA22 | Génération d'une variante 128 px. |
| CA23 | Génération d'une variante 256 px. |
| CA24 | Génération d'une variante 512 px. |
| CA25 | Génération uniquement sur demande. |
| CA26 | Compatibilité PNG sans perte. |
| CA27 | Compatibilité technique WebP sans perte. |
| CA28 | Compatibilité technique WebP Q85/Q75. |
| CA29 | Préservation de l'alpha disponible. |
| CA30 | Réutilisation du maître pour les variantes. |
| CA31 | Mutualisation des demandes maîtres concurrentes. |
| CA32 | Mutualisation des demandes variantes concurrentes. |
| CA33 | Aucun traitement concurrent redondant par clé. |
| CA34 | Publication atomique des fichiers. |
| CA35 | Absence de fichier partiel accessible. |
| CA36 | Récupération des verrous abandonnés. |
| CA37 | Nettoyage des fichiers temporaires abandonnés. |
| CA38 | Refus des chemins non autorisés. |
| CA39 | Refus des liens symboliques dangereux. |
| CA40 | Protection des portraits personnalisés. |
| CA41 | Respect du budget disque configuré après nettoyage. |
| CA42 | Déclenchement au seuil haut. |
| CA43 | Arrêt du nettoyage au seuil bas. |
| CA44 | Éviction conforme à la politique retenue. |
| CA45 | Éviction indépendante L2/L3. |
| CA46 | Protection des fichiers actifs. |
| CA47 | Reconstruction après suppression intégrale du cache. |
| CA48 | Disponibilité des métriques internes. |
| CA49 | Qualification ciblée Windows et Linux. |
| CA50 | Consolidation des preuves et clôture des six écarts POR04. |

## Backlog — 12 stories

| Story | Intitulé | Priorité |
|---|---|---|
| POR04-S01 | Canonicalisation des données graphiques | P0 |
| POR04-S02 | Calcul des trois empreintes | P0 |
| POR04-S03 | Infrastructure du cache disque | P0 |
| POR04-S04 | Gestion des compositions maîtres L2 | P0 |
| POR04-S05 | Génération des variantes L3 | P0 |
| POR04-S06 | Encodage PNG et WebP | P0 |
| POR04-S07 | Mutualisation single-flight | P0 |
| POR04-S08 | Publication atomique et verrous | P0 |
| POR04-S09 | Sécurité des fichiers et chemins | P0 |
| POR04-S10 | Budgets disque et éviction | P1 |
| POR04-S11 | Régénération et métriques | P0 |
| POR04-S12 | Qualification et consolidation | P0 |

## Stratégie de qualification optimisée

| Campagne | Périmètre proposé |
|---|---|
| C1 — Empreintes | 48 vecteurs déterministes communs Node.js/Python |
| C2 — Maîtres et variantes | 16 configurations, quatre par espèce, maîtres réutilisés pour les variantes |
| C3 — Concurrence | 100 demandes simultanées réparties sur des clés contrôlées |
| C4 — Résilience et sécurité | 24 scénarios ciblés de corruption, interruption et chemins invalides |
| C5 — Éviction | 20 scénarios avec fichiers de test et budgets réduits |
| C6 — Reconstruction | 16 configurations avec suppression et reconstruction du cache |

Les effectifs proposés sont des bases de qualification, ajustables par Amelia en fonction de la couverture réelle. Ils ne constituent pas une obligation de répéter les mêmes compositions.

Les tests déterministes et les scénarios utilisant des fichiers synthétiques doivent être privilégiés lorsque le moteur graphique n'est pas directement concerné. Les véritables rendus Pillow restent nécessaires pour les preuves graphiques.

Les preuves POR01, POR02 et POR03 sont réutilisables tant que les composants concernés restent inchangés.

## Exclusions strictes

POR04 ne doit pas dériver vers POR05, POR06 ou le futur générateur complet de joueurs.

Restent hors périmètre : API HTTP publique, intégration Data Studio, authentification applicative, cache navigateur, homologation artistique WebP, production des catalogues féminins et modification du schéma players.

Les objectifs de latence API seront traités ultérieurement.

## Traçabilité documentaire

Périmètre : GAP18, GAP21, GAP22, GAP23, GAP24, GAP27.
Sources architecturales : [PL07.3](../pl07-3/README.md), [décisions](../pl07-3/decisions.md), [écarts](../pl07-3/ecarts.md), [qualification POR03](../por03/qualification.md), [transmission POR04](../por03/transmission-por04.md).
Commit de clôture POR03 : 72dad122578e58fe79f07b2128a33d131f312c30.
