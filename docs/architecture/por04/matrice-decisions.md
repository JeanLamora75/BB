# POR04 — Matrice définitive de qualification
Référentiel original John : referentiel-fonctionnel.md, blob a9313c239c2a2929dd2af21ca87315d6768e2c8e. CI finale 49383162089, commit code testé bef24db480acae79d63cece9527ac0cb88b376c3, Windows et Linux verts. Preuves antérieures : CI 49381436160, 49378996787, 49378231423 (tests individuels), 49376125970 et 49364990486. PASS dans le périmètre POR04 qualifié, limites dans qualification.md ; aucune homologation production ou artistique.

| ID | Libellé original | Verdict final | Preuve / réserve |
|---|---|---|---|
| POR04-D01 | Utiliser SHA-256 pour les trois empreintes. | PASS | C1 — SHA-256 et parité des primitives synthétiques |
| POR04-D02 | Définir une représentation canonique commune entre Node.js et Python. | PASS | C1 — 48 vecteurs de canonicalisation |
| POR04-D03 | Utiliser identityHash pour l'identité visuelle intrinsèque. | PASS | Mutation seed/révision/ID et casque absent : test natif CI 49376125970 |
| POR04-D04 | Utiliser compositionHash pour la composition graphique contextualisée. | PASS | CI 49378996787, Windows/Linux : test_projection_context — défauts explicites et casse des couleurs équivalents |
| POR04-D05 | Utiliser renderHash pour chaque variante de diffusion. | PASS | C1/C2 — Empreinte de variante et profils distincts |
| POR04-D06 | Exclure l'identifiant du joueur des empreintes graphiques. | PASS | Mutation identifiant joueur : CI 49376125970 |
| POR04-D07 | Exclure la graine lorsque les choix explicites sont identiques. | PASS | Mutation graine : CI 49376125970 |
| POR04-D08 | Exclure les données métier sans effet graphique. | PASS | CI 49378996787, Windows/Linux : test_native_reconstruction — ID joueur, XP, seed et révision non graphique exclus ; test_projection_context — couleurs effectives distinguées |
| POR04-D09 | Intégrer les références et révisions graphiques pertinentes. | PASS | CI 49381436160 — test_invariants : révision de référence modifie identityHash ; références validées par POR01/POR03 et intégrées dans la projection |
| POR04-D10 | Ne jamais mutualiser deux portraits sur leur seule ressemblance perceptuelle. | PASS | Code — SHA-256 uniquement, aucun pHash |
| POR04-D11 | Un changement d'équipe ne modifie pas identityHash. | PASS | CI 49378996787, Windows/Linux : test_projection_context — identité stable avec équipement et changement de couleur |
| POR04-D12 | Un changement d'équipement effectif modifie compositionHash. | PASS | CI 49378996787, Windows/Linux : test_projection_context — composition distincte avec équipement et recoloration |
| POR04-D13 | Une couleur d'équipe sans effet graphique ne modifie pas inutilement l'empreinte. | PASS | CI 49383162089, test_d13_exact_equipment_effect PASS sur les deux OS : égalité des calques visibles en pixels exacts pour couleurs sans effet, distinction pour couleurs actives, quatre catalogues natifs. Équivalence conservatrice par calque, non perceptuelle. |
| POR04-D14 | Une modification intrinsèque pertinente modifie identityHash. | PASS | CI 49378996787, Windows/Linux : test_projection_context — identités différentes sur quatre espèces |
| POR04-D15 | Un changement de moteur pertinent modifie compositionHash. | PASS | C1 — Mutation moteur sur primitives |
| POR04-D16 | Une modification des paramètres d'encodage modifie renderHash. | PASS | CI 49381436160 — test_invariants : mutation des paramètres/version encodeur modifie renderHash |
| POR04-D17 | Une modification de résolution modifie renderHash. | PASS | C1/C2 — Variation des résolutions |
| POR04-D18 | Conserver les anciennes empreintes sans écrasement. | PASS | CI 49381436160 — test_projection_context : deux clés natives par espèce coexistent ; ancienne entrée présente et réutilisée sans écrasement |
| POR04-D19 | Interdire les substitutions silencieuses de ressources historiques. | PASS | POR03 — Validation des archives et manifestes réutilisée |
| POR04-D20 | Prévoir des vecteurs de référence pour vérifier les empreintes. | PASS | C1 — 48 vecteurs communs |
| POR04-D21 | Retenir le PNG RGBA 512 × 512 comme composition maître. | PASS | C2 — Maître 512 RGBA validé |
| POR04-D22 | Identifier chaque maître par compositionHash. | PASS | C2 — Clé maître compositionHash |
| POR04-D23 | Stocker les maîtres hors du dépôt GitHub. | PASS | Répertoire dédié et rejet dépôt : CI 49376125970 |
| POR04-D24 | Rendre le répertoire du cache configurable. | PASS | Code — Racine passée au constructeur |
| POR04-D25 | Organiser les fichiers dans une arborescence dérivée des empreintes. | PASS | C4 — Arborescence dérivée de SHA-256 |
| POR04-D26 | Ne composer un maître absent que lorsqu'il est nécessaire. | PASS | C2 — Maître créé seulement si nécessaire |
| POR04-D27 | Réutiliser un maître valide déjà disponible. | PASS | C2 — Réutilisation du maître |
| POR04-D28 | Vérifier l'intégrité avant publication. | PASS | C4 — Validation image et empreinte |
| POR04-D29 | Régénérer les maîtres absents ou corrompus. | PASS | C4/C6 — Régénération absence et corruption |
| POR04-D30 | Ne jamais enregistrer un chemin de cache dans portrait_path. | PASS | Code — Aucune écriture métier |
| POR04-D31 | Prendre en charge les résolutions 64, 128, 256 et 512 pixels. | PASS | C2 — Quatre tailles natives |
| POR04-D32 | Générer uniquement les variantes demandées. | PASS | Une seule variante sur première demande : CI 49376125970 |
| POR04-D33 | Identifier chaque variante par renderHash. | PASS | C2 — Clé variante renderHash |
| POR04-D34 | Générer les variantes depuis le maître compatible. | PASS | C2 — Variantes depuis maître |
| POR04-D35 | Ne pas recomposer un portrait pour un simple changement de résolution si son maître est disponible. | PASS | C2 — Une composition synthétique pour seize variantes |
| POR04-D36 | Préserver les proportions et la transparence disponible. | PASS | Alpha comparé sur tous profils natifs : CI 49376125970 |
| POR04-D37 | Prendre en charge le PNG sans perte. | PASS | C2 — PNG sans perte |
| POR04-D38 | Qualifier techniquement WebP sans perte. | PASS | C2 — WebP sans perte |
| POR04-D39 | Qualifier techniquement WebP avec perte, notamment Q85 et Q75. | PASS | C2 — Q85/Q75 mesurés |
| POR04-D40 | Ne pas homologuer artistiquement WebP sans validation du chantier graphique. | PASS | Périmètre — Aucune homologation artistique prononcée |
| POR04-D41 | Mutualiser les demandes simultanées par empreinte. | PASS | C3 — 100 threads et quatre processus |
| POR04-D42 | Garantir un seul traitement concurrent par clé dans le périmètre qualifié. | PASS | CI 49378996787, Windows/Linux : test_multikey_and_metrics et test_single_flight_and_eviction — 100 demandes, cinq maîtres, dix variantes ; correction verrou |
| POR04-D43 | Revérifier la présence du fichier après acquisition du verrou. | PASS | Code/C3 — Lecture sous verrou |
| POR04-D44 | Écrire les fichiers temporaires sur le même volume que leur destination. | PASS | Code — mkstemp dans parent destination |
| POR04-D45 | Publier les fichiers par opération atomique. | PASS | Injection échec os.replace, fichier intact : CI 49376125970 |
| POR04-D46 | Interdire l'accès aux fichiers partiellement écrits. | PASS | CI 49376125970 : publication échouée conserve intégralement ancien fichier, temporaire supprimé |
| POR04-D47 | Récupérer les verrous abandonnés. | PASS | C3 — Arrêt brutal et reprise du verrou |
| POR04-D48 | Nettoyer les fichiers temporaires abandonnés. | PASS | C4 — Temporaire ancien et actif |
| POR04-D49 | Refuser les chemins arbitraires et les liens symboliques dangereux. | PASS | test_unsafe_files réussi : liens physiques, symboliques selon OS et jonction Windows |
| POR04-D50 | Protéger les portraits personnalisés de toute éviction. | PASS | Répertoire permanent refusé et fichier intact après éviction : CI 49376125970 |
| POR04-D51 | Définir un budget disque configurable. | PASS | Code/C5 — Budget configurable |
| POR04-D52 | Retenir initialement 10 Go comme budget indicatif à qualifier. | PASS | Code — 10 Go par défaut |
| POR04-D53 | Déclencher le nettoyage à 90 % du budget par défaut. | PASS | test_exact_eviction_thresholds réussi sur deux OS CI 49378231423 |
| POR04-D54 | Arrêter le nettoyage à 75 % du budget par défaut. | PASS | test_exact_eviction_thresholds réussi : quatre entrées conservées |
| POR04-D55 | Utiliser une politique LRU pondérée par le coût de stockage. | PASS | CI 49378996787, Windows/Linux : test_weighted_eviction_and_independence — entrée récente volumineuse évincée avant petite ancienne |
| POR04-D56 | Autoriser l'éviction indépendante des maîtres et variantes. | PASS | CI 49378996787, Windows/Linux : test_weighted_eviction_and_independence — pression L3 sans suppression L2 |
| POR04-D57 | Protéger les fichiers en cours d'utilisation contre l'éviction. | PASS | C5 — Entrée active protégée |
| POR04-D58 | Garantir la reconstruction depuis les configurations et ressources conservées. | PASS | Suppression intégrale, nouveau compositeur, 16 SHA-256 : CI 49376125970 |
| POR04-D59 | Mesurer les accès, régénérations, erreurs, évictions et mutualisations. | PASS | test_multikey_and_metrics réussi sur deux OS CI 49378231423 : 5 régénérations, 15 écritures, 90 réutilisations, erreur comptée |
| POR04-D60 | Réutiliser les preuves POR01–POR03 et réserver les nouveaux tests aux risques propres au cache. | PASS | CI — Campagnes ciblées, POR01–03 non rejoués |
