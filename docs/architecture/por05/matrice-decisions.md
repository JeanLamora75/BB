# POR05 — Matrice des décisions

Formulations originales extraites sans modification du référentiel fonctionnel validé (blob 8ce0e1902f25847d5e19a3325aade62d82355fc5). Statut OUVERT : aucune preuve individuelle imputée sans revue. CI initiale 49390433706 acquise pour les modules initiaux uniquement.

| ID | Formulation originale | Verdict | Preuve individuelle |
|---|---|---|---|
| POR05-D01 | Disposer d'un service commun de résolution des portraits. | OUVERT | À établir |
| POR05-D02 | Utiliser le même contrat fonctionnel pour les futurs consommateurs Data Studio et jeu. | OUVERT | À établir |
| POR05-D03 | Identifier le joueur par son identifiant métier. | OUVERT | À établir |
| POR05-D04 | Résoudre le portrait courant à partir des données faisant autorité. | OUVERT | À établir |
| POR05-D05 | Distinguer la résolution d'un joueur courant de l'identification d'un rendu immuable. | OUVERT | À établir |
| POR05-D06 | Rendre le contrat de résolution versionnable. | OUVERT | À établir |
| POR05-D07 | Normaliser les demandes avant leur traitement. | OUVERT | À établir |
| POR05-D08 | Déterminer le contexte graphique à partir des données autorisées. | OUVERT | À établir |
| POR05-D09 | Interdire les chemins de fichiers arbitraires dans les demandes. | OUVERT | À établir |
| POR05-D10 | Retourner un résultat structuré et interprétable sans connaissance du moteur graphique. | OUVERT | À établir |
| POR05-D11 | Préserver strictement les 44 champs de `players`. | OUVERT | À établir |
| POR05-D12 | Reconnaître explicitement le mode sans portrait. | OUVERT | À établir |
| POR05-D13 | Reconnaître explicitement le mode procédural. | OUVERT | À établir |
| POR05-D14 | Reconnaître explicitement le mode personnalisé. | OUVERT | À établir |
| POR05-D15 | Détecter les situations ambiguës associant configuration et chemin permanent. | OUVERT | À établir |
| POR05-D16 | Ne pas résoudre silencieusement les ambiguïtés historiques. | OUVERT | À établir |
| POR05-D17 | Réserver `portrait_path` aux portraits personnalisés permanents. | OUVERT | À établir |
| POR05-D18 | Ne jamais persister un chemin de cache dans `portrait_path`. | OUVERT | À établir |
| POR05-D19 | Ne pas modifier automatiquement `portrait_config` lors d'une résolution. | OUVERT | À établir |
| POR05-D20 | Garantir l'absence de mutation des données métier du joueur par le résolveur. | OUVERT | À établir |
| POR05-D21 | Réutiliser les validateurs qualifiés de POR01. | OUVERT | À établir |
| POR05-D22 | Utiliser les choix explicites de la configuration comme source de vérité. | OUVERT | À établir |
| POR05-D23 | Ne pas générer une nouvelle identité lors d'une demande de portrait. | OUVERT | À établir |
| POR05-D24 | Déléguer la composition au service POR03. | OUVERT | À établir |
| POR05-D25 | Déléguer la gestion du cache à POR04. | OUVERT | À établir |
| POR05-D26 | Réutiliser les trois empreintes graphiques existantes. | OUVERT | À établir |
| POR05-D27 | Exploiter les variantes valides déjà disponibles. | OUVERT | À établir |
| POR05-D28 | Régénérer à la demande les variantes absentes selon les règles POR04. | OUVERT | À établir |
| POR05-D29 | Ne pas substituer silencieusement une ressource historique indisponible. | OUVERT | À établir |
| POR05-D30 | Ne pas remplacer un catalogue indisponible par celui d'une autre espèce ou d'un autre genre. | OUVERT | À établir |
| POR05-D31 | Accepter les résolutions 64, 128, 256 et 512 pixels. | OUVERT | À établir |
| POR05-D32 | Accepter les profils PNG qualifiés. | OUVERT | À établir |
| POR05-D33 | Accepter les profils WebP techniquement qualifiés sans préjuger de leur homologation artistique. | OUVERT | À établir |
| POR05-D34 | Retenir PNG comme format fonctionnel par défaut. | OUVERT | À établir |
| POR05-D35 | Refuser les résolutions et profils non autorisés. | OUVERT | À établir |
| POR05-D36 | Restituer un type de contenu cohérent avec le fichier réellement délivré. | OUVERT | À établir |
| POR05-D37 | Résoudre les portraits personnalisés depuis leur stockage permanent autorisé. | OUVERT | À établir |
| POR05-D38 | Préserver intégralement le fichier personnalisé original. | OUVERT | À établir |
| POR05-D39 | Autoriser des variantes dérivées régénérables sans modifier l'original. | OUVERT | À établir |
| POR05-D40 | Ne jamais soumettre le fichier personnalisé original aux mécanismes d'éviction du cache. | OUVERT | À établir |
| POR05-D41 | Définir une taxonomie stable des erreurs fonctionnelles. | VALIDÉ | CI 49475029964, jobs 152304409039 Linux et 152304408625 Windows, 4/4 chacun, aucun échec ni skip ; commit 11af106d203c7731a4a42ae5d5f5cb529f7644fc. Six familles E1–E6 explicites, codes publics stables ; test de classification représentatif. |
| POR05-D42 | Distinguer les erreurs de demande, de données, de ressources et d'exécution. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. |
| POR05-D43 | Distinguer l'absence volontaire de portrait d'une erreur technique. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-03 absence/incident. |
| POR05-D44 | Distinguer les erreurs temporaires des erreurs durables. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). |
| POR05-D45 | Ne pas effectuer de tentatives répétitives illimitées. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; one attempted resolution then suppression. |
| POR05-D46 | Appliquer une temporisation aux erreurs temporaires répétées. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; backoff et suppression. |
| POR05-D47 | Ne pas relancer une erreur durable sans changement pertinent ou intervention explicite. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). |
| POR05-D48 | Conserver les informations nécessaires au diagnostic technique. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. Compteurs bornés phase/dépendance et diagnostics agrégés. |
| POR05-D49 | Ne pas exposer les détails internes sensibles aux consommateurs. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| POR05-D50 | Empêcher la propagation d'un échec individuel aux autres résolutions indépendantes. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. Isolation cache/custom et lecture indépendante acquises précédemment. |
| POR05-D51 | Fournir un substitut neutre lorsqu'aucun portrait n'est disponible pour un joueur autorisé. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| POR05-D52 | Utiliser le substitut en cas de configuration ambiguë ou invalide. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| POR05-D53 | Utiliser le substitut en cas de ressource historique indisponible. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| POR05-D54 | Utiliser le substitut après échec définitif d'une résolution procédurale. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| POR05-D55 | Utiliser le substitut si un portrait personnalisé est absent, corrompu ou inaccessible. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). CUSTOM_UNAVAILABLE injecté dans 49472556846. |
| POR05-D56 | Retenir initialement un substitut universel ne représentant aucune espèce ni aucun genre. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| POR05-D57 | Rendre le substitut indépendant du service de composition procédurale. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| POR05-D58 | Ne jamais enregistrer le substitut comme portrait permanent du joueur. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Revue : fallback appelle uniquement neutral, aucune écriture métier. |
| POR05-D59 | Ne jamais publier le substitut sous l'empreinte du portrait véritable. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). renderId null, no-store et aucun ETag. |
| POR05-D60 | Permettre le retour au véritable portrait dès que les conditions de résolution sont rétablies. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-01 récupération après temporisation. |
| POR05-D61 | Vérifier les droits applicables avant de restituer un portrait. | OUVERT | À établir |
| POR05-D62 | Ne pas restituer de substitut en réponse à une demande non autorisée. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Autorisation avant fallback. |
| POR05-D63 | Réutiliser les protections de chemins et de fichiers qualifiées dans POR04. | OUVERT | À établir |
| POR05-D64 | Ne jamais exposer directement les chemins internes du serveur. | OUVERT | À établir |
| POR05-D65 | Déléguer la mutualisation des demandes graphiques concurrentes à POR04. | OUVERT | À établir |
| POR05-D66 | Mesurer les résolutions par mode et par résultat. | VALIDÉ | CI 49475029964, jobs 152304409039 Linux et 152304408625 Windows, 4/4 chacun, aucun échec ni skip ; commit 11af106d203c7731a4a42ae5d5f5cb529f7644fc. Compteurs croisés bornés à 25 combinaisons ; test des quatre modes, métadonnées et erreur avant identification. |
| POR05-D67 | Mesurer séparément les erreurs, les substitutions et les refus. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Compteurs distincts dans le résolveur. |
| POR05-D68 | Empêcher qu'un substitut temporaire soit considéré comme un rendu immuable définitif. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Revue : immutable refuse le substitut. |
| POR05-D69 | Réutiliser les preuves POR01–POR04 pour les composants inchangés. | OUVERT | À établir |
| POR05-D70 | Conditionner la clôture de POR05 à la démonstration complète de GAP25 et GAP26. | OUVERT | À établir |
| POR05-D71 | Versionner le contrat HTTP dès sa première implémentation. | OUVERT | À établir |
| POR05-D72 | Exposer un endpoint de résolution du portrait courant. | OUVERT | À établir |
| POR05-D73 | Exposer un endpoint de consultation des métadonnées sans composition. | OUVERT | À établir |
| POR05-D74 | Exposer un endpoint de restitution des rendus immuables. | OUVERT | À établir |
| POR05-D75 | Retenir une résolution par défaut de 128 pixels. | OUVERT | À établir |
| POR05-D76 | Limiter les paramètres aux profils de diffusion autorisés. | OUVERT | À établir |
| POR05-D77 | Rejeter les paramètres inconnus, dupliqués ou incompatibles. | OUVERT | À établir |
| POR05-D78 | Retenir WebP sans perte par défaut lorsque WebP est demandé. | OUVERT | À établir |
| POR05-D79 | Retenir Q85 par défaut lorsque WebP avec perte est explicitement demandé. | OUVERT | À établir |
| POR05-D80 | Interdire le remplacement silencieux d'un profil invalide. | OUVERT | À établir |
| POR05-D81 | Retourner directement les images sous forme binaire. | OUVERT | À établir |
| POR05-D82 | Retourner les erreurs HTTP sous forme JSON structurée. | OUVERT | À établir |
| POR05-D83 | Distinguer le mode source du mode effectivement résolu. | OUVERT | À établir |
| POR05-D84 | Exposer un statut fonctionnel distinct du code HTTP. | OUVERT | À établir |
| POR05-D85 | Retourner HTTP 200 lorsqu'un substitut autorisé est correctement délivré. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| POR05-D86 | Ne jamais retourner un substitut via l'endpoint d'un rendu immuable. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Revue du chemin immutable. |
| POR05-D87 | Utiliser un identifiant de rendu stable pour un même résultat véritable. | OUVERT | À établir |
| POR05-D88 | Ne jamais considérer un identifiant de rendu comme une autorisation d'accès. | OUVERT | À établir |
| POR05-D89 | Accepter les demandes HTTP conditionnelles sur les véritables portraits. | OUVERT | À établir |
| POR05-D90 | Vérifier les autorisations avant toute réponse HTTP 304. | OUVERT | À établir |
| POR05-D91 | Appliquer une politique HTTP privée et avec revalidation aux véritables portraits. | OUVERT | À établir |
| POR05-D92 | Interdire le stockage HTTP des substituts, erreurs et métadonnées. | OUVERT | À établir |
| POR05-D93 | Interdire le cache HTTP public dans le périmètre POR05. | OUVERT | À établir |
| POR05-D94 | Utiliser un instantané métier cohérent durant chaque résolution. | OUVERT | À établir |
| POR05-D95 | Préserver les proportions des portraits personnalisés lors du redimensionnement. | OUVERT | À établir |
| POR05-D96 | Compléter les portraits personnalisés non carrés par des marges transparentes. | OUVERT | À établir |
| POR05-D97 | Identifier les variantes personnalisées à partir du contenu de leur source et du profil demandé. | OUVERT | À établir |
| POR05-D98 | Séparer l'espace d'identification des variantes personnalisées de celui des compositions procédurales. | OUVERT | À établir |
| POR05-D99 | Protéger l'existence des joueurs et des rendus contre les divulgations non autorisées. | OUVERT | À établir |
| POR05-D100 | Vérifier le contrat HTTP sans anticiper l'intégration des consommateurs ni la qualification sous charge. | OUVERT | À établir |
| POR05-D101 | Classer les incidents selon leur nature et leur récupérabilité. | VALIDÉ | CI 49475029964, jobs 152304409039 Linux et 152304408625 Windows, 4/4 chacun, aucun échec ni skip ; commit 11af106d203c7731a4a42ae5d5f5cb529f7644fc. Classification interne et choix de rétention/backoff selon cause injectée ; complément attribution CI 49474464617. |
| POR05-D102 | Distinguer une absence normale de portrait d'un échec technique. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-03 absence/incident. |
| POR05-D103 | Appliquer une temporisation exponentielle bornée aux incidents temporaires. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; backoff cinq catégories. |
| POR05-D104 | Utiliser des paramètres de temporisation configurables par catégorie d'incident. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; paramètres par catégorie définis ; injection de configuration non démontrée. ; CI 49472345299, 5/5 Linux et Windows : politiques configurables, epoch, circuit inspection, journal agrégé et budget injecté selon exigence. |
| POR05-D105 | Introduire une variation aléatoire bornée des délais. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; backoff jitter 0 et 20 %. |
| POR05-D106 | Limiter à une tentative orchestrée par demande API. | VALIDÉ | CI 49475029964, jobs 152304409039 Linux et 152304408625 Windows, 4/4 chacun, aucun échec ni skip ; commit 11af106d203c7731a4a42ae5d5f5cb529f7644fc. Une inspection non génératrice et une matérialisation maximum par demande ; rejet d'une seconde inspection native, aucun retry interne au résolveur ; complément CI 49396859887. |
| POR05-D107 | Délivrer immédiatement le substitut pendant une temporisation active. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-01 suppression et substitut. |
| POR05-D108 | Suspendre les tentatives après dix échecs techniques consécutifs pendant cinq minutes. | VALIDÉ | CI 49472556846 Linux/Windows 4/4 chacun ; injections contrôlées, exclusivité, budget, absence de mutation et substitution selon exigence.  |
| POR05-D109 | Réinitialiser les compteurs après une véritable résolution réussie. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; success efface état négatif. |
| POR05-D110 | Suspendre les erreurs durables jusqu'à un changement pertinent ou une réévaluation bornée. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). |
| POR05-D111 | Introduire un coupe-circuit pour les dépendances techniques défaillantes. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. |
| POR05-D112 | Distinguer les états CLOSED, OPEN et HALF_OPEN. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; transitions CLOSED OPEN HALF_OPEN. |
| POR05-D113 | Autoriser une seule tentative de contrôle simultanée en HALF_OPEN. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; exclusivité HALF_OPEN. |
| POR05-D114 | Isoler les incidents selon leur véritable périmètre. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. |
| POR05-D115 | Ne pas ouvrir un coupe-circuit technique à cause d'une erreur métier. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; business errors do not trip circuit. |
| POR05-D116 | Maintenir l'accès aux portraits valides indépendants du composant défaillant. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. R26-05/CA91 demeure validé dans son périmètre ; preuves 49470772509, 49471130352, 49471486688 conservées. |
| POR05-D117 | Conserver un cache négatif local, éphémère et borné. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; LRU, bornes comptabilisées et expiration. |
| POR05-D118 | Interdire la persistance des états d'erreur dans `players`. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). Cache négatif local, aucune écriture métier dans le résolveur. |
| POR05-D119 | Appliquer des délais d'exécution configurables et bornés. | VALIDÉ | CI 49472556846 Linux/Windows 4/4 chacun ; injections contrôlées, exclusivité, budget, absence de mutation et substitution selon exigence.  |
| POR05-D120 | Préserver les traitements partagés utiles à d'autres demandes lors d'un timeout. | VALIDÉ | CI 49473183264, jobs 152298341443 Linux et 152298341751 Windows : scénario R26-04 réussi, publication L3 native après timeout, SHA-256 et octets vérifiés, aucun temporaire résiduel, relecture conforme, joueur inchangé ; preuve atomique POR04 réutilisée. |
| POR05-D121 | Utiliser initialement un substitut visuel universel unique. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| POR05-D122 | Préparer ses 16 variantes correspondant aux profils autorisés. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| POR05-D123 | Rendre les substituts indépendants de Python et du cache POR04. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| POR05-D124 | Vérifier les substituts au démarrage et contrôler leur disponibilité lors de leur utilisation. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| POR05-D125 | Exclure les substituts de l'éviction du cache graphique. | VALIDÉ | CI 49394270340 : publication 25c017215693c05d380b20c37b9b8ec3af74042b ; jobs 152026492646, 152026799619 et 152026799721 ; N01 autonome, 16 variantes et manifeste vérifiés. |
| POR05-D126 | Ne jamais utiliser un substitut pour modifier l'identité graphique du joueur. | VALIDÉ | CI 49396859887 (absence/incident et confidentialité), 49472345299 (agrégation sans données sensibles), 49472556846 (refus, codes de substitution et indisponibilité). |
| POR05-D127 | Réévaluer les erreurs lorsque leur source pertinente change. | VALIDÉ | CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1). |
| POR05-D128 | Autoriser la récupération à la demande sans campagne de régénération automatique. | VALIDÉ | CI 49396859887 Linux/Windows, 21/21 par plateforme ; R26-01 récupération à la demande. |
| POR05-D129 | Instrumenter séparément les incidents, substitutions, temporisations et récupérations. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. Agrégation et récupération acquises. |
| POR05-D130 | Limiter les diagnostics répétitifs et interdire la divulgation des détails sensibles. | VALIDÉ | CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846. Absence de détails sensibles et agrégation par fenêtre démontrées. |
| POR05-D131 | Réutiliser le contexte d'authentification de BB. | OUVERT | À établir |
| POR05-D132 | Interdire un système d'authentification spécifique aux portraits. | OUVERT | À établir |
| POR05-D133 | Vérifier les droits pour chaque demande de résolution. | OUVERT | À établir |
| POR05-D134 | Déléguer les règles de visibilité des joueurs au domaine métier. | OUVERT | À établir |
| POR05-D135 | Refuser par défaut lorsque l'autorisation ne peut être déterminée. | OUVERT | À établir |
| POR05-D136 | Exiger une association autorisée entre joueur et rendu immuable. | OUVERT | À établir |
| POR05-D137 | Interdire le transfert implicite de droits entre portraits mutualisés. | OUVERT | À établir |
| POR05-D138 | Protéger l'existence des joueurs et rendus non divulguables. | OUVERT | À établir |
| POR05-D139 | Prendre en compte les révocations lors des demandes ultérieures. | OUVERT | À établir |
| POR05-D140 | Exiger une habilitation explicite pour les appels internes. | OUVERT | À établir |
| POR05-D141 | Séparer les espaces de stockage selon leur caractère permanent ou régénérable. | OUVERT | À établir |
| POR05-D142 | Interdire l'accès HTTP direct aux répertoires graphiques privés. | OUVERT | À établir |
| POR05-D143 | Interdire les sources graphiques distantes imposées par une demande. | OUVERT | À établir |
| POR05-D144 | Réutiliser les protections de chemins POR04. | OUVERT | À établir |
| POR05-D145 | Vérifier le format réel des portraits personnalisés. | OUVERT | À établir |
| POR05-D146 | Borner la taille et les dimensions des sources personnalisées. | OUVERT | À établir |
| POR05-D147 | Limiter initialement les sources aux formats PNG, JPEG et WebP statiques. | OUVERT | À établir |
| POR05-D148 | Exclure les métadonnées privées inutiles des variantes délivrées. | OUVERT | À établir |
| POR05-D149 | Préserver tout original personnalisé rejeté par les contrôles de lecture. | OUVERT | À établir |
| POR05-D150 | Appliquer le principe du moindre privilège aux stockages graphiques. | OUVERT | À établir |
| POR05-D151 | Vérifier l'autorisation avant toute réponse conditionnelle HTTP 304. | OUVERT | À établir |
| POR05-D152 | Associer les ETag forts à la représentation effectivement délivrée. | OUVERT | À établir |
| POR05-D153 | Interdire l'interprétation d'un contenu sous un type MIME incorrect. | OUVERT | À établir |
| POR05-D154 | Restreindre les origines HTTP aux origines autorisées par BB. | OUVERT | À établir |
| POR05-D155 | Limiter les demandes générales par identité authentifiée. | OUVERT | À établir |
| POR05-D156 | Limiter séparément les demandes nécessitant un traitement coûteux. | OUVERT | À établir |
| POR05-D157 | Borner les résolutions coûteuses simultanées par identité. | OUVERT | À établir |
| POR05-D158 | Préserver l'accès aux portraits valides indépendants d'une limitation de composition. | OUVERT | À établir |
| POR05-D159 | Exclure les secrets d'authentification des journaux techniques. | OUVERT | À établir |
| POR05-D160 | Qualifier les contrôles d'accès, les révocations et la résistance aux abus avant clôture de POR05. | OUVERT | À établir |
