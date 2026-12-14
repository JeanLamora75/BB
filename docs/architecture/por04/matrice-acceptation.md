# POR04 — Audit individuel initial
Référentiel original John : referentiel-fonctionnel.md, blob a9313c239c2a2929dd2af21ca87315d6768e2c8e. Preuves CI 49364990486, commit testé c15ac1fbfdb37ee97b67699a593e4570835eb949. PASS = preuve ciblée ou inspection de code suffisante pour le périmètre indiqué ; PARTIEL = preuve complémentaire nécessaire ; OUVERT = écart identifié. Audit initial, pas homologation ni clôture. C1–C6 : qualification.md.

| ID | Libellé original | Verdict initial | Preuve / réserve |
|---|---|---|---|
| CA01 | Canonicalisation déterministe des configurations. | PASS | C1 — SHA-256 et parité des primitives synthétiques |
| CA02 | Identité des empreintes Node.js et Python. | PASS | C1 — 48 vecteurs de canonicalisation |
| CA03 | Stabilité de identityHash. | PARTIEL | C1 — Projection intrinsèque native non testée par mutation |
| CA04 | Stabilité de compositionHash. | PARTIEL | C1 — Projection du contexte brut ; équivalence non démontrée |
| CA05 | Stabilité de renderHash. | PASS | C1/C2 — Empreinte de variante et profils distincts |
| CA06 | Indépendance vis-à-vis de l'identifiant joueur. | PARTIEL | C1 — Exclusion par liste positive, test de mutation absent |
| CA07 | Indépendance vis-à-vis de la graine non pertinente. | PARTIEL | C1 — Graine exclue par projection, test absent |
| CA08 | Exclusion des données métier sans effet visuel. | PARTIEL | C1 — Données non visuelles : audit des paramètres effectifs requis |
| CA09 | Invalidation correcte après changement intrinsèque. | PARTIEL | C1 — Mutation intrinsèque native à tester |
| CA10 | Conservation de l'identité lors d'un changement d'équipe. | PARTIEL | C1 — Contexte hors identité, mutation native à tester |
| CA11 | Distinction des contextes graphiques différents. | PARTIEL | C1 — Contexte effectif non normalisé |
| CA12 | Distinction des versions pertinentes du moteur. | PASS | C1 — Mutation moteur sur primitives |
| CA13 | Distinction des formats et résolutions. | PASS | C1/C2 — Variation des résolutions |
| CA14 | Absence de substitution historique silencieuse. | PASS | POR03 — Validation des archives et manifestes réutilisée |
| CA15 | Production d'un maître valide PNG RGBA 512. | PASS | C2 — Maître 512 RGBA validé |
| CA16 | Réutilisation d'un maître existant. | PASS | C2 — Réutilisation du maître |
| CA17 | Absence de recomposition sur cache valide. | PASS | C2 — Une composition synthétique pour seize variantes |
| CA18 | Régénération d'un maître absent. | PASS | C4/C6 — Régénération absence et corruption |
| CA19 | Détection et régénération d'un maître corrompu. | PASS | C4/C6 — Régénération absence et corruption |
| CA20 | Stockage configurable hors dépôt. | PARTIEL | Code — Racine hors dépôt, sécurité à approfondir |
| CA21 | Génération d'une variante 64 px. | PASS | C2 — Quatre tailles natives |
| CA22 | Génération d'une variante 128 px. | PASS | C2 — Quatre tailles natives |
| CA23 | Génération d'une variante 256 px. | PASS | C2 — Quatre tailles natives |
| CA24 | Génération d'une variante 512 px. | PASS | C2 — Quatre tailles natives |
| CA25 | Génération uniquement sur demande. | PARTIEL | C2 — Absence de génération non demandée à vérifier explicitement |
| CA26 | Compatibilité PNG sans perte. | PASS | C2 — PNG sans perte |
| CA27 | Compatibilité technique WebP sans perte. | PASS | C2 — WebP sans perte |
| CA28 | Compatibilité technique WebP Q85/Q75. | PASS | C2 — Q85/Q75 mesurés |
| CA29 | Préservation de l'alpha disponible. | PARTIEL | C2 — Alpha des profils avec perte non comparé explicitement |
| CA30 | Réutilisation du maître pour les variantes. | PASS | C2 — Variantes depuis maître |
| CA31 | Mutualisation des demandes maîtres concurrentes. | PASS | C3 — 100 threads et quatre processus |
| CA32 | Mutualisation des demandes variantes concurrentes. | PASS | C3 — 100 threads et quatre processus |
| CA33 | Aucun traitement concurrent redondant par clé. | PARTIEL | C3 — Clé unique testée, multi-clés manquant |
| CA34 | Publication atomique des fichiers. | PARTIEL | Code/C4 — os.replace ; injection échec publication manquante |
| CA35 | Absence de fichier partiel accessible. | PARTIEL | Code/C4 — Lecture finale seulement ; observation concurrente à tester |
| CA36 | Récupération des verrous abandonnés. | PASS | C3 — Arrêt brutal et reprise du verrou |
| CA37 | Nettoyage des fichiers temporaires abandonnés. | PASS | C4 — Temporaire ancien et actif |
| CA38 | Refus des chemins non autorisés. | PARTIEL | C4 — Liens symboliques et points de jonction à tester |
| CA39 | Refus des liens symboliques dangereux. | PARTIEL | C4 — Liens symboliques et points de jonction à tester |
| CA40 | Protection des portraits personnalisés. | PARTIEL | C4 — Portrait personnalisé refusé ; protection répertoire permanent à démontrer |
| CA41 | Respect du budget disque configuré après nettoyage. | PARTIEL | C5 — Seuil haut et budget global à approfondir |
| CA42 | Déclenchement au seuil haut. | PARTIEL | C5 — Seuil haut et budget global à approfondir |
| CA43 | Arrêt du nettoyage au seuil bas. | PARTIEL | C5 — Seuil bas à vérifier précisément |
| CA44 | Éviction conforme à la politique retenue. | PARTIEL | C5 — Pondération par taille non démontrée |
| CA45 | Éviction indépendante L2/L3. | PARTIEL | C5 — Isolation niveaux non affirmée dans test |
| CA46 | Protection des fichiers actifs. | PASS | C5 — Entrée active protégée |
| CA47 | Reconstruction après suppression intégrale du cache. | PARTIEL | C6 — Suppression par entrée, pas cache intégral |
| CA48 | Disponibilité des métriques internes. | PARTIEL | Code/C6 — Compteurs hits/misses/écritures ; erreurs et mutualisations incomplets |
| CA49 | Qualification ciblée Windows et Linux. | PASS | CI — CI 49364990486 verte Windows/Linux |
| CA50 | Consolidation des preuves et clôture des six écarts POR04. | OUVERT | CI — Six GAP non clôturés |
