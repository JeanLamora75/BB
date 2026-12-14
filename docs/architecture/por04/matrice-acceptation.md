# POR04 — Matrice définitive de qualification
Référentiel original John : referentiel-fonctionnel.md, blob a9313c239c2a2929dd2af21ca87315d6768e2c8e. CI finale 49383162089, commit code testé bef24db480acae79d63cece9527ac0cb88b376c3, Windows et Linux verts. Preuves antérieures : CI 49381436160, 49378996787, 49378231423 (tests individuels), 49376125970 et 49364990486. PASS dans le périmètre POR04 qualifié, limites dans qualification.md ; aucune homologation production ou artistique.

| ID | Libellé original | Verdict final | Preuve / réserve |
|---|---|---|---|
| CA01 | Canonicalisation déterministe des configurations. | PASS | C1 — SHA-256 et parité des primitives synthétiques |
| CA02 | Identité des empreintes Node.js et Python. | PASS | C1 — 48 vecteurs de canonicalisation |
| CA03 | Stabilité de identityHash. | PASS | Mutation seed/révision/ID et casque absent : test natif CI 49376125970 |
| CA04 | Stabilité de compositionHash. | PASS | CI 49378996787, Windows/Linux : test_projection_context — défauts explicites et casse des couleurs équivalents |
| CA05 | Stabilité de renderHash. | PASS | C1/C2 — Empreinte de variante et profils distincts |
| CA06 | Indépendance vis-à-vis de l'identifiant joueur. | PASS | Mutation identifiant joueur : CI 49376125970 |
| CA07 | Indépendance vis-à-vis de la graine non pertinente. | PASS | Mutation graine : CI 49376125970 |
| CA08 | Exclusion des données métier sans effet visuel. | PASS | CI 49378996787, Windows/Linux : test_native_reconstruction — ID joueur, XP, seed et révision non graphique exclus ; test_projection_context — couleurs effectives distinguées |
| CA09 | Invalidation correcte après changement intrinsèque. | PASS | CI 49378996787, Windows/Linux : test_projection_context — identités différentes sur quatre espèces |
| CA10 | Conservation de l'identité lors d'un changement d'équipe. | PASS | CI 49378996787, Windows/Linux : test_projection_context — identité stable avec équipement et changement de couleur |
| CA11 | Distinction des contextes graphiques différents. | PASS | CI 49378996787, Windows/Linux : test_projection_context — composition distincte avec équipement et recoloration |
| CA12 | Distinction des versions pertinentes du moteur. | PASS | C1 — Mutation moteur sur primitives |
| CA13 | Distinction des formats et résolutions. | PASS | C1/C2 — Variation des résolutions |
| CA14 | Absence de substitution historique silencieuse. | PASS | POR03 — Validation des archives et manifestes réutilisée |
| CA15 | Production d'un maître valide PNG RGBA 512. | PASS | C2 — Maître 512 RGBA validé |
| CA16 | Réutilisation d'un maître existant. | PASS | C2 — Réutilisation du maître |
| CA17 | Absence de recomposition sur cache valide. | PASS | C2 — Une composition synthétique pour seize variantes |
| CA18 | Régénération d'un maître absent. | PASS | C4/C6 — Régénération absence et corruption |
| CA19 | Détection et régénération d'un maître corrompu. | PASS | C4/C6 — Régénération absence et corruption |
| CA20 | Stockage configurable hors dépôt. | PASS | Répertoire dédié et rejet dépôt : CI 49376125970 |
| CA21 | Génération d'une variante 64 px. | PASS | C2 — Quatre tailles natives |
| CA22 | Génération d'une variante 128 px. | PASS | C2 — Quatre tailles natives |
| CA23 | Génération d'une variante 256 px. | PASS | C2 — Quatre tailles natives |
| CA24 | Génération d'une variante 512 px. | PASS | C2 — Quatre tailles natives |
| CA25 | Génération uniquement sur demande. | PASS | Une seule variante sur première demande : CI 49376125970 |
| CA26 | Compatibilité PNG sans perte. | PASS | C2 — PNG sans perte |
| CA27 | Compatibilité technique WebP sans perte. | PASS | C2 — WebP sans perte |
| CA28 | Compatibilité technique WebP Q85/Q75. | PASS | C2 — Q85/Q75 mesurés |
| CA29 | Préservation de l'alpha disponible. | PASS | Alpha comparé sur tous profils natifs : CI 49376125970 |
| CA30 | Réutilisation du maître pour les variantes. | PASS | C2 — Variantes depuis maître |
| CA31 | Mutualisation des demandes maîtres concurrentes. | PASS | C3 — 100 threads et quatre processus |
| CA32 | Mutualisation des demandes variantes concurrentes. | PASS | C3 — 100 threads et quatre processus |
| CA33 | Aucun traitement concurrent redondant par clé. | PASS | CI 49378996787, Windows/Linux : test_multikey_and_metrics et test_single_flight_and_eviction — 100 demandes, cinq maîtres, dix variantes ; correction verrou |
| CA34 | Publication atomique des fichiers. | PASS | Injection échec os.replace, fichier intact : CI 49376125970 |
| CA35 | Absence de fichier partiel accessible. | PASS | CI 49376125970 : publication échouée conserve intégralement ancien fichier, temporaire supprimé |
| CA36 | Récupération des verrous abandonnés. | PASS | C3 — Arrêt brutal et reprise du verrou |
| CA37 | Nettoyage des fichiers temporaires abandonnés. | PASS | C4 — Temporaire ancien et actif |
| CA38 | Refus des chemins non autorisés. | PASS | test_unsafe_files réussi sur deux OS CI 49378231423 |
| CA39 | Refus des liens symboliques dangereux. | PASS | test_unsafe_files réussi : liens physiques, symboliques selon OS et jonction Windows |
| CA40 | Protection des portraits personnalisés. | PASS | Répertoire permanent refusé et fichier intact après éviction : CI 49376125970 |
| CA41 | Respect du budget disque configuré après nettoyage. | PASS | CI 49378996787, Windows/Linux : test_weighted_eviction_and_independence — volume des entrées L2/L3 sous budget ; fichiers actifs prioritaires |
| CA42 | Déclenchement au seuil haut. | PASS | test_exact_eviction_thresholds réussi sur deux OS CI 49378231423 |
| CA43 | Arrêt du nettoyage au seuil bas. | PASS | test_exact_eviction_thresholds réussi : quatre entrées conservées |
| CA44 | Éviction conforme à la politique retenue. | PASS | CI 49378996787, Windows/Linux : test_weighted_eviction_and_independence — entrée récente volumineuse évincée avant petite ancienne |
| CA45 | Éviction indépendante L2/L3. | PASS | CI 49378996787, Windows/Linux : test_weighted_eviction_and_independence — pression L3 sans suppression L2 |
| CA46 | Protection des fichiers actifs. | PASS | C5 — Entrée active protégée |
| CA47 | Reconstruction après suppression intégrale du cache. | PASS | Suppression intégrale, nouveau compositeur, 16 SHA-256 : CI 49376125970 |
| CA48 | Disponibilité des métriques internes. | PASS | test_multikey_and_metrics réussi sur deux OS CI 49378231423 : 5 régénérations, 15 écritures, 90 réutilisations, erreur comptée |
| CA49 | Qualification ciblée Windows et Linux. | PASS | CI — CI 49364990486 verte Windows/Linux |
| CA50 | Consolidation des preuves et clôture des six écarts POR04. | PASS | CI finale 49383162089 verte, matrices 60/60 et 50/50, six GAP clôturés dans le périmètre POR04 ; voir qualification.md et transmission-por05.md. |
