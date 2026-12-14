# POR05 — Référentiel fonctionnel original intégral validé

John — Product Manager BMAD 6.12.4 — Projet BB.
Validation du propriétaire : 14 décembre 2026. Publication documentaire uniquement : 160 décisions, 120 critères, 42 arbitrages, 14 stories et 7 campagnes. Les exigences sont approuvées comme référentiel de recette ; aucune preuve technique POR05 n'est revendiquée.

Base : `359b4ca5f008c1fea90bd542ad6c57ff4fe1c660`. GAP25 — API commune ; GAP26 — erreurs et substituts neutres.

## Décisions fonctionnelles

### A — Contrat commun de résolution (GAP25)

| ID | Décision |
|---|---|
| POR05-D01 | Disposer d'un service commun de résolution des portraits. |
| POR05-D02 | Utiliser le même contrat fonctionnel pour les futurs consommateurs Data Studio et jeu. |
| POR05-D03 | Identifier le joueur par son identifiant métier. |
| POR05-D04 | Résoudre le portrait courant à partir des données faisant autorité. |
| POR05-D05 | Distinguer la résolution d'un joueur courant de l'identification d'un rendu immuable. |
| POR05-D06 | Rendre le contrat de résolution versionnable. |
| POR05-D07 | Normaliser les demandes avant leur traitement. |
| POR05-D08 | Déterminer le contexte graphique à partir des données autorisées. |
| POR05-D09 | Interdire les chemins de fichiers arbitraires dans les demandes. |
| POR05-D10 | Retourner un résultat structuré et interprétable sans connaissance du moteur graphique. |

### B — Modes de portrait et persistance (GAP25)

| ID | Décision |
|---|---|
| POR05-D11 | Préserver strictement les 44 champs de `players`. |
| POR05-D12 | Reconnaître explicitement le mode sans portrait. |
| POR05-D13 | Reconnaître explicitement le mode procédural. |
| POR05-D14 | Reconnaître explicitement le mode personnalisé. |
| POR05-D15 | Détecter les situations ambiguës associant configuration et chemin permanent. |
| POR05-D16 | Ne pas résoudre silencieusement les ambiguïtés historiques. |
| POR05-D17 | Réserver `portrait_path` aux portraits personnalisés permanents. |
| POR05-D18 | Ne jamais persister un chemin de cache dans `portrait_path`. |
| POR05-D19 | Ne pas modifier automatiquement `portrait_config` lors d'une résolution. |
| POR05-D20 | Garantir l'absence de mutation des données métier du joueur par le résolveur. |

### C — Résolution des portraits procéduraux (GAP25)

| ID | Décision |
|---|---|
| POR05-D21 | Réutiliser les validateurs qualifiés de POR01. |
| POR05-D22 | Utiliser les choix explicites de la configuration comme source de vérité. |
| POR05-D23 | Ne pas générer une nouvelle identité lors d'une demande de portrait. |
| POR05-D24 | Déléguer la composition au service POR03. |
| POR05-D25 | Déléguer la gestion du cache à POR04. |
| POR05-D26 | Réutiliser les trois empreintes graphiques existantes. |
| POR05-D27 | Exploiter les variantes valides déjà disponibles. |
| POR05-D28 | Régénérer à la demande les variantes absentes selon les règles POR04. |
| POR05-D29 | Ne pas substituer silencieusement une ressource historique indisponible. |
| POR05-D30 | Ne pas remplacer un catalogue indisponible par celui d'une autre espèce ou d'un autre genre. |

### D — Profils de diffusion et portraits personnalisés (GAP25)

| ID | Décision |
|---|---|
| POR05-D31 | Accepter les résolutions 64, 128, 256 et 512 pixels. |
| POR05-D32 | Accepter les profils PNG qualifiés. |
| POR05-D33 | Accepter les profils WebP techniquement qualifiés sans préjuger de leur homologation artistique. |
| POR05-D34 | Retenir PNG comme format fonctionnel par défaut. |
| POR05-D35 | Refuser les résolutions et profils non autorisés. |
| POR05-D36 | Restituer un type de contenu cohérent avec le fichier réellement délivré. |
| POR05-D37 | Résoudre les portraits personnalisés depuis leur stockage permanent autorisé. |
| POR05-D38 | Préserver intégralement le fichier personnalisé original. |
| POR05-D39 | Autoriser des variantes dérivées régénérables sans modifier l'original. |
| POR05-D40 | Ne jamais soumettre le fichier personnalisé original aux mécanismes d'éviction du cache. |

### E — Gestion des erreurs (GAP26)

| ID | Décision |
|---|---|
| POR05-D41 | Définir une taxonomie stable des erreurs fonctionnelles. |
| POR05-D42 | Distinguer les erreurs de demande, de données, de ressources et d'exécution. |
| POR05-D43 | Distinguer l'absence volontaire de portrait d'une erreur technique. |
| POR05-D44 | Distinguer les erreurs temporaires des erreurs durables. |
| POR05-D45 | Ne pas effectuer de tentatives répétitives illimitées. |
| POR05-D46 | Appliquer une temporisation aux erreurs temporaires répétées. |
| POR05-D47 | Ne pas relancer une erreur durable sans changement pertinent ou intervention explicite. |
| POR05-D48 | Conserver les informations nécessaires au diagnostic technique. |
| POR05-D49 | Ne pas exposer les détails internes sensibles aux consommateurs. |
| POR05-D50 | Empêcher la propagation d'un échec individuel aux autres résolutions indépendantes. |

### F — Substituts neutres (GAP26)

| ID | Décision |
|---|---|
| POR05-D51 | Fournir un substitut neutre lorsqu'aucun portrait n'est disponible pour un joueur autorisé. |
| POR05-D52 | Utiliser le substitut en cas de configuration ambiguë ou invalide. |
| POR05-D53 | Utiliser le substitut en cas de ressource historique indisponible. |
| POR05-D54 | Utiliser le substitut après échec définitif d'une résolution procédurale. |
| POR05-D55 | Utiliser le substitut si un portrait personnalisé est absent, corrompu ou inaccessible. |
| POR05-D56 | Retenir initialement un substitut universel ne représentant aucune espèce ni aucun genre. |
| POR05-D57 | Rendre le substitut indépendant du service de composition procédurale. |
| POR05-D58 | Ne jamais enregistrer le substitut comme portrait permanent du joueur. |
| POR05-D59 | Ne jamais publier le substitut sous l'empreinte du portrait véritable. |
| POR05-D60 | Permettre le retour au véritable portrait dès que les conditions de résolution sont rétablies. |

### G — Sécurité, observabilité et qualification (GAP25/GAP26)

| ID | Décision |
|---|---|
| POR05-D61 | Vérifier les droits applicables avant de restituer un portrait. |
| POR05-D62 | Ne pas restituer de substitut en réponse à une demande non autorisée. |
| POR05-D63 | Réutiliser les protections de chemins et de fichiers qualifiées dans POR04. |
| POR05-D64 | Ne jamais exposer directement les chemins internes du serveur. |
| POR05-D65 | Déléguer la mutualisation des demandes graphiques concurrentes à POR04. |
| POR05-D66 | Mesurer les résolutions par mode et par résultat. |
| POR05-D67 | Mesurer séparément les erreurs, les substitutions et les refus. |
| POR05-D68 | Empêcher qu'un substitut temporaire soit considéré comme un rendu immuable définitif. |
| POR05-D69 | Réutiliser les preuves POR01–POR04 pour les composants inchangés. |
| POR05-D70 | Conditionner la clôture de POR05 à la démonstration complète de GAP25 et GAP26. |

### H — Contrat HTTP

| ID | Décision |
|---|---|
| POR05-D71 | Versionner le contrat HTTP dès sa première implémentation. |
| POR05-D72 | Exposer un endpoint de résolution du portrait courant. |
| POR05-D73 | Exposer un endpoint de consultation des métadonnées sans composition. |
| POR05-D74 | Exposer un endpoint de restitution des rendus immuables. |
| POR05-D75 | Retenir une résolution par défaut de 128 pixels. |
| POR05-D76 | Limiter les paramètres aux profils de diffusion autorisés. |
| POR05-D77 | Rejeter les paramètres inconnus, dupliqués ou incompatibles. |
| POR05-D78 | Retenir WebP sans perte par défaut lorsque WebP est demandé. |
| POR05-D79 | Retenir Q85 par défaut lorsque WebP avec perte est explicitement demandé. |
| POR05-D80 | Interdire le remplacement silencieux d'un profil invalide. |

### I — Réponses et identité des rendus

| ID | Décision |
|---|---|
| POR05-D81 | Retourner directement les images sous forme binaire. |
| POR05-D82 | Retourner les erreurs HTTP sous forme JSON structurée. |
| POR05-D83 | Distinguer le mode source du mode effectivement résolu. |
| POR05-D84 | Exposer un statut fonctionnel distinct du code HTTP. |
| POR05-D85 | Retourner HTTP 200 lorsqu'un substitut autorisé est correctement délivré. |
| POR05-D86 | Ne jamais retourner un substitut via l'endpoint d'un rendu immuable. |
| POR05-D87 | Utiliser un identifiant de rendu stable pour un même résultat véritable. |
| POR05-D88 | Ne jamais considérer un identifiant de rendu comme une autorisation d'accès. |
| POR05-D89 | Accepter les demandes HTTP conditionnelles sur les véritables portraits. |
| POR05-D90 | Vérifier les autorisations avant toute réponse HTTP 304. |

### J — Cohérence et protection

| ID | Décision |
|---|---|
| POR05-D91 | Appliquer une politique HTTP privée et avec revalidation aux véritables portraits. |
| POR05-D92 | Interdire le stockage HTTP des substituts, erreurs et métadonnées. |
| POR05-D93 | Interdire le cache HTTP public dans le périmètre POR05. |
| POR05-D94 | Utiliser un instantané métier cohérent durant chaque résolution. |
| POR05-D95 | Préserver les proportions des portraits personnalisés lors du redimensionnement. |
| POR05-D96 | Compléter les portraits personnalisés non carrés par des marges transparentes. |
| POR05-D97 | Identifier les variantes personnalisées à partir du contenu de leur source et du profil demandé. |
| POR05-D98 | Séparer l'espace d'identification des variantes personnalisées de celui des compositions procédurales. |
| POR05-D99 | Protéger l'existence des joueurs et des rendus contre les divulgations non autorisées. |
| POR05-D100 | Vérifier le contrat HTTP sans anticiper l'intégration des consommateurs ni la qualification sous charge. |

### K — Classification et temporisation

| ID | Décision |
|---|---|
| POR05-D101 | Classer les incidents selon leur nature et leur récupérabilité. |
| POR05-D102 | Distinguer une absence normale de portrait d'un échec technique. |
| POR05-D103 | Appliquer une temporisation exponentielle bornée aux incidents temporaires. |
| POR05-D104 | Utiliser des paramètres de temporisation configurables par catégorie d'incident. |
| POR05-D105 | Introduire une variation aléatoire bornée des délais. |
| POR05-D106 | Limiter à une tentative orchestrée par demande API. |
| POR05-D107 | Délivrer immédiatement le substitut pendant une temporisation active. |
| POR05-D108 | Suspendre les tentatives après dix échecs techniques consécutifs pendant cinq minutes. |
| POR05-D109 | Réinitialiser les compteurs après une véritable résolution réussie. |
| POR05-D110 | Suspendre les erreurs durables jusqu'à un changement pertinent ou une réévaluation bornée. |

### L — Résilience et maîtrise des ressources

| ID | Décision |
|---|---|
| POR05-D111 | Introduire un coupe-circuit pour les dépendances techniques défaillantes. |
| POR05-D112 | Distinguer les états CLOSED, OPEN et HALF_OPEN. |
| POR05-D113 | Autoriser une seule tentative de contrôle simultanée en HALF_OPEN. |
| POR05-D114 | Isoler les incidents selon leur véritable périmètre. |
| POR05-D115 | Ne pas ouvrir un coupe-circuit technique à cause d'une erreur métier. |
| POR05-D116 | Maintenir l'accès aux portraits valides indépendants du composant défaillant. |
| POR05-D117 | Conserver un cache négatif local, éphémère et borné. |
| POR05-D118 | Interdire la persistance des états d'erreur dans `players`. |
| POR05-D119 | Appliquer des délais d'exécution configurables et bornés. |
| POR05-D120 | Préserver les traitements partagés utiles à d'autres demandes lors d'un timeout. |

### M — Substitution, récupération et exploitation

| ID | Décision |
|---|---|
| POR05-D121 | Utiliser initialement un substitut visuel universel unique. |
| POR05-D122 | Préparer ses 16 variantes correspondant aux profils autorisés. |
| POR05-D123 | Rendre les substituts indépendants de Python et du cache POR04. |
| POR05-D124 | Vérifier les substituts au démarrage et contrôler leur disponibilité lors de leur utilisation. |
| POR05-D125 | Exclure les substituts de l'éviction du cache graphique. |
| POR05-D126 | Ne jamais utiliser un substitut pour modifier l'identité graphique du joueur. |
| POR05-D127 | Réévaluer les erreurs lorsque leur source pertinente change. |
| POR05-D128 | Autoriser la récupération à la demande sans campagne de régénération automatique. |
| POR05-D129 | Instrumenter séparément les incidents, substitutions, temporisations et récupérations. |
| POR05-D130 | Limiter les diagnostics répétitifs et interdire la divulgation des détails sensibles. |

### N — Identité et autorisations

| ID | Décision |
|---|---|
| POR05-D131 | Réutiliser le contexte d'authentification de BB. |
| POR05-D132 | Interdire un système d'authentification spécifique aux portraits. |
| POR05-D133 | Vérifier les droits pour chaque demande de résolution. |
| POR05-D134 | Déléguer les règles de visibilité des joueurs au domaine métier. |
| POR05-D135 | Refuser par défaut lorsque l'autorisation ne peut être déterminée. |
| POR05-D136 | Exiger une association autorisée entre joueur et rendu immuable. |
| POR05-D137 | Interdire le transfert implicite de droits entre portraits mutualisés. |
| POR05-D138 | Protéger l'existence des joueurs et rendus non divulguables. |
| POR05-D139 | Prendre en compte les révocations lors des demandes ultérieures. |
| POR05-D140 | Exiger une habilitation explicite pour les appels internes. |

### O — Sécurité des ressources graphiques

| ID | Décision |
|---|---|
| POR05-D141 | Séparer les espaces de stockage selon leur caractère permanent ou régénérable. |
| POR05-D142 | Interdire l'accès HTTP direct aux répertoires graphiques privés. |
| POR05-D143 | Interdire les sources graphiques distantes imposées par une demande. |
| POR05-D144 | Réutiliser les protections de chemins POR04. |
| POR05-D145 | Vérifier le format réel des portraits personnalisés. |
| POR05-D146 | Borner la taille et les dimensions des sources personnalisées. |
| POR05-D147 | Limiter initialement les sources aux formats PNG, JPEG et WebP statiques. |
| POR05-D148 | Exclure les métadonnées privées inutiles des variantes délivrées. |
| POR05-D149 | Préserver tout original personnalisé rejeté par les contrôles de lecture. |
| POR05-D150 | Appliquer le principe du moindre privilège aux stockages graphiques. |

### P — Transport et maîtrise des abus

| ID | Décision |
|---|---|
| POR05-D151 | Vérifier l'autorisation avant toute réponse conditionnelle HTTP 304. |
| POR05-D152 | Associer les ETag forts à la représentation effectivement délivrée. |
| POR05-D153 | Interdire l'interprétation d'un contenu sous un type MIME incorrect. |
| POR05-D154 | Restreindre les origines HTTP aux origines autorisées par BB. |
| POR05-D155 | Limiter les demandes générales par identité authentifiée. |
| POR05-D156 | Limiter séparément les demandes nécessitant un traitement coûteux. |
| POR05-D157 | Borner les résolutions coûteuses simultanées par identité. |
| POR05-D158 | Préserver l'accès aux portraits valides indépendants d'une limitation de composition. |
| POR05-D159 | Exclure les secrets d'authentification des journaux techniques. |
| POR05-D160 | Qualifier les contrôles d'accès, les révocations et la résistance aux abus avant clôture de POR05. |

## Critères d'acceptation

| ID | Critère vérifiable |
|---|---|
| CA01 | Un point d'entrée commun résout les différents modes de portrait. |
| CA02 | Le contrat est utilisable indépendamment de l'interface consommatrice. |
| CA03 | Un joueur existant est correctement identifié. |
| CA04 | Un joueur inexistant entraîne un résultat explicite. |
| CA05 | Une demande invalide est rejetée avant composition. |
| CA06 | La version du contrat est identifiable. |
| CA07 | Le résultat indique le mode source et le résultat de résolution. |
| CA08 | Le portrait courant reflète le contexte graphique faisant autorité. |
| CA09 | L'identité logique du joueur est distincte de l'empreinte du rendu. |
| CA10 | Aucun chemin arbitraire fourni par le consommateur n'est accepté. |
| CA11 | Les 44 champs de `players` sont conservés sans changement de schéma. |
| CA12 | NULL/NULL produit le résultat sans portrait. |
| CA13 | Objet/NULL déclenche la résolution procédurale. |
| CA14 | NULL/chemin déclenche la résolution personnalisée. |
| CA15 | Objet/chemin est détecté comme état ambigu. |
| CA16 | Un état ambigu ne provoque aucune suppression de données ou de fichier. |
| CA17 | Aucune résolution ne persiste de chemin de cache dans `portrait_path`. |
| CA18 | Une configuration invalide reste inchangée après traitement. |
| CA19 | Aucune nouvelle identité graphique n'est générée automatiquement. |
| CA20 | Les données métier restent identiques avant et après résolution. |
| CA21 | Les configurations valides sont acceptées par les validateurs POR01 existants. |
| CA22 | Les configurations invalides sont interceptées avant composition. |
| CA23 | Une configuration historique utilise les références exactes attendues. |
| CA24 | Une ressource historique absente n'est pas remplacée silencieusement. |
| CA25 | Une espèce ou un genre indisponible ne déclenche aucune substitution de catalogue. |
| CA26 | Une variante valide en cache est délivrée sans nouvelle composition. |
| CA27 | Une variante absente est obtenue via le service POR04. |
| CA28 | Une corruption récupérable est réparée via POR04. |
| CA29 | Des demandes simultanées équivalentes réutilisent la mutualisation existante. |
| CA30 | Une modification pertinente du contexte sélectionne le rendu approprié. |
| CA31 | Une demande de 64 pixels retourne une image conforme au profil. |
| CA32 | Une demande de 128 pixels retourne une image conforme au profil. |
| CA33 | Une demande de 256 pixels retourne une image conforme au profil. |
| CA34 | Une demande de 512 pixels retourne une image conforme au profil. |
| CA35 | Le format PNG par défaut est correctement appliqué lorsque le format est omis. |
| CA36 | Les profils WebP autorisés sont correctement restitués et identifiés. |
| CA37 | Un profil interdit est rejeté sans traitement graphique. |
| CA38 | Un portrait personnalisé valide est correctement résolu. |
| CA39 | Une variante personnalisée n'altère pas l'empreinte du fichier original. |
| CA40 | Le fichier personnalisé permanent survit aux opérations de nettoyage du cache. |
| CA41 | Une absence volontaire de portrait est distinguée d'une erreur technique. |
| CA42 | Une configuration invalide entraîne un substitut et un diagnostic. |
| CA43 | Une ressource indisponible entraîne un substitut et un diagnostic. |
| CA44 | Un portrait personnalisé absent, invalide ou inaccessible entraîne un substitut approprié. |
| CA45 | Un échec de composition entraîne un substitut sans modifier le joueur. |
| CA46 | Une indisponibilité non récupérable du cache entraîne un résultat contrôlé. |
| CA47 | Les erreurs temporaires sont soumises à une politique de temporisation vérifiable. |
| CA48 | Les erreurs durables ne déclenchent pas de répétitions illimitées. |
| CA49 | Le substitut est disponible sans moteur de composition ni cache fonctionnel. |
| CA50 | Le substitut respecte le profil autorisé et conserve un statut distinct. |
| CA51 | Une demande non autorisée ne retourne aucune image, y compris un substitut. |
| CA52 | Les accès aux chemins non autorisés sont bloqués. |
| CA53 | Aucun chemin interne ni diagnostic sensible n'est exposé au consommateur. |
| CA54 | Aucun substitut n'est enregistré comme portrait permanent ou véritable rendu en cache. |
| CA55 | Le portrait véritable redevient accessible après résolution de l'incident. |
| CA56 | Les compteurs distinguent les succès, absences normales, erreurs et refus. |
| CA57 | L'échec d'une résolution n'empêche pas une résolution indépendante valide. |
| CA58 | L'indisponibilité du substitut est traitée explicitement sans boucle récursive. |
| CA59 | Les nouvelles frontières fonctionnelles sont qualifiées sous Linux et Windows. |
| CA60 | Les preuves des 70 décisions et des 60 critères permettent de clôturer GAP25 et GAP26. |
| CA61 | Les trois endpoints respectent la même logique de résolution. |
| CA62 | Les métadonnées ne déclenchent aucune composition ni matérialisation de variante. |
| CA63 | Une demande sans profil explicite applique PNG 128. |
| CA64 | Les profils WebP appliquent correctement les valeurs par défaut. |
| CA65 | Les paramètres inconnus, dupliqués et incompatibles sont rejetés. |
| CA66 | Les réponses contenant une image possèdent le type de contenu correct. |
| CA67 | Les erreurs HTTP possèdent un corps JSON structuré. |
| CA68 | Les modes source et résolu sont distinguables. |
| CA69 | Un substitut correctement délivré possède le statut HTTP 200 et un code fonctionnel distinct. |
| CA70 | Un rendu immuable indisponible ne retourne jamais de substitut. |
| CA71 | L'identifiant d'un véritable rendu reste stable tant que ses données graphiques restent identiques. |
| CA72 | Un identifiant de rendu valide ne permet pas de contourner les autorisations. |
| CA73 | Une demande conditionnelle valide peut produire HTTP 304. |
| CA74 | Une demande conditionnelle non autorisée ne produit jamais HTTP 304. |
| CA75 | Les directives de cache privé sont correctement appliquées. |
| CA76 | Les substituts, erreurs et métadonnées possèdent une directive `no-store`. |
| CA77 | Une résolution concurrente avec une modification métier utilise un état cohérent. |
| CA78 | Un portrait personnalisé non carré conserve ses proportions et son original. |
| CA79 | Les variantes personnalisées et procédurales ne présentent aucune collision d'espace d'identification. |
| CA80 | Les réponses HTTP ne divulguent pas l'existence d'une ressource protégée. |
| CA81 | Chaque incident testé est associé à une classification correcte. |
| CA82 | Les délais exponentiels respectent les paramètres configurés. |
| CA83 | La variation aléatoire respecte les limites autorisées. |
| CA84 | Une demande pendant la temporisation ne déclenche aucune nouvelle composition. |
| CA85 | La suspension prolongée intervient au seuil d'échecs configuré. |
| CA86 | Un véritable succès réinitialise les compteurs d'échecs concernés. |
| CA87 | Une erreur durable n'entraîne pas de boucle de régénération. |
| CA88 | Le coupe-circuit s'ouvre au seuil technique configuré. |
| CA89 | Une seule tentative simultanée de contrôle est autorisée en HALF_OPEN. |
| CA90 | Un incident indépendant ne bloque pas les autres portraits. |
| CA91 | Une panne Python n'empêche pas la livraison d'un véritable rendu valide en cache. |
| CA92 | Le cache négatif respecte ses plafonds de mémoire et d'entrées. |
| CA93 | Un dépassement de délai produit un résultat contrôlé, sans fichier partiel. |
| CA94 | Les 16 variantes du substitut sont décodables et conformes aux profils demandés. |
| CA95 | Les substituts sont disponibles sans Python ni cache L2/L3. |
| CA96 | Les opérations d'éviction graphique ne suppriment aucun substitut permanent. |
| CA97 | L'indisponibilité du substitut retourne une erreur explicite sans récursion. |
| CA98 | Un changement pertinent de source invalide l'état d'échec correspondant. |
| CA99 | Une récupération restitue le véritable portrait sans mutation des données players. |
| CA100 | Les métriques et journaux démontrent la maîtrise des erreurs, tentatives et récupérations. |
| CA101 | Une demande non authentifiée ne délivre aucun portrait. |
| CA102 | Un joueur visible et autorisé peut être consulté indépendamment de son propriétaire. |
| CA103 | La modification de l'identifiant d'un joueur ne permet pas de contourner ses droits. |
| CA104 | Un rendu non associé au joueur autorisé n'est pas délivré. |
| CA105 | Deux joueurs partageant une empreinte ne partagent pas implicitement leurs autorisations. |
| CA106 | L'existence d'un joueur protégé ne peut être déduite des corps et en-têtes des réponses testées. |
| CA107 | Une révocation est appliquée lors de la demande suivante. |
| CA108 | Une indisponibilité du contrôle d'autorisation provoque un refus contrôlé. |
| CA109 | Les appels internes sans habilitation sont rejetés. |
| CA110 | Les ressources graphiques privées ne sont pas directement accessibles par HTTP. |
| CA111 | Les chemins interdits et sources distantes sont rejetés sans accès externe. |
| CA112 | Les portraits personnalisés dont le format réel est interdit ne sont pas délivrés. |
| CA113 | Les limites de taille, de dimensions et de décodage sont appliquées. |
| CA114 | Les variantes délivrées ne contiennent pas de métadonnées privées inutiles. |
| CA115 | Le rejet d'un portrait personnalisé laisse son original intact. |
| CA116 | Une demande conditionnelle ne contourne ni les droits ni la révocation. |
| CA117 | Les types MIME, les ETag et les en-têtes de sécurité sont conformes au résultat réel. |
| CA118 | Les quotas généraux et spécifiques déclenchent une limitation contrôlée. |
| CA119 | Les limites de concurrence n'empêchent pas la livraison des portraits valides indépendants. |
| CA120 | Les journaux, permissions de stockage et opérations de résolution respectent le principe du moindre privilège. |

**Extension validée de CA60 :** le critère transversal de clôture couvre les 160 décisions, les 120 critères, les 14 stories et les deux GAP. Le libellé original de CA60 ci-dessus est conservé sans réécriture.

## Arbitrages validés

| ID | Arbitrage | Formulation |
|---|---|---|
| A01 | État ambigu | Substitut neutre, sans suppression ni priorité automatique entre les deux modes. |
| A02 | Substitut universel | Un visuel neutre indépendant de l'espèce et du genre. |
| A03 | Format par défaut | PNG ; WebP reste techniquement disponible sans homologation artistique. |
| A04 | Portrait personnalisé | Autoriser les variantes dérivées, mais protéger strictement l'original. |
| A05 | Résolution en lecture seule | Aucune mutation des données players par l'API. |
| A06 | Erreurs temporaires | Temporisation bornée et récupération lorsque la dépendance redevient disponible. |
| A07 | Contrôle d'accès | Aucun substitut retourné en cas de demande interdite. |
| A08 | Non-régression | Réutilisation des preuves acquises, sans campagne historique redondante. |
| API01 | Trois endpoints | Portrait courant, métadonnées et rendu immuable. |
| API02 | Métadonnées sans génération | Observer l'état connu sans déclencher de composition. |
| API03 | Profil par défaut | PNG 128 pixels. |
| API04 | Profils WebP | Sans perte par défaut ; Q85 si compression avec perte demandée. |
| API05 | HTTP 200 pour les substituts | Distinguer le succès HTTP du résultat graphique. |
| API06 | Rendus immuables stricts | Aucun substitut sous l'identifiant d'un véritable rendu. |
| API07 | Cache HTTP conservateur | Privé avec revalidation ; no-store pour les substituts et erreurs. |
| API08 | Portraits personnalisés non carrés | Conserver les proportions et compléter avec des marges transparentes. |
| API09 | Protection contre la divulgation | Masquer l'existence des ressources lorsque les droits l'exigent. |
| API10 | Validation stricte des paramètres | Rejeter toute valeur inconnue, incohérente ou dupliquée. |
| G26-A01 | Classification des erreurs | Six familles et distinction temporaire/durable. |
| G26-A02 | Temporisation exponentielle | Délais configurables, bornés et variation de 0 à 20 %. |
| G26-A03 | Limite par requête | Une seule tentative orchestrée, hors réparation interne POR04. |
| G26-A04 | Suspension prolongée | Cinq minutes après dix échecs consécutifs. |
| G26-A05 | Coupe-circuit | CLOSED, OPEN et HALF_OPEN par dépendance technique. |
| G26-A06 | Cache négatif | 10 000 entrées, 16 Mio et rétention maximale de 24 heures. |
| G26-A07 | Délais d'exécution | File 1 s, résolution 3 s, préparation HTTP 5 s. |
| G26-A08 | Visuel neutre | Silhouette universelle N01, sans distinction d'espèce ou de genre. |
| G26-A09 | Substituts préparés | 16 fichiers autonomes, protégés de l'éviction. |
| G26-A10 | Récupération à la demande | Aucune campagne de régénération en arrière-plan. |
| G26-A11 | Observabilité | Compteurs distincts et limitation des journaux répétitifs. |
| G26-A12 | Qualification ciblée | Horloge simulée, injections et réutilisation des preuves POR04. |
| SEC01 | Authentification commune BB | Aucun nouveau système de comptes ou de jetons. |
| SEC02 | Visibilité métier | Autoriser les portraits adverses lorsque le joueur est consultable. |
| SEC03 | Autorisation par ressource | Contrôle indépendant du joueur et du rendu demandé. |
| SEC04 | Refus par défaut | Aucune image si les droits ne peuvent être déterminés. |
| SEC05 | Confidentialité des joueurs | 404 lorsque leur existence doit rester protégée. |
| SEC06 | Stockages séparés | Originaux, cache, substituts et ressources historiques protégés. |
| SEC07 | Sources personnalisées | PNG/JPEG/WebP statiques, 20 Mio et dimensions maximales 4096 × 4096. |
| SEC08 | Confidentialité des variantes | Réencodage sans métadonnées privées inutiles. |
| SEC09 | Révocation et ETag | Contrôle des droits à chaque nouvelle demande, y compris les 304. |
| SEC10 | Quotas | 600 demandes générales, 120 métadonnées, 60 coûteuses par minute et 4 coûteuses simultanées par identité. |
| SEC11 | Moindre privilège | Lecture seule des données métier et des originaux permanents. |
| SEC12 | Qualification ciblée | 188 scénarios indicatifs, sans rejeu historique redondant. |

## Backlog — 14 stories

Les intitulés et priorités d'origine sont conservés. Les associations de critères ci-dessous sont une aide de traçabilité consolidée, non un nouvel arbitrage.

| ID | Story | Critères associés (indicatifs) | Priorité |
|---|---|---|---|
| POR05-S01 | Contrat commun de résolution | CA01–09, CA61–67 | P0 |
| POR05-S02 | Identification des modes de portrait | CA12–16, CA68 | P0 |
| POR05-S03 | Protection du schéma et des données players | CA11, CA17–20 | P0 |
| POR05-S04 | Validation et résolution procédurale | CA21–25 | P0 |
| POR05-S05 | Intégration du cache POR04 | CA26–29 | P0 |
| POR05-S06 | Résolution du contexte graphique courant | CA08–09, CA30, CA77 | P0 |
| POR05-S07 | Gestion des profils de diffusion | CA31–37, CA63–65 | P0 |
| POR05-S08 | Résolution des portraits personnalisés | CA38–40, CA44, CA78–79, CA112–115 | P0 |
| POR05-S09 | Taxonomie des erreurs | CA41–46, CA69, CA81 | P0 |
| POR05-S10 | Temporisation et récupération | CA47–48, CA55, CA57, CA82–93, CA98–99 | P0 |
| POR05-S11 | Substituts neutres autonomes | CA49–50, CA54, CA58, CA70, CA94–97 | P0 |
| POR05-S12 | Sécurité de la résolution | CA10, CA51–53, CA72–76, CA80, CA101–111, CA116–120 | P0 |
| POR05-S13 | Observabilité fonctionnelle | CA56, CA100, CA120 | P1 |
| POR05-S14 | Qualification et consolidation | CA59–60, CA61–120 | P0 |

Toutes les stories sont requises pour la clôture du lot, y compris S13. La priorité P1 indique uniquement son ordre relatif de réalisation.

## Campagnes définitives

| Campagne | Objet | Scénarios indicatifs | Preuves attendues |
|---|---|---:|---|
| C1 | Contrat et modes | 20 | Contrat HTTP, modes, absence de mutation métier |
| C2 | Intégration | 12 | Intégration POR01–POR04 et véritables portraits natifs |
| C3 | Profils | 24 | Formats, dimensions et protection des originaux personnalisés |
| C4 | Erreurs et substituts | 36 | Taxonomie, injections d'erreurs et 16 substituts |
| C5 | Temporisation et récupération | 32 | Horloge simulée, temporisation, coupe-circuit et récupération |
| C6 | Sécurité et isolation | 48 | Autorisations, révocations, quotas, chemins et isolation |
| C7 | Qualification finale | 16 | Intégration finale Windows/Linux et traçabilité complète |
| **Total** | | **188** | |

Les 188 scénarios sont indicatifs. La couverture démontrée des exigences prime sur le nombre de tests exécutés.

## Paramètres et règles complémentaires validés

### Contrat API

Service interne commun Node.js et interface HTTP. Les chemins exacts peuvent respecter les conventions natives sans modifier la sémantique :
- GET /api/v1/players/:playerId/portrait
- GET /api/v1/players/:playerId/portrait/metadata
- GET /api/v1/players/:playerId/portrait/renders/:renderId

Métadonnées non génératrices ; association autorisée obligatoire des rendus immuables. Reconstruction uniquement avec les références exactes et l'association vérifiable ; jamais de substitut pour un rendu immuable. Pas d'historique exhaustif des associations exigé.

Paramètres : playerId natif ; size 64/128/256/512 (128 par défaut) ; format png/webp (png par défaut) ; lossless true par défaut pour WebP ; quality 85/75 uniquement pour WebP avec perte (85 par défaut). Paramètres inconnus, dupliqués ou incompatibles rejetés. Aucun chemin, graine, configuration alternative ou contexte graphique arbitraire fourni par le client.

Structure logique : contractVersion, playerId, sourceMode, resolvedMode, status, code, profile, renderId, fallback, retryable. Modes : none, procedural, custom, ambiguous ; neutral pour le substitut. Statuts : ready, fallback, not_materialized (métadonnées), rejected, failed. Aucun chemin interne, configuration complète, trace Python ni exception brute exposés.

| portrait_config | portrait_path | Résultat |
|---|---|---|
| NULL | NULL | NO_PORTRAIT, neutre |
| Objet | NULL | Procédural |
| NULL | Chemin permanent | Personnalisé |
| Objet | Chemin permanent | AMBIGUOUS_MODE, neutre, données intactes |

| Code fonctionnel | HTTP portrait courant |
|---|---:|
| OK_PROCEDURAL | 200 |
| OK_CUSTOM | 200 |
| NO_PORTRAIT | 200 |
| AMBIGUOUS_MODE | 200 |
| INVALID_CONFIG | 200 |
| UNSUPPORTED_CATALOGUE | 200 |
| RESOURCE_UNAVAILABLE | 200 |
| CUSTOM_MISSING | 200 |
| CUSTOM_INVALID | 200 |
| CUSTOM_UNAVAILABLE | 200 |
| RENDER_FAILED | 200 |
| CACHE_UNAVAILABLE | 200 |
| SERVICE_BUSY | 200 |
| RESOLUTION_TIMEOUT | 200 |
| INVALID_REQUEST | 400 |
| INVALID_PROFILE | 400 |
| AUTH_REQUIRED | 401 |
| ACCESS_DENIED | 403 si existence divulguable |
| PLAYER_NOT_FOUND | 404 y compris existence protégée |
| RENDER_NOT_FOUND | 404 |
| RATE_LIMITED | 429 |
| INTERNAL_ERROR | 500 |
| FALLBACK_UNAVAILABLE | 503 |
| AUTHORIZATION_UNAVAILABLE | 503 |

HTTP 200 pour un substitut uniquement si le joueur existe, la demande est autorisée et le substitut disponible. HTTP 304 uniquement pour un véritable rendu valide après autorisation. Erreurs HTTP JSON ; images binaires. En-têtes X-BB-Portrait-Source, X-BB-Portrait-Resolved, X-BB-Portrait-Status, X-BB-Portrait-Code. ETag fort lié aux octets effectivement délivrés ; Content-Type réel ; X-Content-Type-Options: nosniff ; Retry-After sur 429/503 si délai connu ; CORS selon origines BB autorisées.

Cache-Control: private, no-cache pour les vrais portraits (courants et immuables) ; no-store pour substituts, métadonnées et erreurs. Aucun cache public. Autorisation avant accès graphique ou 304. Instantané métier cohérent.

### GAP26 — Résilience

Six familles : E1 absence normale ; E2 demande/autorisation ; E3 incohérence des données ; E4 ressource indisponible ; E5 incident technique temporaire ; E6 incident technique durable. La classification interne de la cause détermine la récupération, pas uniquement le code public.

| Incident | Initial | Maximum |
|---|---:|---:|
| Service occupé | 250 ms | 5 s |
| Compositeur temporaire | 1 s | 60 s |
| Timeout | 2 s | 60 s |
| Cache inaccessible | 2 s | 60 s |
| Personnalisé inaccessible | 5 s | 60 s |

Backoff exponentiel borné avec variation positive de 0 à 20 %, plafonnée. Une tentative orchestrée par demande, hors réparation interne POR04. Substitut immédiat pendant temporisation pour portrait courant autorisé ; aucun substitut pour rendu immuable. Après 10 échecs consécutifs, suspension 5 min, puis une tentative de contrôle sur demande pertinente. Réinitialisation après véritable succès. Erreurs durables suspendues jusqu'à changement pertinent ou réévaluation bornée. Aucun traitement automatique systématique en arrière-plan.

Coupe-circuit par dépendance : 5 échecs techniques consécutifs dans 30 s ; ouverture 15 s, puis 30 et 60 s après échecs répétés du contrôle ; une tentative HALF_OPEN simultanée. Erreurs métier exclues. Les vrais rendus valides indépendants restent disponibles.

Cache négatif : local, non persistant, 10 000 entrées et 16 Mio par processus, premier plafond atteint déclenche éviction LRU ; rétention maximale 24 h. États de coupe-circuit séparés et bornés. Aucun Redis obligatoire. Aucun état d'erreur dans players. Invalidation selon source/configuration/ressource/version pertinente, empreinte de composition ou rendu, dépendance technique. Réévaluation à la demande.

Budgets configurables : attente en file 1 s ; résolution interne 3 s ; préparation HTTP 5 s au total avant début de livraison. Budgets imbriqués dans le délai global. Timeout : résultat contrôlé ; annulation possible d'une tâche en attente sans demandeur ; préserver traitements partagés utiles, publication tardive conforme POR04 ; aucun fichier partiel. Les latences P95 de production relèvent de POR07.

Substitut N01 : silhouette universelle sans espèce, genre, équipe ou rareté ; un visuel unique, 16 variantes préfabriquées (4 tailles × 4 profils), ressources déployées vérifiées au démarrage et à l'utilisation, indépendantes de GitHub, Python et L2/L3 ; protégées de l'éviction. Aucun substitut persisté comme portrait ou sous empreinte véritable. Indisponibilité : FALLBACK_UNAVAILABLE, sans récursion. Qualification technique uniquement.

Métriques distinctes : demandes par mode/résultat, succès, absences normales, substitutions, erreurs, retries, retries supprimés, récupérations, timeouts, ouvertures de circuits, refus, substitut indisponible. Pas de dimensions non bornées par joueur/empreinte. Journaux répétitifs agrégés ou limités ; absence normale non traitée comme avertissement.

### Sécurité et portraits personnalisés

Authentification BB existante, autorisation métier par demande, habilitation explicite des appels internes, refus par défaut ; 503 AUTHORIZATION_UNAVAILABLE sans image si contrôle indisponible. Visibilité des adversaires selon règles métier. Révocation à la prochaine demande ; 404 pour existence protégée, corps et en-têtes équivalents à l'inexistant. Les empreintes mutualisées ne transfèrent aucun droit.

Séparer originaux permanents, cache, substituts et ressources historiques. Lecture seule des originaux, données métier et ressources ; écriture contrôlée du cache et des journaux. Refus des chemins arbitraires, traversées, liens dangereux, jonctions Windows non autorisées, fichiers spéciaux et sources distantes. Aucun accès HTTP direct aux répertoires privés.

Sources personnalisées PNG/JPEG/WebP statiques ; 20 Mio ; 4096 × 4096 px ; 16 777 216 pixels maximum. Vérifier format réellement décodé, borner consommation de décodage ; rejeter animation et SVG. Original intact même en cas de rejet. Variantes dérivées réencodées sans métadonnées privées inutiles, proportions conservées, centrage et marges transparentes pour non carrés ; identité dérivée du contenu et profil dans espace distinct du procédural.

Quotas configurables cumulés : 600 demandes générales/min/identité, 120 métadonnées/min/identité, 60 demandes coûteuses/min/identité, 4 résolutions coûteuses simultanées/identité ; pool POR03 et file globale bornée. HTTP 429 pour quota explicite. Une limitation de composition ne bloque pas les vrais portraits déjà disponibles si quota général respecté. Aucun secret d'authentification dans les journaux.

## Invariants, exclusions et clôture

Préserver les 44 champs players, ne jamais persister un chemin de cache dans portrait_path, ne jamais modifier automatiquement portrait_config, protéger les originaux personnalisés et les références historiques exactes. Réutiliser POR01–POR04 et R1/R2/R3 pour les composants inchangés. Aucun rejeu historique redondant ; tests paramétrés, injections contrôlées et horloge simulée. Ne rouvrir POR04 qu'en présence d'un écart démontré.

Hors périmètre : POR06–POR08, intégration effective Data Studio, qualification complète sous charge et objectifs de latence de production, homologation graphique/WebP, production catalogues féminins, migration des données ambiguës, générateur complet de joueurs, nouveau moteur graphique, mise en production.

Clôture technique uniquement après traçabilité des 160 décisions, 120 critères, 14 stories, sept campagnes et GAP25/GAP26, preuves Linux/Windows conformes, dossier versionné et vérification du commit distant. CA60 conserve son libellé original et son extension validée.

## Sources figées

- [Clôture POR04](https://github.com/JeanLamora75/BB/commit/359b4ca5f008c1fea90bd542ad6c57ff4fe1c660)
- [Qualification POR04](https://github.com/JeanLamora75/BB/blob/359b4ca5f008c1fea90bd542ad6c57ff4fe1c660/docs/architecture/por04/qualification.md)
- [Transmission POR05](https://github.com/JeanLamora75/BB/blob/359b4ca5f008c1fea90bd542ad6c57ff4fe1c660/docs/architecture/por04/transmission-por05.md)
- [PL07.3](https://github.com/JeanLamora75/BB/tree/359b4ca5f008c1fea90bd542ad6c57ff4fe1c660/docs/architecture/pl07-3)
- [CI finale POR04](https://github.com/JeanLamora75/BB/actions/runs/49383162089)

Provenance des formulations : conversation de qualification fonctionnelle POR05, validations successives du propriétaire. Les sections de paramètres et règles complémentaires ci-dessus sont une consolidation documentaire des arbitrages, et non de nouveaux identifiants ni de nouvelles exigences.
