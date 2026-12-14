# PL07.3 — Registre des décisions validées

Winston · BMAD 6.12.4 · 14 décembre 2026. Décisions approuvées par le propriétaire dans la conversation de qualification ; formulations D01–D05 normalisées sans changement de sens. Les autres décisions sont reprises du référentiel validé. La validation architecturale ne vaut pas homologation de production.

## Couverture

- PL07.3-D01 — Concevoir le contrat pour les huit combinaisons espèce/sexe dès le départ.
- PL07.3-D02 — Qualifier en premier les quatre catalogues masculins.
- PL07.3-D03 — Conserver les SVG humains féminins comme références préparatoires.
- PL07.3-D04 — Ne jamais substituer automatiquement un portrait masculin à un portrait féminin.
- PL07.3-D05 — Séparer les statuts de validation artistique, anatomique et de production.

## Diversité

- PL07.3-D06 — Ne compter qu'une révision active par famille de composants.
- PL07.3-D07 — Distinguer diversité combinatoire, compatibilité anatomique et diversité perceptuelle.
- PL07.3-D08 — Synchroniser par défaut les couleurs des cheveux, sourcils et barbes.
- PL07.3-D09 — Exclure les paramètres sans effet visuel du calcul de diversité.
- PL07.3-D10 — Ne pas imposer une unicité mondiale des portraits.
- PL07.3-D11 — Privilégier la différenciation visuelle des joueurs au sein d'une même équipe.
- PL07.3-D12 — Utiliser des probabilités pondérées pour les composants facultatifs.
- PL07.3-D13 — Ne pas compter les équipements comme éléments d'identité morphologique.
- PL07.3-D14 — Expérimenter une comparaison perceptuelle des véritables portraits Pillow.
- PL07.3-D15 — Prioriser la diversification des gabarits, carnations et silhouettes plutôt que les variations mineures.
- PL07.3-D16 — Identifier le catalogue orque comme prioritaire pour l'enrichissement masculin.
- PL07.3-D17 — Qualifier la diversité visuelle aux résolutions réelles d'affichage.

## Architecture

- PL07.3-D18 — Retenir l'architecture hybride C comme architecture cible, sous réserve de qualification expérimentale.
- PL07.3-D19 — Séparer génération de configuration, persistance, composition graphique et distribution.
- PL07.3-D20 — Ne pas composer systématiquement le portrait lors de la création d'un joueur.
- PL07.3-D21 — Conserver Python/Pillow V2 comme moteur graphique unique.
- PL07.3-D22 — Ne pas développer de second moteur de composition côté navigateur.
- PL07.3-D23 — Réutiliser le socle PostgreSQL, Node.js et Python existant.
- PL07.3-D24 — Isoler le module de portraits du futur générateur complet de joueurs.
- PL07.3-D25 — Privilégier des processus Python persistants, à concurrence bornée, après qualification.
- PL07.3-D26 — Ne pas introduire prématurément Redis, RabbitMQ ou une infrastructure de microservices.
- PL07.3-D27 — Autoriser la préparation anticipée des portraits lorsque leur consultation est prévisible.
- PL07.3-D28 — Utiliser le chargement différé pour les affichages collectifs.
- PL07.3-D29 — Conserver la possibilité de portraits personnalisés permanents.
- PL07.3-D30 — Distinguer portraits personnalisés et images procédurales régénérables.
- PL07.3-D31 — Exposer les portraits par une interface applicative commune aux futurs clients BB.
- PL07.3-D32 — Garantir le fonctionnement local sans connexion à GitHub lors des compositions.
- PL07.3-D33 — Permettre la coexistence de plusieurs versions de ressources graphiques.
- PL07.3-D34 — Ne jamais modifier silencieusement l'identité visuelle d'un joueur existant.
- PL07.3-D35 — Prévoir une évolution vers un stockage et des processus distribués sans l'imposer initialement.

## Contrat

- PL07.3-D36 — Conserver les 44 champs existants de la table players.
- PL07.3-D37 — Utiliser portrait_config comme source de vérité des portraits procéduraux.
- PL07.3-D38 — Réserver portrait_path aux portraits personnalisés permanents.
- PL07.3-D39 — Ne jamais persister les chemins du cache dans portrait_path.
- PL07.3-D40 — Distinguer les états sans portrait, procédural et personnalisé.
- PL07.3-D41 — Rendre les deux modes exclusifs après vérification des données existantes.
- PL07.3-D42 — Définir un contrat JSONB commun et versionné pour les huit combinaisons.
- PL07.3-D43 — Contrôler la cohérence de l'espèce et du sexe avec les données métier du joueur.
- PL07.3-D44 — Identifier précisément le gabarit anatomique et sa révision.
- PL07.3-D45 — Utiliser des identifiants stables et des révisions explicites pour les composants.
- PL07.3-D46 — Déterminer les catégories obligatoires et facultatives depuis le catalogue compatible.
- PL07.3-D47 — Distinguer une catégorie non applicable d'un composant facultatif absent.
- PL07.3-D48 — Persister les palettes effectivement sélectionnées.
- PL07.3-D49 — Réserver des tableaux pour les cicatrices et tatouages, initialement limités à une marque par catégorie.
- PL07.3-D50 — Séparer l'identité visuelle permanente du contexte d'équipement.
- PL07.3-D51 — Déterminer les équipements contextuels depuis le poste et l'équipe du joueur.
- PL07.3-D52 — Versionner indépendamment le schéma, le catalogue, le moteur et l'apparence.
- PL07.3-D53 — Référencer un manifeste immuable regroupant les empreintes des ressources.
- PL07.3-D54 — Conserver éventuellement une graine sans en faire la source de vérité.
- PL07.3-D55 — Distinguer l'empreinte d'identité de l'empreinte de rendu.
- PL07.3-D56 — Calculer les empreintes à partir d'une représentation canonique des données pertinentes.
- PL07.3-D57 — Incrémenter la révision d'apparence uniquement lors d'une modification visuelle persistante.
- PL07.3-D58 — Valider le contrat par JSON Schema et par des contrôles métier et graphiques complémentaires.
- PL07.3-D59 — Refuser toute substitution silencieuse d'une ressource historique indisponible.
- PL07.3-D60 — Préserver l'apparence lors des migrations et conserver les versions nécessaires à sa reproduction.

## Cache

- PL07.3-D61 — Distinguer les quatre niveaux de cache : ressources, compositions maîtres, variantes et clients.
- PL07.3-D62 — Réutiliser le principe LRU du Portrait Lab en introduisant un budget mémoire réel.
- PL07.3-D63 — Conserver le cache dans un répertoire runtime configurable extérieur à GitHub.
- PL07.3-D64 — Organiser les fichiers dans une arborescence dérivée de leurs empreintes.
- PL07.3-D65 — Introduire compositionHash entre identityHash et renderHash.
- PL07.3-D66 — Intégrer les paramètres d'encodage et leurs versions dans renderHash.
- PL07.3-D67 — Mutualiser uniquement les rendus strictement identiques.
- PL07.3-D68 — Conserver 512 × 512 comme résolution maître initiale.
- PL07.3-D69 — Qualifier les résolutions 64, 128, 256 et 512 pixels.
- PL07.3-D70 — Générer uniquement les variantes effectivement demandées.
- PL07.3-D71 — Retenir initialement le PNG sans perte pour les compositions maîtres.
- PL07.3-D72 — Qualifier WebP sans perte et avec perte pour la diffusion.
- PL07.3-D73 — Autoriser l'éviction indépendante des maîtres et des variantes.
- PL07.3-D74 — Limiter le cache disque par un budget configurable.
- PL07.3-D75 — Utiliser des seuils haut et bas pour déclencher et arrêter le nettoyage.
- PL07.3-D76 — Privilégier une éviction LRU pondérée par le coût de stockage.
- PL07.3-D77 — Mutualiser les demandes concurrentes par empreinte avec single-flight.
- PL07.3-D78 — Publier les fichiers par écriture atomique après validation.
- PL07.3-D79 — Gérer les verrous et fichiers temporaires abandonnés.
- PL07.3-D80 — Utiliser des empreintes immuables pour éviter les invalidations massives.
- PL07.3-D81 — Régénérer automatiquement une image absente ou corrompue.
- PL07.3-D82 — Prévoir des substituts neutres sans altérer la configuration du joueur.
- PL07.3-D83 — Limiter les tentatives répétées et gérer les files saturées.
- PL07.3-D84 — Protéger strictement les chemins, formats et ressources graphiques.
- PL07.3-D85 — Exploiter le cache HTTP des rendus immuables avec contrôle des accès.
- PL07.3-D86 — Mettre en place des métriques internes de performance et de fiabilité.
- PL07.3-D87 — Ne jamais rendre la sauvegarde du cache nécessaire à la restauration des joueurs.
- PL07.3-D88 — Qualifier expérimentalement les budgets, formats et paramètres proposés avant homologation.

## Expérimentation

- PL07.3-D89 — Retenir deux workers Python persistants comme configuration initiale.
- PL07.3-D90 — Autoriser un mode économique à un worker.
- PL07.3-D91 — Réserver quatre workers aux environnements adaptés ou traitements massifs.
- PL07.3-D92 — Rendre le nombre de workers configurable.
- PL07.3-D93 — Utiliser la méthode de démarrage spawn.
- PL07.3-D94 — Prévoir provisoirement une enveloppe mémoire de 320 Mio par worker.
- PL07.3-D95 — Conserver un cache de ressources indépendant par worker.
- PL07.3-D96 — Prioriser les demandes interactives face aux générations anticipées.
- PL07.3-D97 — Retenir WebP Q85 comme candidat privilégié pour la diffusion, sous réserve artistique.
- PL07.3-D98 — Conserver une politique restrictive de rétention des PNG maîtres.
- PL07.3-D99 — Intégrer les mesures R1, R2 et R3 comme références expérimentales.
- PL07.3-D100 — Exiger une qualification native Windows avant homologation.
- PL07.3-D101 — Exiger une qualification de l'API et du cache applicatif complet avant mise en production.
- PL07.3-D102 — Exiger la reproductibilité des pixels et fichiers PNG dans un environnement logiciel figé.

## Consolidation

- PL07.3-D103 — Déclarer l'architecture hybride C qualifiée favorablement au stade du spike.
- PL07.3-D104 — Distinguer la clôture architecturale de l'homologation de production.
- PL07.3-D105 — Retenir le registre consolidé des 34 écarts comme base des travaux suivants.
- PL07.3-D106 — Autoriser le développement du socle avec les quatre catalogues masculins existants.
- PL07.3-D107 — Exiger les huit catalogues pour une couverture graphique complète.
- PL07.3-D108 — Confier la production et l'homologation artistique des ressources à Sally.
- PL07.3-D109 — Confier l'implémentation technique du service de portraits à Amelia.
- PL07.3-D110 — Permettre aux chantiers graphiques et techniques de progresser parallèlement.
- PL07.3-D111 — Découper le développement technique en huit lots autonomes POR01 à POR08.
- PL07.3-D112 — Retenir les 40 critères d'acceptation proposés comme référentiel de qualification.
- PL07.3-D113 — Exclure le générateur complet de joueurs du chantier initial.
- PL07.3-D114 — Reporter les évolutions automatiques liées à la carrière et aux blessures.
- PL07.3-D115 — Conserver les campagnes R1, R2 et R3 comme références de non-régression.
- PL07.3-D116 — Exiger la conservation durable des rapports et corpus expérimentaux.
- PL07.3-D117 — Conditionner toute homologation aux qualifications Windows, Linux et API.
- PL07.3-D118 — Ne retenir définitivement WebP Q85 qu'après validation artistique.
- PL07.3-D119 — Consolider les décisions et preuves dans un dossier architectural versionné sur GitHub.
- PL07.3-D120 — Transmettre les lots de réalisation à John pour leur qualification fonctionnelle et leur intégration ultérieure au backlog.
