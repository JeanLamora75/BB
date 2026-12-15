# POR05 — Matrice d’acceptation

Formulations originales extraites sans modification du référentiel fonctionnel validé (blob 8ce0e1902f25847d5e19a3325aade62d82355fc5). Statut OUVERT : aucune preuve individuelle imputée sans revue. CI initiale 49390433706 acquise pour les modules initiaux uniquement.

| ID | Formulation originale | Verdict | Preuve individuelle |
|---|---|---|---|
| CA01 | Un point d'entrée commun résout les différents modes de portrait. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Résolveur et modes. |
| CA02 | Le contrat est utilisable indépendamment de l'interface consommatrice. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Dépendances injectées, sans UI. |
| CA03 | Un joueur existant est correctement identifié. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. UUID métier identifié sur HTTP réel. |
| CA04 | Un joueur inexistant entraîne un résultat explicite. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. Joueur inexistant : HTTP 404. |
| CA05 | Une demande invalide est rejetée avant composition. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Profil invalide rejeté en amont. |
| CA06 | La version du contrat est identifiable. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Version route et contrat. |
| CA07 | Le résultat indique le mode source et le résultat de résolution. | VALIDÉ | CI GAP26 modes/statuts. |
| CA08 | Le portrait courant reflète le contexte graphique faisant autorité. | PARTIEL | Contexte autorisé incomplet dans adaptateur studio. |
| CA09 | L'identité logique du joueur est distincte de l'empreinte du rendu. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Identifiant joueur et rendu séparés. |
| CA10 | Aucun chemin arbitraire fourni par le consommateur n'est accepté. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. path interdit. |
| CA11 | Les 44 champs de `players` sont conservés sans changement de schéma. | OUVERT | À établir |
| CA12 | NULL/NULL produit le résultat sans portrait. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. none. |
| CA13 | Objet/NULL déclenche la résolution procédurale. | VALIDÉ | CI 49470772509 Linux, 49471130352 Windows et 49473183264 (scénario R26-04 réussi) : intégration native, HTTP et publication L3. |
| CA14 | NULL/chemin déclenche la résolution personnalisée. | VALIDÉ | CI 49473873115. |
| CA15 | Objet/chemin est détecté comme état ambigu. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. ambiguous. |
| CA16 | Un état ambigu ne provoque aucune suppression de données ou de fichier. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Snapshot ambigu intact. |
| CA17 | Aucune résolution ne persiste de chemin de cache dans `portrait_path`. | VALIDÉ | CI GAP26 49472556846 et 49473183264, aucune mutation. |
| CA18 | Une configuration invalide reste inchangée après traitement. | VALIDÉ | CI 49472556846 : configuration intacte. |
| CA19 | Aucune nouvelle identité graphique n'est générée automatiquement. | VALIDÉ | Revue du pont sans génération ; CI 49470772509 Linux, 49471130352 Windows et 49473183264 (scénario R26-04 réussi) : intégration native, HTTP et publication L3. |
| CA20 | Les données métier restent identiques avant et après résolution. | VALIDÉ | CI 49470772509 Linux, 49471130352 Windows et 49473183264 (scénario R26-04 réussi) : intégration native, HTTP et publication L3. Snapshot intact. |
| CA21 | Les configurations valides sont acceptées par les validateurs POR01 existants. | PARTIEL | CI 49470772509 Linux, 49471130352 Windows et 49473183264 (scénario R26-04 réussi) : intégration native, HTTP et publication L3. Trace validation POR01 à préciser. |
| CA22 | Les configurations invalides sont interceptées avant composition. | PARTIEL | INVALID_CONFIG injecté ; frontière validation native restante. |
| CA23 | Une configuration historique utilise les références exactes attendues. | PARTIEL | POR04 qualification.md, CI 49383162089, C1–C6 ; réutilisation des composants inchangés, sans rejeu. Exactitude historique native ; exposition API à qualifier. |
| CA24 | Une ressource historique absente n'est pas remplacée silencieusement. | PARTIEL | POR04 qualification.md, CI 49383162089, C1–C6 ; réutilisation des composants inchangés, sans rejeu. Absence de substitution native ; frontière API restante. |
| CA25 | Une espèce ou un genre indisponible ne déclenche aucune substitution de catalogue. | PARTIEL | POR04 qualification.md, CI 49383162089, C1–C6 ; réutilisation des composants inchangés, sans rejeu. Catalogue exact natif ; frontière API restante. |
| CA26 | Une variante valide en cache est délivrée sans nouvelle composition. | VALIDÉ | CI CA91 49398001638 et intégrations HTTP acquises. |
| CA27 | Une variante absente est obtenue via le service POR04. | VALIDÉ | CI 49470772509 Linux, 49471130352 Windows et 49473183264 (scénario R26-04 réussi) : intégration native, HTTP et publication L3. |
| CA28 | Une corruption récupérable est réparée via POR04. | VALIDÉ | POR04 qualification.md, CI 49383162089, C1–C6 ; réutilisation des composants inchangés, sans rejeu. C4 réparation native inchangée. |
| CA29 | Des demandes simultanées équivalentes réutilisent la mutualisation existante. | VALIDÉ | POR04 qualification.md, CI 49383162089, C1–C6 ; réutilisation des composants inchangés, sans rejeu. C3 mutualisation native inchangée ; pont délègue. |
| CA30 | Une modification pertinente du contexte sélectionne le rendu approprié. | PARTIEL | Contexte faisant autorité à qualifier. |
| CA31 | Une demande de 64 pixels retourne une image conforme au profil. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. 64 pixels, quatre profils natifs sur HTTP. |
| CA32 | Une demande de 128 pixels retourne une image conforme au profil. | VALIDÉ | CI 49470772509 Linux, 49471130352 Windows et 49473183264 (scénario R26-04 réussi) : intégration native, HTTP et publication L3. PNG128. |
| CA33 | Une demande de 256 pixels retourne une image conforme au profil. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. 256 pixels, quatre profils natifs sur HTTP. |
| CA34 | Une demande de 512 pixels retourne une image conforme au profil. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. 512 pixels, quatre profils natifs sur HTTP. |
| CA35 | Le format PNG par défaut est correctement appliqué lorsque le format est omis. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. PNG par défaut. |
| CA36 | Les profils WebP autorisés sont correctement restitués et identifiés. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. WebP lossless/Q85/Q75 aux quatre tailles, décodage et identité. |
| CA37 | Un profil interdit est rejeté sans traitement graphique. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Rejet avant traitement. |
| CA38 | Un portrait personnalisé valide est correctement résolu. | VALIDÉ | CI 49473873115. |
| CA39 | Une variante personnalisée n'altère pas l'empreinte du fichier original. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. CI 49473873115 : original intact. |
| CA40 | Le fichier personnalisé permanent survit aux opérations de nettoyage du cache. | VALIDÉ | POR04 qualification.md, CI 49383162089, C1–C6 ; réutilisation des composants inchangés, sans rejeu. C4 originaux protégés. |
| CA41 | Une absence volontaire de portrait est distinguée d'une erreur technique. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-03 absence/incident. |
| CA42 | Une configuration invalide entraîne un substitut et un diagnostic. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-01 INVALID_CONFIG et suppression. |
| CA43 | Une ressource indisponible entraîne un substitut et un diagnostic. | VALIDÉ | CI 49472556846 Linux/Windows 4/4 chacun ; injections contrôlées, exclusivité, budget, absence de mutation et substitution selon exigence.  |
| CA44 | Un portrait personnalisé absent, invalide ou inaccessible entraîne un substitut approprié. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). CUSTOM_UNAVAILABLE injecté dans 49472556846. |
| CA45 | Un échec de composition entraîne un substitut sans modifier le joueur. | VALIDÉ | CI 49472556846 Linux/Windows 4/4 chacun ; injections contrôlées, exclusivité, budget, absence de mutation et substitution selon exigence.  |
| CA46 | Une indisponibilité non récupérable du cache entraîne un résultat contrôlé. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-01 CACHE_UNAVAILABLE contrôlé. |
| CA47 | Les erreurs temporaires sont soumises à une politique de temporisation vérifiable. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; backoff cinq catégories. |
| CA48 | Les erreurs durables ne déclenchent pas de répétitions illimitées. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). |
| CA49 | Le substitut est disponible sans moteur de composition ni cache fonctionnel. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| CA50 | Le substitut respecte le profil autorisé et conserve un statut distinct. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). CI N01 49394270340 : 16 profils ; statut fallback distinct dans 49472556846. |
| CA51 | Une demande non autorisée ne retourne aucune image, y compris un substitut. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| CA52 | Les accès aux chemins non autorisés sont bloqués. | PARTIEL | POR04 qualification.md, CI 49383162089, C1–C6 ; réutilisation des composants inchangés, sans rejeu. Node readCustom à qualifier. |
| CA53 | Aucun chemin interne ni diagnostic sensible n'est exposé au consommateur. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| CA54 | Aucun substitut n'est enregistré comme portrait permanent ou véritable rendu en cache. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Revue du chemin fallback sans écriture métier/cache. |
| CA55 | Le portrait véritable redevient accessible après résolution de l'incident. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-01 retour ready. |
| CA56 | Les compteurs distinguent les succès, absences normales, erreurs et refus. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Compteurs succès, absence, erreur, refus distincts. |
| CA57 | L'échec d'une résolution n'empêche pas une résolution indépendante valide. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. |
| CA58 | L'indisponibilité du substitut est traitée explicitement sans boucle récursive. | VALIDÉ | CI 49472556846 Linux/Windows 4/4 chacun ; injections contrôlées, exclusivité, budget, absence de mutation et substitution selon exigence.  |
| CA59 | Les nouvelles frontières fonctionnelles sont qualifiées sous Linux et Windows. | OUVERT | À établir |
| CA60 | Les preuves des 70 décisions et des 60 critères permettent de clôturer GAP25 et GAP26. | OUVERT | À établir |
| CA61 | Les trois endpoints respectent la même logique de résolution. | PARTIEL | Routes et résolveur commun ; HTTP trois endpoints à qualifier. |
| CA62 | Les métadonnées ne déclenchent aucune composition ni matérialisation de variante. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Métadonnées sans matérialisation. |
| CA63 | Une demande sans profil explicite applique PNG 128. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. PNG128. |
| CA64 | Les profils WebP appliquent correctement les valeurs par défaut. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. Valeurs WebP par défaut vérifiées par empreinte des octets. |
| CA65 | Les paramètres inconnus, dupliqués et incompatibles sont rejetés. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Paramètres rejetés. |
| CA66 | Les réponses contenant une image possèdent le type de contenu correct. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. MIME réel et dimensions vérifiés. |
| CA67 | Les erreurs HTTP possèdent un corps JSON structuré. | VALIDÉ | CI 49475634350, jobs 152306405156 Linux et 152306404796 Windows, 2/2 chacun, 16 profils natifs sur trois endpoints, zéro matérialisation HTTP. Erreurs structurées HTTP 400/404/500. |
| CA68 | Les modes source et résolu sont distinguables. | VALIDÉ | CI GAP26 modes et statuts. |
| CA69 | Un substitut correctement délivré possède le statut HTTP 200 et un code fonctionnel distinct. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| CA70 | Un rendu immuable indisponible ne retourne jamais de substitut. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Revue du chemin immutable. |
| CA71 | L'identifiant d'un véritable rendu reste stable tant que ses données graphiques restent identiques. | VALIDÉ | POR04 qualification.md, CI 49383162089, C1–C6 ; réutilisation des composants inchangés, sans rejeu. CI CA91 stabilité. |
| CA72 | Un identifiant de rendu valide ne permet pas de contourner les autorisations. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Association obligatoire. |
| CA73 | Une demande conditionnelle valide peut produire HTTP 304. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. 304 résolveur. |
| CA74 | Une demande conditionnelle non autorisée ne produit jamais HTTP 304. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Refus avant 304. |
| CA75 | Les directives de cache privé sont correctement appliquées. | VALIDÉ | CI 49470772509 Linux, 49471130352 Windows et 49473183264 (scénario R26-04 réussi) : intégration native, HTTP et publication L3. Directive privée. |
| CA76 | Les substituts, erreurs et métadonnées possèdent une directive `no-store`. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Revue des réponses no-store. |
| CA77 | Une résolution concurrente avec une modification métier utilise un état cohérent. | PARTIEL | Snapshot unique mais contexte réévalué. |
| CA78 | Un portrait personnalisé non carré conserve ses proportions et son original. | VALIDÉ | CI 49390433706 : 30/30 Linux et Windows ; tests contractuels initiaux. Proportions et original. |
| CA79 | Les variantes personnalisées et procédurales ne présentent aucune collision d'espace d'identification. | PARTIEL | Domaine custom-v1 ; preuve de séparation restante. |
| CA80 | Les réponses HTTP ne divulguent pas l'existence d'une ressource protégée. | PARTIEL | Comparaison HTTP protégé/inexistant restante. |
| CA81 | Chaque incident testé est associé à une classification correcte. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. Classification des incidents injectés uniquement. |
| CA82 | Les délais exponentiels respectent les paramètres configurés. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; backoff cinq catégories. |
| CA83 | La variation aléatoire respecte les limites autorisées. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; jitter extrêmes. |
| CA84 | Une demande pendant la temporisation ne déclenche aucune nouvelle composition. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; suppression de nouvelle tentative. |
| CA85 | La suspension prolongée intervient au seuil d'échecs configuré. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; suspension au dixième échec. |
| CA86 | Un véritable succès réinitialise les compteurs d'échecs concernés. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; success efface état négatif. |
| CA87 | Une erreur durable n'entraîne pas de boucle de régénération. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; durable TTL et suppression. |
| CA88 | Le coupe-circuit s'ouvre au seuil technique configuré. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; seuil circuit 5/30s. |
| CA89 | Une seule tentative simultanée de contrôle est autorisée en HALF_OPEN. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; HALF_OPEN exclusif. |
| CA90 | Un incident indépendant ne bloque pas les autres portraits. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. |
| CA91 | Une panne Python n'empêche pas la livraison d'un véritable rendu valide en cache. | VALIDÉ | CI 49398001638 (L3), 49399600919 (redémarrage), 49470772488 (configuration), 49470772509 Linux et 49471130352 Windows (HTTP natif), 49471486688 Linux/Windows (échec réel de la sonde, repli authentifié, rejet falsification/absence). R26-05 clôturé par preuves complémentaires ; panne du processus avec fichiers runtime intacts. |
| CA92 | Le cache négatif respecte ses plafonds de mémoire et d'entrées. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; LRU et plafonds comptabilisés. |
| CA93 | Un dépassement de délai produit un résultat contrôlé, sans fichier partiel. | VALIDÉ | CI 49473183264, jobs 152298341443 Linux et 152298341751 Windows : scénario R26-04 réussi, publication L3 native après timeout, SHA-256 et octets vérifiés, aucun temporaire résiduel, relecture conforme, joueur inchangé ; preuve atomique POR04 réutilisée. |
| CA94 | Les 16 variantes du substitut sont décodables et conformes aux profils demandés. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| CA95 | Les substituts sont disponibles sans Python ni cache L2/L3. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| CA96 | Les opérations d'éviction graphique ne suppriment aucun substitut permanent. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| CA97 | L'indisponibilité du substitut retourne une erreur explicite sans récursion. | VALIDÉ | CI 49472556846 Linux/Windows 4/4 chacun ; injections contrôlées, exclusivité, budget, absence de mutation et substitution selon exigence.  |
| CA98 | Un changement pertinent de source invalide l'état d'échec correspondant. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). |
| CA99 | Une récupération restitue le véritable portrait sans mutation des données players. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). Original et révision conservés ; CI 49473183264 publication native sans mutation. |
| CA100 | Les métriques et journaux démontrent la maîtrise des erreurs, tentatives et récupérations. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. Compteurs et journaux agrégés démontrés par preuves complémentaires. |
| CA101 | Une demande non authentifiée ne délivre aucun portrait. | OUVERT | À établir |
| CA102 | Un joueur visible et autorisé peut être consulté indépendamment de son propriétaire. | OUVERT | À établir |
| CA103 | La modification de l'identifiant d'un joueur ne permet pas de contourner ses droits. | OUVERT | À établir |
| CA104 | Un rendu non associé au joueur autorisé n'est pas délivré. | OUVERT | À établir |
| CA105 | Deux joueurs partageant une empreinte ne partagent pas implicitement leurs autorisations. | OUVERT | À établir |
| CA106 | L'existence d'un joueur protégé ne peut être déduite des corps et en-têtes des réponses testées. | OUVERT | À établir |
| CA107 | Une révocation est appliquée lors de la demande suivante. | OUVERT | À établir |
| CA108 | Une indisponibilité du contrôle d'autorisation provoque un refus contrôlé. | OUVERT | À établir |
| CA109 | Les appels internes sans habilitation sont rejetés. | OUVERT | À établir |
| CA110 | Les ressources graphiques privées ne sont pas directement accessibles par HTTP. | OUVERT | À établir |
| CA111 | Les chemins interdits et sources distantes sont rejetés sans accès externe. | OUVERT | À établir |
| CA112 | Les portraits personnalisés dont le format réel est interdit ne sont pas délivrés. | OUVERT | À établir |
| CA113 | Les limites de taille, de dimensions et de décodage sont appliquées. | OUVERT | À établir |
| CA114 | Les variantes délivrées ne contiennent pas de métadonnées privées inutiles. | OUVERT | À établir |
| CA115 | Le rejet d'un portrait personnalisé laisse son original intact. | OUVERT | À établir |
| CA116 | Une demande conditionnelle ne contourne ni les droits ni la révocation. | OUVERT | À établir |
| CA117 | Les types MIME, les ETag et les en-têtes de sécurité sont conformes au résultat réel. | OUVERT | À établir |
| CA118 | Les quotas généraux et spécifiques déclenchent une limitation contrôlée. | OUVERT | À établir |
| CA119 | Les limites de concurrence n'empêchent pas la livraison des portraits valides indépendants. | OUVERT | À établir |
| CA120 | Les journaux, permissions de stockage et opérations de résolution respectent le principe du moindre privilège. | OUVERT | À établir |
