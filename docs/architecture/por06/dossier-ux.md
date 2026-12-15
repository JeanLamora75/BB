# POR06 — Dossier définitif de conception UX

Sally — UX Designer BMAD Method v6.12.4 — Projet BB — 15 décembre 2026.

Branche de référence : `spike/por06-data-studio` ; commit `e8a2f322dc6758618f5208bf6b1cbceb246bc976`.
Source normative : [référentiel fonctionnel POR06](https://github.com/JeanLamora75/BB/blob/e8a2f322dc6758618f5208bf6b1cbceb246bc976/docs/architecture/por06/referentiel-fonctionnel.md).

Statut : conception validée par le propriétaire ; recette navigateur, accessibilité, intégration et rendu natif non exécutés. Aucun changement GitHub/Jira. Aucun test relancé. Les 60 décisions, 70 critères et 48 arbitrages de John restent normatifs et inchangés. Les 120 arbitrages et 87 critères UX suivants sont transcrits des six validations successives. Les schémas sont des spécifications documentaires, non des captures ni des rendus Pillow.

## 1. Arbitrages UX originaux

### UX-PH01 — Organisation générale

| ID | Formulation validée |
|---|---|
| UX-A01 | Conserver les sept onglets actuels de la fiche joueur. |
| UX-A02 | Transformer l'onglet Portrait en atelier graphique intégré. |
| UX-A03 | Ne pas introduire d'éditeur de portrait indépendant. |
| UX-A04 | Adopter une organisation à deux panneaux lorsque la largeur disponible le permet. |
| UX-A05 | Basculer vers une organisation verticale lorsque l'espace devient insuffisant. |
| UX-A06 | Réutiliser exclusivement les conventions visuelles Slate Studio existantes. |
| UX-A07 | Maintenir une distinction explicite entre consultation et édition. |
| UX-A08 | Présenter les trois modes de portrait sous forme de choix exclusifs explicites. |
| UX-A09 | Présenter l'état ambigu comme un diagnostic et non comme un quatrième mode sélectionnable. |
| UX-A10 | Conserver le portrait enregistré comme référence visuelle pendant l'édition. |
| UX-A11 | Présenter le brouillon dans un emplacement distinct du portrait enregistré. |
| UX-A12 | Identifier explicitement l'absence de portrait enregistré pour un nouveau joueur. |
| UX-A13 | Regrouper les contrôles procéduraux en catégories ergonomiques adaptées au catalogue. |
| UX-A14 | Masquer les catégories non applicables sans supprimer silencieusement les données existantes. |
| UX-A15 | Présenter le JSON avancé dans une section technique facultative, repliée par défaut. |
| UX-A16 | Distinguer visuellement les actions Générer, Prévisualiser et Enregistrer. |
| UX-A17 | Conserver les actions globales d'enregistrement et d'annulation de la fiche joueur. |
| UX-A18 | Présenter les diagnostics à proximité de l'élément concerné. |
| UX-A19 | Distinguer les états par un libellé et une indication visuelle non exclusivement chromatique. |
| UX-A20 | Préserver le contexte de navigation de l'administrateur lors des opérations graphiques. |

### UX-PH02 — Modes et transitions

| ID | Formulation validée |
|---|---|
| UX-A21 | Présenter les trois modes avec une description compréhensible indépendamment de leur représentation technique. |
| UX-A22 | Identifier le mode enregistré séparément du mode sélectionné dans le brouillon. |
| UX-A23 | Distinguer le mode de portrait de l'état de disponibilité du rendu. |
| UX-A24 | Présenter les conséquences d'un changement de mode avant sa confirmation. |
| UX-A25 | Ne pas demander de confirmation lors de la sélection du mode déjà actif. |
| UX-A26 | Ne pas demander de confirmation lorsqu'aucune source active ni modification graphique n'est abandonnée. |
| UX-A27 | Confirmer explicitement tout remplacement ou retrait d'une source graphique active. |
| UX-A28 | Distinguer la confirmation d'un changement de mode de l'enregistrement du joueur. |
| UX-A29 | Préserver intégralement le brouillon précédent lorsqu'une confirmation est annulée. |
| UX-A30 | Afficher les contrôles correspondant au nouveau mode immédiatement après confirmation. |
| UX-A31 | Identifier un mode de portrait incomplet sans empêcher la navigation dans les autres onglets. |
| UX-A32 | Signaler les éléments graphiques manquants empêchant la validation du brouillon. |
| UX-A33 | Informer explicitement l'administrateur que la dissociation d'un portrait personnalisé ne supprime pas son original. |
| UX-A34 | Présenter les deux sources d'un état ambigu sans attribuer automatiquement de priorité à l'une d'elles. |
| UX-A35 | Proposer les trois issues de résolution d'un état ambigu sans en présélectionner une. |
| UX-A36 | Distinguer l'indisponibilité d'une source historique de son absence. |
| UX-A37 | Exiger une confirmation explicite de la résolution d'un état ambigu. |
| UX-A38 | Permettre la consultation et la modification des données non graphiques malgré un état ambigu historique, sous réserve des validations applicables. |
| UX-A39 | Éviter les confirmations redondantes d'un changement de mode déjà confirmé dans le brouillon. |
| UX-A40 | Présenter le mode effectivement enregistré à partir de la réponse du serveur, et non de la seule sélection locale. |

### UX-PH03 — Génération et personnalisation

| ID | Formulation validée |
|---|---|
| UX-A41 | Déterminer le catalogue depuis l'espèce et le genre du brouillon joueur. |
| UX-A42 | Afficher la disponibilité et le statut du catalogue applicable. |
| UX-A43 | Ne jamais contourner une interdiction de génération en production par un basculement automatique en qualification. |
| UX-A44 | Expliquer toute indisponibilité de l'action de génération. |
| UX-A45 | Distinguer une première génération d'une régénération de configuration existante. |
| UX-A46 | Confirmer explicitement le remplacement d'une configuration de brouillon par une nouvelle génération. |
| UX-A47 | Conserver la configuration précédente jusqu'à l'obtention d'une nouvelle configuration valide. |
| UX-A48 | Empêcher les demandes répétées pendant une génération en cours. |
| UX-A49 | Renseigner les contrôles graphiques depuis la configuration effectivement retournée par le générateur. |
| UX-A50 | Construire les catégories de personnalisation à partir des données natives du catalogue applicable. |
| UX-A51 | Réserver le choix Aucun aux composants réellement facultatifs. |
| UX-A52 | Présenter les catégories à option unique sans choix artificiel. |
| UX-A53 | Utiliser une recherche adaptée aux catégories comportant de nombreuses références. |
| UX-A54 | Présenter les miniatures uniquement lorsqu'elles proviennent de ressources graphiques natives autorisées ou de véritables rendus BB. |
| UX-A55 | Préserver les identifiants, révisions et références historiques exactes dans les choix graphiques. |
| UX-A56 | Présenter uniquement les palettes applicables aux composants sélectionnés. |
| UX-A57 | Informer l'administrateur des dépendances graphiques affectées par une modification. |
| UX-A58 | Respecter les cardinalités natives des cicatrices et tatouages. |
| UX-A59 | Ne jamais régénérer automatiquement une configuration à la suite d'un changement d'identité. |
| UX-A60 | Synchroniser les contrôles guidés avec le JSON avancé uniquement à partir d'une configuration validée. |

### UX-PH04 — Prévisualisation et concurrence

| ID | Formulation validée |
|---|---|
| UX-A61 | Distinguer en permanence le portrait enregistré, le brouillon courant et la dernière image prévisualisée. |
| UX-A62 | Présenter les deux images de comparaison dans des emplacements de dimensions et proportions identiques. |
| UX-A63 | Conserver le profil PNG 256 pixels comme profil initial de comparaison. |
| UX-A64 | Identifier explicitement les aperçus absents, disponibles, obsolètes et non autorisés. |
| UX-A65 | Associer chaque demande de prévisualisation à l'état identifiable du brouillon concerné. |
| UX-A66 | Ne déclencher une composition de brouillon qu'à la suite d'une action explicite. |
| UX-A67 | Identifier immédiatement l'obsolescence d'un aperçu après une modification affectant le rendu. |
| UX-A68 | Ne pas rendre un aperçu obsolète du seul fait d'une modification sans incidence graphique. |
| UX-A69 | Conserver la dernière image autorisée disponible lorsqu'elle devient obsolète, avec indication explicite. |
| UX-A70 | Considérer un aperçu comme non vérifié lorsque sa correspondance avec le brouillon ne peut pas être établie. |
| UX-A71 | Limiter initialement l'interface à une demande de prévisualisation active par session d'édition. |
| UX-A72 | Permettre la modification du brouillon pendant une demande graphique en cours. |
| UX-A73 | Ignorer les résultats et diagnostics devenus obsolètes sans altérer l'état courant de l'atelier. |
| UX-A74 | Invalider les réponses graphiques associées à un ancien joueur, mode ou contexte d'édition. |
| UX-A75 | Ne présenter une annulation de traitement graphique que si son effet réel est garanti. |
| UX-A76 | Distinguer une erreur de validation d'une erreur de composition ou d'une saturation du service. |
| UX-A77 | Informer l'administrateur lorsqu'il souhaite enregistrer des modifications graphiques non vérifiées visuellement. |
| UX-A78 | Actualiser le portrait enregistré à partir de la source effectivement persistée après sauvegarde. |
| UX-A79 | Maintenir la séparation entre agrandissement du portrait courant et agrandissement d'un brouillon. |
| UX-A80 | Préserver les images précédemment disponibles lorsqu'une demande d'agrandissement échoue, sous réserve des autorisations courantes. |

### UX-PH05 — Portraits personnalisés

| ID | Formulation validée |
|---|---|
| UX-A81 | Présenter le sélecteur de portraits personnalisés dans un dialogue intégré à l'atelier Portrait. |
| UX-A82 | Limiter la bibliothèque aux ressources permanentes dont la consultation est autorisée par le serveur. |
| UX-A83 | Ne proposer aucune navigation libre dans le système de fichiers. |
| UX-A84 | Permettre la recherche par nom ou référence logique disponible et autorisée. |
| UX-A85 | Permettre le filtrage par format graphique. |
| UX-A86 | Présenter par défaut les ressources compatibles. |
| UX-A87 | Ne proposer de classification par espèce ou genre que si elle repose sur des données natives fiables. |
| UX-A88 | Utiliser un chargement borné des résultats et différer réellement les miniatures hors écran. |
| UX-A89 | Présenter les formats, dimensions et tailles établis par la validation serveur. |
| UX-A90 | Identifier les ressources incompatibles autorisées à être divulguées sans permettre leur sélection. |
| UX-A91 | Distinguer une ressource simplement proposée d'une ressource effectivement vérifiée. |
| UX-A92 | Exiger une vérification réussie avant de retenir une nouvelle ressource dans le brouillon. |
| UX-A93 | Conserver la sélection précédente du brouillon lors de l'annulation du sélecteur. |
| UX-A94 | Ne provoquer aucune persistance lors de la confirmation d'une sélection. |
| UX-A95 | Maintenir la prévisualisation personnalisée comme une opération explicite et distincte. |
| UX-A96 | Signaler une modification de la ressource entre sa sélection et son enregistrement sans remplacer silencieusement le contenu retenu. |
| UX-A97 | Exiger une nouvelle vérification et une décision explicite avant d'accepter une ressource modifiée. |
| UX-A98 | Retirer les aperçus dont la consultation n'est plus autorisée lorsqu'une perte d'autorisation est constatée. |
| UX-A99 | Employer une terminologie distinguant la dissociation du joueur de la suppression physique d'un fichier. |
| UX-A100 | N'exposer aucune opération d'import, de modification physique, de déplacement ou de suppression des originaux dans POR06. |

### UX-PH06 — Résilience, persistance, accessibilité

| ID | Formulation validée |
|---|---|
| UX-A101 | Adapter la présentation des diagnostics à leur gravité et à leur incidence sur les opérations disponibles. |
| UX-A102 | Présenter les erreurs de validation à proximité des contrôles concernés et les rendre accessibles depuis les actions globales de sauvegarde. |
| UX-A103 | Préserver le brouillon lors des erreurs de génération, de composition, de validation ou de persistance. |
| UX-A104 | Distinguer un refus d'enregistrement confirmé d'un résultat d'enregistrement indéterminé. |
| UX-A105 | Ne pas proposer une nouvelle écriture aveugle lorsque le résultat de l'enregistrement précédent reste indéterminé. |
| UX-A106 | Empêcher les demandes concurrentes d'enregistrement et suspendre temporairement les modifications de l'état soumis. |
| UX-A107 | Permettre l'enregistrement d'une configuration valide sans attendre indéfiniment une prévisualisation en cours, avec information explicite. |
| UX-A108 | Actualiser les données enregistrées exclusivement à partir d'un résultat serveur confirmé. |
| UX-A109 | Présenter un conflit de révision comme un état distinct d'une erreur de validation ordinaire. |
| UX-A110 | Permettre la consultation autorisée de la version distante sans remplacer automatiquement le brouillon local. |
| UX-A111 | Exiger une décision explicite avant d'abandonner un brouillon à la suite d'un conflit. |
| UX-A112 | Ne proposer aucune fusion automatique ni aucun contournement du contrôle de révision. |
| UX-A113 | Suspendre les opérations protégées et masquer les contenus concernés lors d'une invalidation de session constatée. |
| UX-A114 | Conditionner la reprise du brouillon après interruption de sécurité à la vérification des autorisations, de la révision et du contexte administratif. |
| UX-A115 | Utiliser des contrôles accessibles au clavier, avec des libellés, valeurs et états identifiables. |
| UX-A116 | Conserver un ordre de navigation clavier cohérent avec l'organisation logique de l'atelier. |
| UX-A117 | Gérer le focus initial, son confinement et sa restitution dans les dialogues modaux. |
| UX-A118 | Préserver le focus pendant les actualisations dynamiques et les réponses graphiques ordinaires. |
| UX-A119 | Annoncer les états et diagnostics dynamiques aux technologies d'assistance selon leur priorité, sans répétition excessive. |
| UX-A120 | Maintenir l'accès aux commandes et aux informations dans les deux thèmes natifs et lors de la réduction de l'espace disponible. |

## 2. Critères UX originaux et traçabilité fonctionnelle

| ID | Critère validé | Références fonctionnelles originales |
|---|---|---|
| UX-CA01 | L'atelier s'intègre à l'onglet Portrait sans refonte des autres onglets. | D01, D02, A02 |
| UX-CA02 | Les modes de consultation et d'édition sont immédiatement identifiables. | D37, CA26 |
| UX-CA03 | Les trois modes de portrait sont clairement présentés. | D19, CA11 |
| UX-CA04 | Un état ambigu est signalé sans mutation automatique. | D20, D21, CA12 |
| UX-CA05 | Le portrait enregistré et le brouillon sont visuellement distincts. | D37, CA26 |
| UX-CA06 | L'absence de joueur enregistré ne prête pas à confusion. | D27, CA28, CA54 |
| UX-CA07 | Les actions de génération, aperçu et sauvegarde sont distinguables. | A10, A11, D49 |
| UX-CA08 | Les catégories graphiques respectent les données de compatibilité natives. | D31–33, CA21–23 |
| UX-CA09 | Le JSON avancé ne constitue pas l'interface principale de personnalisation. | D36, A14 |
| UX-CA10 | L'organisation reste utilisable lorsque la fenêtre est réduite. | UX06-08 |
| UX-CA11 | Les états sont identifiables indépendamment de la perception des couleurs. | UX06-05, UX06-07 |
| UX-CA12 | Les nouveaux panneaux respectent les thèmes clair et sombre existants. | UX06-08 |
| UX-CA13 | Les trois modes sont reconnaissables sans consulter les champs techniques. | D19, CA11 |
| UX-CA14 | Le mode et la disponibilité du rendu sont distinguables. | D09, D17, CA10 |
| UX-CA15 | Un changement de mode explique précisément les conséquences sur la source active. | A17, D22 |
| UX-CA16 | L'annulation d'une confirmation conserve le brouillon précédent. | D24, CA14 |
| UX-CA17 | Une transition confirmée reste identifiable comme non enregistrée. | D37, D49 |
| UX-CA18 | Les six transitions ordinaires peuvent être réalisées sans confusion sur leur état de persistance. | CA11–14, CA57 |
| UX-CA19 | Un mode incomplet fournit un diagnostic sans bloquer la navigation dans la fiche. | D18, CA44 |
| UX-CA20 | La conservation de l'original personnalisé est explicitement annoncée lors de sa dissociation. | A18, A43, CA68 |
| UX-CA21 | Les deux sources historiques d'un état ambigu sont identifiables séparément. | D20, D21, CA12 |
| UX-CA22 | Aucune résolution d'un état ambigu n'est présélectionnée. | A07, D21 |
| UX-CA23 | Les trois issues d'une résolution ambiguë sont proposées sans mutation automatique. | D22, CA12–14 |
| UX-CA24 | Une source historique indisponible ne peut pas être présentée comme une source graphiquement valide. | D17, D35 |
| UX-CA25 | Un état ambigu n'empêche pas les opérations administratives sans incidence graphique autorisées. | A30, CA58 |
| UX-CA26 | Après enregistrement, l'interface présente le mode effectivement persisté par le serveur. | A34, CA62 |
| UX-CA27 | Les confirmations ne provoquent aucune persistance implicite et ne se répètent pas inutilement. | D49, A29, CA57 |
| UX-CA28 | Le catalogue affiché correspond exactement à l'espèce et au genre du brouillon. | D26, CA15 |
| UX-CA29 | Les états candidat, homologué et indisponible sont distinguables lorsqu'ils sont fournis par le catalogue. | D34, CA19 |
| UX-CA30 | Une interdiction de génération fournit une explication compréhensible sans contournement du mode autorisé. | D25, D30, CA16, CA20 |
| UX-CA31 | Une régénération fait l'objet d'une confirmation explicite. | D28, D29, CA18 |
| UX-CA32 | Une génération échouée conserve la configuration précédente. | D29, D52 |
| UX-CA33 | Une génération en cours ne permet pas de lancer des demandes répétées illimitées. | A47, CA70 |
| UX-CA34 | Les contrôles affichés correspondent à la configuration réellement générée. | D25, D31, CA16, CA21 |
| UX-CA35 | Les catégories disponibles diffèrent conformément aux catalogues natifs. | D31–33, CA21–23 |
| UX-CA36 | Un composant obligatoire ne propose pas de choix d'absence. | D32, CA22 |
| UX-CA37 | Un composant facultatif peut être explicitement absent. | D32, CA22 |
| UX-CA38 | Une référence historique indisponible est signalée sans substitution automatique. | D35, CA24 |
| UX-CA39 | Les palettes non applicables ne sont pas proposées comme choix graphiques effectifs. | D33, CA23 |
| UX-CA40 | Les cicatrices et tatouages respectent les cardinalités du contrat natif. | D33 |
| UX-CA41 | Un changement de race ou de genre ne provoque aucune régénération automatique. | D29, A31, CA59 |
| UX-CA42 | Le JSON avancé invalide ne remplace pas silencieusement la configuration guidée valide. | D36, CA25 |
| UX-CA43 | Le portrait enregistré, le brouillon et son aperçu ne peuvent pas être confondus dans l'interface. | D37, CA26 |
| UX-CA44 | Les images de comparaison sont présentées avec des dimensions et proportions cohérentes. | A12, CA26 |
| UX-CA45 | La modification d'un composant ne déclenche aucune composition automatique. | A11, D42 |
| UX-CA46 | Un aperçu correspond à l'état exact du brouillon demandé. | A21, CA52 |
| UX-CA47 | Une modification affectant le rendu identifie immédiatement l'ancien aperçu comme obsolète. | A22, CA51 |
| UX-CA48 | Une modification sans incidence graphique ne provoque pas d'obsolescence injustifiée. | A22 |
| UX-CA49 | Un aperçu obsolète conservé reste explicitement identifiable comme ancien. | A23 |
| UX-CA50 | Les actions répétées ne créent pas une accumulation illimitée de demandes graphiques. | A27, A47, CA70 |
| UX-CA51 | Les modifications réalisées pendant une composition sont préservées. | D41, CA30 |
| UX-CA52 | Une réponse tardive ne remplace pas un aperçu correspondant à un brouillon plus récent. | A24, CA53 |
| UX-CA53 | Un résultat associé à une fiche fermée ou à un autre joueur n'est pas appliqué. | D41, CA30 |
| UX-CA54 | Une erreur de composition est distinguable d'une incompatibilité de configuration. | A28, CA56 |
| UX-CA55 | Une configuration valide mais non prévisualisée peut être enregistrée après information explicite. | A28, CA56 |
| UX-CA56 | Après sauvegarde, le portrait courant est actualisé depuis la source réellement persistée. | A34, CA62 |
| UX-CA57 | Un échec d'agrandissement ne détruit pas une image précédemment disponible et autorisée. | D15, CA09 |
| UX-CA58 | Le sélecteur est accessible depuis l'atelier Portrait sans quitter la fiche joueur. | D01, D43 |
| UX-CA59 | La bibliothèque ne divulgue pas de ressources non autorisées ni de chemins physiques arbitraires. | A37, A38, A48 |
| UX-CA60 | La recherche retrouve les ressources à partir des informations effectivement disponibles. | D43 |
| UX-CA61 | Les filtres de formats et de compatibilité produisent des résultats cohérents avec les données serveur. | A39, A40, CA66 |
| UX-CA62 | Les miniatures non visibles ne provoquent pas de récupération graphique immédiate injustifiée. | D11, A47 |
| UX-CA63 | Les caractéristiques affichées correspondent à la validation réelle du fichier. | A39 |
| UX-CA64 | Une ressource incompatible ne peut pas être retenue dans le brouillon. | CA31, CA32, CA65 |
| UX-CA65 | Une ressource simplement proposée est distinguable d'une ressource vérifiée. | A41 |
| UX-CA66 | L'annulation du dialogue conserve la sélection précédente. | D24, D52 |
| UX-CA67 | La confirmation du choix ne modifie pas les données persistées du joueur. | D49, CA36 |
| UX-CA68 | La prévisualisation personnalisée reste explicitement déclenchée et isolée de la consultation courante. | A11, A26, CA55 |
| UX-CA69 | Une ressource modifiée depuis sa sélection entraîne un diagnostic et une nouvelle décision. | A42, CA67 |
| UX-CA70 | Une perte d'autorisation constatée empêche la poursuite de la consultation protégée dans le sélecteur. | A45, CA69 |
| UX-CA71 | La dissociation est présentée comme un retrait de référence sans suppression de l'original. | A43, CA68 |
| UX-CA72 | Aucune commande d'import, de modification physique ou de suppression d'original n'est présente dans POR06. | A44 |
| UX-CA73 | Un diagnostic distingue une information, un avertissement, une erreur bloquante, un conflit et une interruption de sécurité. | D17, D18, CA44–46 |
| UX-CA74 | Une erreur graphique ne rend pas les autres données de la fiche inutilisables. | D18, CA44 |
| UX-CA75 | Une erreur de validation ou de persistance conserve les modifications locales applicables. | D52, CA40 |
| UX-CA76 | Un résultat d'enregistrement indéterminé n'est présenté ni comme un succès ni comme un refus confirmé. | D51, D54 |
| UX-CA77 | Une nouvelle écriture ne peut pas être déclenchée aveuglément après un résultat indéterminé. | D51, D53 |
| UX-CA78 | Des activations répétées de la sauvegarde ne provoquent pas plusieurs écritures concurrentes depuis l'atelier. | D51, A29 |
| UX-CA79 | Une prévisualisation indisponible ou en cours ne bloque pas indéfiniment l'enregistrement d'une configuration validable. | A28, CA56 |
| UX-CA80 | Après sauvegarde confirmée, les données affichées correspondent à l'état serveur effectivement retourné. | A34, CA62 |
| UX-CA81 | Un conflit de révision conserve le brouillon et ne déclenche aucun écrasement ou fusion automatique. | A32, A33, CA60–61 |
| UX-CA82 | L'invalidation constatée de la session interrompt les opérations protégées et empêche l'affichage des résultats graphiques tardifs concernés. | A45, CA69 |
| UX-CA83 | Les commandes et sélections de l'atelier sont utilisables au clavier avec des libellés accessibles. | UX06-07 |
| UX-CA84 | Les dialogues permettent une navigation clavier confinée et restituent correctement le focus après fermeture. | UX06-07 |
| UX-CA85 | Une actualisation ordinaire des contrôles ou un résultat graphique ne provoque pas de perte injustifiée du focus. | UX06-04, UX06-07 |
| UX-CA86 | Les messages dynamiques de progression, validation, erreur et sécurité sont accessibles sans dépendre uniquement de la couleur. | UX06-05, UX06-07 |
| UX-CA87 | L'atelier conserve ses fonctions essentielles dans les thèmes clair et sombre et lorsque l'espace disponible est réduit. | UX06-08 |

## 3. Audit et spécification de l'atelier (UX-PH01)

Sources au commit de référence : `admin/data-studio/editors/players.mjs`, `admin/data-studio/style.css`, `admin/data-studio/slate-studio.css`. Sept onglets : Identité, Profil sportif, Santé, Carrière, Économie, Statistiques, Portrait. L'existant présente `portrait_path` et `portrait_config` dans le dernier onglet. Préserver registre, recherche, tri, pagination, filtres et actions globales. G06-01 filtre incomplet ; G06-02 absence d'appel N01 pour certains joueurs ; G06-03 récupération immédiate malgré loading lazy ; G06-04 confusion aperçu enregistré/brouillon ; G06-05 substituts non distingués ; G06-06 JSON brut ; G06-07 chemin technique ; G06-08 divergence de validation personnalisée ; G06-09 erreur d'agrandissement affectant le portrait courant ; G06-10–16 génération, prévisualisation création/édition, personnalisation, modes, diagnostic et concurrence à intégrer. Observations statiques, pas de tests.

Solution B (deux panneaux), repli vertical A ; pas d'assistant à étapes C ni d'éditeur modal D indépendant. Le dialogue de sélection de ressource est un sous-dialogue, pas un atelier indépendant. Six zones : Z01 identité/contexte ; Z02 mode/état ; Z03 comparaison ; Z04 génération/personnalisation ; Z05 ressource permanente ; Z06 diagnostics/actions globales. Consultation : portrait enregistré seulement, contrôles non éditables. Création : indiquer qu'aucun joueur n'est encore créé. Conserver les sept onglets, l'identité et les statistiques de l'en-tête.

### Palette native Slate Studio (lecture statique)

| Jeton | Clair | Sombre |
|---|---|---|
| Fond | #F4F6F9 | #191D23 |
| Surface | #FFFFFF | #242A32 |
| Surface douce | #EDF1F5 | #2D3540 |
| Navigation | #253247 | #14191F |
| Bordure | #D5DDE6 | #46515E |
| Texte | #202C3C | #EDF1F5 |
| Texte secondaire | #596779 | #ABB7C6 |
| Accent | #2862A4 | #D0AC70 |
| Sélection | #DCE9F8 | #414C5C |
| Focus | #2862A4 | #E2BF83 |
| Succès | #237A50 | #67C59A |
| Danger | #B43239 | #F1888B |

Réutiliser les variables CSS natives plutôt que dupliquer les couleurs. Focus existant : contour de 2 px, décalage 2 px. Contraste à mesurer lors de la recette ; aucun seuil de basculement supplémentaire imposé. Respecter les préférences de réduction des animations.

### Maquette schématique de l'existant et cible

```text
EXISTANT
Sport / Joueurs / Édition
[Portrait courant] [Identité / statistiques]
[Identité][Profil sportif][Santé][Carrière][Économie][Statistiques][Portrait]
Chemin du portrait     [champ texte]
Configuration du portrait [JSON brut]
                                         [Annuler] [Enregistrer]

CIBLE — fenêtre large
Sport / Joueurs / Portrait — identité et statistiques conservées
[Identité][Profil sportif][Santé][Carrière][Économie][Statistiques][Portrait]
Mode enregistré : ...     Mode du brouillon : ( ) Sans ( ) Procédural ( ) Personnalisé
+--------------------------------------+----------------------------------+
| Portrait enregistré | Aperçu brouillon | Catalogue applicable / statut  |
| [PNG 256]          | [PNG 256]       | [Générer / Régénérer]           |
| État de la source  | État de l'image | Catégories / choix / palettes  |
| [Agrandir 512]     | [Prévisualiser] | Marques / JSON avancé replié   |
|                    |                 | OU [Sélectionner un portrait]  |
+--------------------------------------+----------------------------------+
Diagnostics localisés ; état du brouillon ; actions globales
                                         [Annuler] [Enregistrer]
CIBLE — espace réduit : mêmes zones empilées, sans perte de commandes.
```

Les cadres ne représentent aucun portrait natif. Aucun moteur navigateur. Les maquettes interactives des échanges sont documentées ici par leurs états, commandes et transitions ; leurs composants d'affichage conversationnels ne sont pas un prototype applicatif livré.

## 4. Huit parcours validés (PUX)

| ID | Séquence cible | Besoins UX |
|---|---|---|
| PUX01 | Registre → fiche → agrandissement → retour | UX06-01, 05, 07, 08 |
| PUX02 | Nouveau joueur → identité compatible → génération → aperçu → création | UX06-01, 03, 04 |
| PUX03 | Modifier → sélectionner les composants → prévisualiser → enregistrer | UX06-03, 04 |
| PUX04 | Modifier le brouillon → constater l'obsolescence → demander un nouvel aperçu | UX06-04, 05 |
| PUX05 | Mode personnalisé → sélectionner une ressource autorisée → aperçu → enregistrer | UX06-06, 07 |
| PUX06 | Changer de mode → confirmer → valider → enregistrer | UX06-02, 07 |
| PUX07 | Détecter un état ambigu → choisir la source → confirmer la résolution | UX06-02, 05 |
| PUX08 | Rencontrer une erreur ou un conflit → conserver le brouillon → résoudre ou abandonner | UX06-04, 05, 07 |

Le registre garde les profils 128 px, fiche 256 px et agrandissement 512 px (PNG). Le filtre Présent inclut les deux modes avec source ; Absent correspond à l'absence des deux sources ; un état ambigu reste identifiable. Différer les requêtes des lignes hors écran, pas seulement le décodage image. N01 selon contrat autorisé ; une erreur d'accès n'est pas un substitut métier. Préserver tri, filtres, pagination et retour au contexte de navigation. Aucun aperçu, sélection ou génération ne persiste le joueur.

## 5. Modes et transitions (UX-PH02)

| Mode | portrait_config | portrait_path |
|---|---|---|
| Sans portrait | NULL | NULL |
| Procédural | Présent | NULL |
| Personnalisé | NULL | Présent |
| Ambigu historique (diagnostic) | Présent | Présent |

Choix exclusifs avec description ; mode distinct de validité et disponibilité. Aucun quatrième mode créable. Pas de priorité automatique entre sources historiques.

| ID | Transition | Conséquence dans le brouillon |
|---|---|---|
| TR06-01 | Sans portrait → Procédural | Préparer une configuration compatible |
| TR06-02 | Sans portrait → Personnalisé | Sélectionner une ressource permanente |
| TR06-03 | Procédural → Sans portrait | Retirer la configuration active |
| TR06-04 | Procédural → Personnalisé | Retirer la configuration active et sélectionner une image |
| TR06-05 | Personnalisé → Procédural | Dissocier l'image et préparer une configuration |
| TR06-06 | Personnalisé → Sans portrait | Dissocier l'image sans supprimer son fichier |
| TR06-07 | Ambigu → Procédural | Conserver ou corriger la configuration, retirer la référence personnalisée |
| TR06-08 | Ambigu → Personnalisé | Conserver ou sélectionner la référence permanente, retirer la configuration |
| TR06-09 | Ambigu → Sans portrait | Retirer les deux sources actives |

Confirmation nécessaire si retrait/remplacement d'une source active ou abandon de modifications ; pas pour mode déjà actif ou premier choix sans perte. Confirmation ne persiste rien. Annulation conserve l'intégralité du brouillon. Changement confirmé : afficher les contrôles cible ; mode incomplet diagnostiqué, autres onglets disponibles. Enregistrement global atomique, validation serveur ; pas de seconde confirmation redondante du seul changement de mode. Préserver confirmations des autres champs. Mode effectivement persisté affiché depuis la réponse serveur. Navigation entre onglets conserve le brouillon ; sortie avec modifications demande confirmation. Erreur de sauvegarde laisse l'état enregistré intact si refus confirmé.

### Dialogues — maquettes textuelles

- « Retirer le portrait procédural ? » La configuration graphique active sera retirée du brouillon. Le portrait enregistré ne changera qu'après sauvegarde. [Annuler] [Retirer].
- « Changer de type de portrait ? » Le portrait personnalisé sera dissocié du joueur lors de l'enregistrement. Le fichier original restera intact. [Annuler] [Continuer].
- « Abandonner le brouillon ? » Vos modifications non enregistrées seront perdues. Le portrait actuellement enregistré sera conservé. [Continuer l'édition] [Abandonner].
- « Portrait ambigu » : deux panneaux, configuration procédurale / référence personnalisée, états de validité séparés. Trois choix sans présélection : retenir le procédural, retenir le personnalisé, ne conserver aucune source active. Indiquer les sources retirées et la conservation de l'original. [Confirmer la résolution dans le brouillon]. Validation de la source retenue avant persistance.

Si deux sources valides : trois issues ; si une source invalide/indisponible : diagnostic, correction ou autre choix ; si les deux sont indisponibles : correction ou retrait explicite ; si validité indéterminée : ne pas annoncer un rendu valide. POR05 reste autoritatif pour le portrait courant et son substitut. Examen indépendant des sources uniquement via opération administrative protégée si disponible. Modifications non graphiques autorisées malgré état historique invalide/ambigu sous réserve des validations applicables ; race/genre/source modifiés déclenchent les validations appropriées.

## 6. Génération et personnalisation (UX-PH03)

Sources natives : `scripts/portraits/v2/por02/generator.py`, `scripts/portraits/v2/por01/graphics.py`, `scripts/portraits/v2/por01/portrait-config-v1.schema.json`. Catalogue `bb-portrait-contract` version 1, SHA-256 `2880c4bd8b7d5d1b4037b839682f882cd72cad9ada6a84f66e3059d6f8b524f2`, archive `docs/architecture/por01/bundle/catalogue-2880c4bd8b7d5d1b4037b839682f882cd72cad9ada6a84f66e3059d6f8b524f2.json`. Manifeste utilisé par le générateur : `cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6`. Identité, références id/révision, gabarit empreinte, provenance et révision d'apparence conservés. Aucun rendu effectué dans cette étude.

Quatre catalogues masculins candidats ; quatre féminins indisponibles dans ce catalogue figé. Production refuse les candidats ; qualification seulement si mode explicitement autorisé par le serveur. Aucun basculement automatique ni substitution masculine. Statut graphique distinct de disponibilité et autorisation d'exploitation. Décomptes natifs (O obligatoire, F facultatif, — non applicable) :

| Catégorie | Humain | Orque | Elfe | Nain |
|---|---|---|---|---|
| Yeux | 11 O | 6 O | 14 O | 5 O |
| Sourcils | 10 O | — | 14 O | 6 O |
| Nez | 10 O | 6 O | 10 O | 6 O |
| Bouches | 12 O | 6 O | 9 O | 6 O |
| Cheveux | 13 F | — | 20 F | 12 O |
| Pilosité faciale | 13 F | — | — | 11 O |
| Défenses | — | 6 F | — | — |
| Cicatrices | 48 F | — | — | — |
| Tatouages | 10 F | — | — | — |
| Palette pilosité | 12 | — | 12 | 12 |
| Palette iris | — | — | 8 | 8 |
| Palette carnation | — | — | 6 | 6 |

Les nombres ne démontrent ni diversité perceptuelle ni homologation. Chaque catalogue disponible a son gabarit natif. Les catégories et options proviennent des données serveur, pas d'un formulaire codé par espèce. Les labels ergonomiques non disponibles ne sont pas inventés ; afficher une référence identifiable. Miniatures uniquement natives/autorisées ou rendues par BB, différées et bornées. Obligatoire : choix exclusif ; option unique : affichage sans choix artificiel ; facultatif : option Aucun (null explicite pour les composants) ; non applicable : masquer sans perte silencieuse ; historique incompatible/indisponible : conserver référence et diagnostic. Marques : maximum une cicatrice et un tatouage, tableaux vides si absents. Équipement contextuel, pas de couleurs officielles inventées. Palette pilosité initialement synchronisée par POR02 ; dissociation manuelle seulement si règles natives la permettent. Suppression/ajout de composant : paramètres dépendants selon validation native, informer des incidences ; pas de couleurs inventées ni d'option présentée comme effective si sans effet.

### Génération, régénération, JSON

Identité renseignée dans les champs du brouillon → catalogue applicable et statut → action Générer explicite → configuration retournée par POR02 → contrôles guidés → aperçu explicite. Générer indisponible si identité incomplète, catalogue absent/en chargement/interdit, génération active. Expliquer le motif. Régénérer distinct de première génération ; `EXISTING_CONFIGURATION` du générateur conservé ; orchestration administrative explicite sans destruction avant succès. Pas de verrouillage de composants ni régénération partielle inventée. Dialogue : « Générer une nouvelle configuration ? Les choix graphiques du brouillon actuel seront remplacés si la nouvelle génération réussit. Le portrait enregistré restera inchangé jusqu'à la sauvegarde du joueur. En cas d'échec, la configuration actuelle du brouillon sera conservée. » [Annuler] [Régénérer]. Changement race/genre : conserver brouillon, signaler incompatibilité, proposer correction ou génération explicite, jamais automatique. Références historiques exactes conservées ; migration complète hors périmètre.

```text
Catalogue : [espèce / genre du brouillon] [statut / autorisation]
[Générer / Régénérer] — diagnostic si indisponible
▸ Gabarit anatomique (référence native)
▸ Visage : catégories disponibles, choix exclusif et recherche si utile
▸ Cheveux / pilosité / défenses : selon catalogue
▸ Palettes : uniquement rôles applicables, noms/références réels
▸ Marques : 0 ou 1 par catégorie applicable
▸ Configuration technique avancée (repliée par défaut)
  [Texte JSON] [Annuler les modifications JSON] [Valider le JSON]
[Prévisualiser le brouillon]
```

Une seule configuration de travail valide : texte JSON non validé distinct, erreurs conservées et diagnostiquées ; après validation serveur, synchroniser les contrôles. Pas de remplacement silencieux, ni second modèle de données concurrent. La génération n'est pas une composition. Aucun enregistrement à cette étape.

## 7. Comparaison et prévisualisation (UX-PH04)

Enregistré = état persisté ; brouillon = choix locaux ; aperçu = image correspondant à une version identifiable du brouillon. Version de travail distincte d'appearanceRevision. PNG 256, cadres égaux, proportions carrées sans déformation ; 512 pour agrandissement autorisé. Contexte administratif applicable, sans simulation de métier. Comparaison simple, sans curseur de superposition. L'enregistré reste stable pendant l'édition locale, mais doit respecter les autorisations courantes. Sur nouveau joueur, absence de source persistée explicitement indiquée.

| ID | État | Présentation | Action principale |
|---|---|---|---|
| PV06-01 | Non prévisualisé | Aucun aperçu demandé | Prévisualiser |
| PV06-02 | Validation préalable | Vérification de la configuration | Attendre le résultat |
| PV06-03 | Configuration incompatible | Diagnostic localisé | Corriger |
| PV06-04 | Demande en cours | Indicateur de traitement | Poursuivre les modifications |
| PV06-05 | Aperçu à jour | Image et état explicite | Examiner ou modifier |
| PV06-06 | Aperçu obsolète | Dernière image disponible identifiée comme ancienne | Prévisualiser |
| PV06-07 | Demande devenue obsolète | Traitement ancien encore en cours | Attendre sa fin ou son annulation effective |
| PV06-08 | Erreur graphique | Diagnostic sans perte du brouillon | Réessayer explicitement |
| PV06-09 | Service saturé | Temporisation indiquée si connue | Attendre avant de réessayer |
| PV06-10 | Aperçu non autorisé | Emplacement UI neutre, sans image protégée | Rétablir l'autorisation |
| PV06-11 | Portrait non vérifié visuellement | Information avant sauvegarde | Enregistrer si la validation serveur réussit |
| PV06-12 | Réconciliation après enregistrement | Actualisation du portrait courant | Consulter la source persistée |

```mermaid
flowchart TD
  A[Non prévisualisé] -->|Action explicite| B[Validation et demande]
  B -->|Succès correspondant| C[Aperçu à jour]
  B -->|Erreur| D[Diagnostic et brouillon conservé]
  C -->|Modification graphique| E[Aperçu obsolète]
  B -->|Modification graphique| F[Demande obsolète]
  F -->|Réponse ignorée| E
  D -->|Nouvelle demande explicite| B
  E -->|Nouvelle demande explicite| B
```

Obsolescence : composants, palettes applicables, marques, régénération, mode, race/genre, contexte de composition, JSON validé affectant le rendu. Pas pour valeur, XP, navigation entre catégories, ouverture/repli, thème, si aucune incidence graphique. En cas d'incertitude, non vérifié. Réutiliser la détermination native des données pertinentes, ne pas inventer une empreinte concurrente de POR04. Conserver la dernière image autorisée avec libellé ancien aperçu. Une demande active par session d'édition ; modifications locales possibles, pas d'empilement. Réponse réussie ou erreur ancienne ignorée ; invalider lors du changement de joueur/mode/contexte, fermeture ou perte d'autorisation. Annulation affichée comme arrêt du traitement seulement si effet démontré ; sinon simple invalidation côté interface. Quotas serveur inchangés.

```mermaid
sequenceDiagram
 participant I as Interface
 participant S as Service BB
 I->>S: Prévisualisation V2 (explicite)
 Note over I: Brouillon devient V3
 S-->>I: Résultat V2
 Note over I: Ignorer résultat ancien
 I->>S: Nouvelle demande explicite V3
 S-->>I: Résultat V3 si toujours autorisé et courant
```

Maquette de comparaison : [Portrait enregistré : source persistée / Agrandir] | [Aperçu du brouillon : à jour, obsolète, absent, erreur / Prévisualiser]. Bandeau local « Modifications depuis le dernier aperçu ». Les demandes anciennes ne remplacent ni image ni diagnostic courant. Agrandissement enregistré POR05 ; agrandissement brouillon via opération administrative distincte si disponible ; garder libellé obsolète, préserver image précédente autorisée si échec, restituer focus à la fermeture. Pas de promotion directe du rendu brouillon ni association permanente ; pas de chemin de cache dans players. Réutilisation éventuelle du cache seulement dans les invariants qualifiés.

Sauvegarde valide possible sans aperçu, avec aperçu obsolète ou erreur de composition ; validation serveur obligatoire, refus si invalide/indéterminée ou session non valide. Dialogue « Apparence non vérifiée visuellement » [Prévisualiser d'abord] [Enregistrer quand même] ; pas pour modification purement administrative. La PH06 précise la sauvegarde pendant une demande : choix explicite sans attendre indéfiniment, invalider résultat UI sans prétendre arrêter Pillow. Après succès, actualiser la source persistée réellement retournée, ne pas déplacer automatiquement l'image du brouillon.

## 8. Sélecteur de portraits personnalisés (UX-PH05)

Dialogue intégré, bibliothèque en lecture seule de ressources permanentes autorisées. Recherche nom ou référence logique autorisée ; filtre Tous/PNG/JPEG/WebP ; compatibles uniquement par défaut ; espèce/genre seulement si classification native fiable. Aucune classification déduite d'un nom ou de l'image. Afficher nom/référence, format réel, dimensions, taille, statut de vérification. Pas de chemin physique arbitraire. Liste bornée, pagination/chargement progressif, miniatures hors écran différées, recherche temporisée et réponses anciennes ignorées ; pas de composition intégrale de la bibliothèque. Ressource incompatible affichable seulement si divulgation autorisée ; non sélectionnable. Ressource non autorisée non divulguée. Annulation conserve la sélection précédente.

Contrat POR05 : PNG/JPEG/WebP statiques, au plus 20 Mio, largeur et hauteur au plus 4096 px, 16 777 216 pixels maximum ; animation/SVG/cache/hors emplacements autorisés refusés. G06-08 : validateur historique Studio PNG/WebP, 5 Mio, 4 194 304 pixels ; réutiliser lecture/décodage sécurisé POR05, pas seulement augmenter seuils. Métadonnées vérifiées serveur, pas déduites de l'extension. Pas d'import, renommage, déplacement, modification physique, suppression ni exploration générale. Original préservé ; variantes dérivées 128/256/512 régénérables et évictables.

```text
Portrait personnalisé — atelier
[Portrait enregistré] [Aperçu du brouillon]
Ressource retenue : [nom / format / dimensions / taille / vérification]
[Sélectionner un autre portrait] [Prévisualiser le brouillon]
Le fichier original ne sera ni modifié ni supprimé.

DIALOGUE : Sélectionner un portrait permanent
[Recherche] [Format] [x Compatibles uniquement]
Résultats bornés — [miniature native] [nom] [format/dimensions/taille] [état]
Sélection : [référence] [état de vérification] [Vérifier la ressource]
[Annuler] [Retenir ce portrait]
```

| ID | État | Présentation et action |
|---|---|---|
| CP06-01 | Chargement de la bibliothèque | Indicateur de chargement |
| CP06-02 | Bibliothèque vide | Aucune ressource autorisée disponible |
| CP06-03 | Recherche sans résultat | Modifier ou réinitialiser les filtres |
| CP06-04 | Ressource proposée | Informations disponibles et action de sélection |
| CP06-05 | Ressource incompatible | Diagnostic et sélection impossible |
| CP06-06 | Vérification en cours | Attendre le résultat |
| CP06-07 | Ressource vérifiée | Retenir dans le brouillon |
| CP06-08 | Ressource retenue | Référence non enregistrée |
| CP06-09 | Ressource modifiée | Nouvelle vérification et décision |
| CP06-10 | Ressource indisponible | Choisir une autre ressource |
| CP06-11 | Accès non autorisé | Emplacement neutre et diagnostic non divulguant |
| CP06-12 | Service indisponible | Conserver le brouillon et réessayer explicitement |

Liste serveur → sélection → vérification réelle de compatibilité et identité → retenir dans brouillon → prévisualisation explicite → enregistrement → revérification serveur. Identité de contenu, pas seulement chemin/nom/dimensions. Si changement de contenu : conserver brouillon, refus de validation silencieuse, nouvelle vérification et décision. Dialogue « Le portrait sélectionné a changé » : ancienne sélection (aperçu seulement si encore autorisé) / ressource actuelle (nouvelle vérification nécessaire), aucune modification enregistrée si refus confirmé. [Revenir au brouillon] [Vérifier la ressource actuelle]. Si supprimé/incompatible/interdit/indéterminé : diagnostic et refus ; retirer images si perte d'autorisation constatée. Ne pas promettre récupération des images déjà légitimement transmises. Dissociation : « Le joueur n'utilisera plus cette image après enregistrement de la fiche. Le fichier original restera intact. Cette opération ne modifie pour l'instant que le brouillon. » [Annuler] [Dissocier]. Employer retirer référence/dissocier/sélectionner un autre portrait, pas supprimer/écraser/purger. Le dialogue ne permet pas de gérer les fichiers.

## 9. États généraux et résilience (UX-PH06)

### Matrice générale (14 états, non mutuellement exclusifs)

| État | Indication | Action |
|---|---|---|
| Portrait disponible | Portrait courant | Agrandir |
| Sans portrait | Aucune source enregistrée | Modifier |
| Chargement | Chargement du portrait… | Poursuivre la consultation |
| Substitut N01 | Portrait de remplacement | Consulter le diagnostic |
| Erreur graphique | Portrait indisponible | Réessayer si applicable |
| Accès refusé | Consultation non autorisée | Vérifier les droits |
| Catalogue indisponible | Génération impossible | Corriger le contexte ou réessayer |
| Configuration incompatible | Correction nécessaire | Modifier |
| Brouillon modifié | Modifications non enregistrées | Prévisualiser |
| Aperçu obsolète | Ne correspond plus au brouillon | Prévisualiser |
| Enregistrement en cours | Enregistrement… | Attendre le résultat de l'opération |
| Conflit de révision | Modification concurrente | Conserver le brouillon |
| Session invalide | Session administrative invalide | Rétablir la session |
| État ambigu | Deux sources graphiques présentes | Résoudre explicitement |

Cinq niveaux : information, avertissement, erreur de validation, conflit de persistance, interruption de sécurité. Diagnostic local près du champ/catégorie/panneau concerné ; résumé d'erreurs près des actions de sauvegarde ; conflit bandeau persistant ; sécurité prioritaire. Pas de notifications répétitives identiques. Les matrices ne sont pas des statuts DB ni des codes HTTP nouveaux.

| ID | Situation | Réaction UX | Brouillon |
|---|---|---|---|
| ER06-01 | Configuration incompatible | Identifier les éléments à corriger | Conservé |
| ER06-02 | Catalogue indisponible | Expliquer l'indisponibilité | Conservé |
| ER06-03 | Génération échouée | Maintenir la configuration précédente | Conservé |
| ER06-04 | Composition échouée | Signaler l'apparence non vérifiée | Conservé |
| ER06-05 | Service saturé | Informer sur la possibilité de réessayer | Conservé |
| ER06-06 | Ressource permanente modifiée | Demander une nouvelle décision | Conservé |
| ER06-07 | Ressource permanente indisponible | Proposer une nouvelle sélection autorisée | Conservé |
| ER06-08 | Validation serveur indisponible | Ne pas confirmer l'enregistrement | Conservé |
| ER06-09 | Enregistrement explicitement refusé | Présenter le diagnostic | Conservé |
| ER06-10 | Résultat d'enregistrement indéterminé | Vérifier l'état réel avant toute nouvelle écriture | Conservé |
| ER06-11 | Conflit de révision | Présenter les possibilités de résolution | Conservé |
| ER06-12 | Session invalidée ou autorisation perdue | Suspendre les actions protégées et masquer les contenus concernés | Conservation conditionnée à la sécurité |

| ID | État | Interaction principale |
|---|---|---|
| PS06-01 | Fiche sans modification | Consulter ou modifier |
| PS06-02 | Brouillon modifié | Enregistrer ou annuler |
| PS06-03 | Brouillon incomplet | Compléter les champs requis |
| PS06-04 | Apparence non vérifiée | Prévisualiser ou poursuivre la sauvegarde |
| PS06-05 | Validation en cours | Attendre le résultat |
| PS06-06 | Enregistrement en cours | Empêcher les demandes concurrentes |
| PS06-07 | Enregistrement confirmé | Actualiser la fiche |
| PS06-08 | Enregistrement refusé | Corriger et réessayer explicitement |
| PS06-09 | Résultat indéterminé | Vérifier l'état distant |
| PS06-10 | Conflit de révision | Consulter, conserver ou abandonner |
| PS06-11 | Session invalide | Rétablir une session autorisée |
| PS06-12 | Reprise après interruption | Revérifier les droits, la révision et le brouillon |

```mermaid
flowchart TD
 A[Brouillon modifié] -->|Enregistrer explicitement| B[Validation et persistance]
 B -->|Succès confirmé| C[Actualiser la fiche]
 B -->|Refus confirmé| D[Conserver brouillon et diagnostic]
 B -->|Communication interrompue| E[Résultat indéterminé]
 E -->|Vérification fiable| C
 E -->|Non application confirmée| D
 E -->|Conflit| F[Reprise explicite]
```

Une seule sauvegarde active, édition de l'état soumis suspendue temporairement ; consultation autorisée possible ; génération/sélection suspendues ; réponses anciennes ignorées ; sortie pendant sauvegarde expliquée. Refus confirmé réactive contrôles et conserve brouillon. Résultat indéterminé ni succès ni échec ; pas de réécriture aveugle ; vérification fiable (égalité de données seule insuffisante pour prouver une opération). Sauvegarde possible sans attendre aperçu, avec information et invalidation de la réponse UI, validation serveur obligatoire. Après succès afficher données serveur réelles. Toute normalisation modifiant l'apparence doit être identifiable (A35/CA63).

Conflit de révision : réutiliser transaction et contrôle natifs. Deux administrateurs R1, A sauvegarde R2, B soumet R1 : conflit ; aucune fusion automatique, aucune mise à jour silencieuse du jeton de révision. Maquette « Cette fiche a été modifiée » [Version distante] [Votre brouillon], consultation distante autorisée distincte, différences disponibles ; [Conserver mon brouillon] [Consulter la version enregistrée] [Abandonner mon brouillon et recharger] avec confirmation. Reprise sur nouvelle révision explicite et validée ; pas d'écrasement direct. Conserver brouillon dans les limites de sécurité.

Session invalide constatée : masquer portrait courant, aperçu, miniatures et autres contenus protégés concernés ; interdire génération, prévisualisation, sélection, sauvegarde ; ignorer réponses tardives. « Session administrative invalide » / « Rétablir la session administrative » via mécanisme natif, sans identité fictive de manager. Reprise conditionnée à identité/contexte/droits/révision ; aucun stockage permanent automatique dans navigateur ; pas de promesse de restauration systématique, ni transfert de brouillon à une autre session non habilitée. Aucune nouvelle opération protégée tant que non autorisée.

## 10. Accessibilité et gestion du focus

Ordre logique : onglets → modes → commandes portrait enregistré → aperçu → contrôles de personnalisation → actions globales. Éléments statiques non tabulables. Tab/Maj+Tab, Entrée/Espace, flèches des contrôles natifs, Échap fermeture de dialogue autorisée (pas d'abandon global de fiche). Libellés/valeurs/états accessibles, groupes radio nommés, palettes avec référence textuelle, miniatures nommées, requis explicite, raison d'incompatibilité sans survol, motif de désactivation à proximité, panneau repliable état exposé, JSON diagnostics associés. Dialogues nommés, arrière-plan non modifiable, confinement clavier, focus initial pertinent (action sûre si destructif), restitution à la fermeture.

| Événement | Destination du focus proposée |
|---|---|
| Entrée dans l'onglet Portrait | Premier contrôle pertinent, selon le mode de navigation existant |
| Ouverture du sélecteur | Titre ou champ de recherche |
| Fermeture du sélecteur | Bouton ayant ouvert le sélecteur |
| Ouverture d'une confirmation destructive | Action sûre initiale, lorsque pertinente |
| Annulation d'une confirmation | Contrôle déclencheur |
| Confirmation d'un changement de mode | Premier contrôle pertinent du nouveau mode |
| Actualisation d'une catégorie | Conserver le focus sur le contrôle correspondant |
| Réception d'une prévisualisation | Ne pas déplacer automatiquement le focus |
| Erreur de validation à la sauvegarde | Résumé des erreurs ou premier champ invalide pertinent |
| Conflit de révision | Diagnostic et actions de résolution |
| Invalidation de session | Information de sécurité et action de reprise |
| Fermeture d'un agrandissement | Commande ayant ouvert l'image |

Annonces dynamiques : chargement liste non intrusif, progression génération, résultat synthétique, aperçu disponible/obsolète au changement d'état, validation associée au champ, échec sauvegarde/conflit/session alertes prioritaires. Pas d'annonce de chaque image ou frappe de recherche. Sélecteur : résultat annoncé sans interruption excessive, sélection clavier identifiable, focus stable après actualisation. Thèmes clair/sombre, zoom 200 %, redimensionnement, contraste états/focus, réduction des animations : vérifier au navigateur et avec technologies d'assistance. Pas de revendication de conformité exhaustive à un référentiel externe.

## 11. Réserves techniques et préservation des preuves

| ID original | Point restant à démontrer |
|---|---|
| UX-RES01 | Vérification fiable du résultat d'un enregistrement interrompu |
| UX-RES02 | Reprise sécurisée du brouillon après invalidation de session |
| UX-RES03 | Préservation du focus lors de la reconstruction dynamique des contrôles |
| UX-RES04 | Comportement accessible des messages et dialogues |
| UX-RES05 | Maintien des interactions pendant une prévisualisation et isolation lors de la sauvegarde |
| UX-RES06 | Lisibilité et utilisabilité dans les deux thèmes et les fenêtres réduites |

Autres points déjà identifiés dans PH03–05, regroupés ici sans nouveaux arbitrages : mode administratif autorisé et statut des catalogues, adaptation POR02 et références historiques, contrat de prévisualisation administrative isolée (sans joueur temporaire, ni association), annulation effective et agrandissement brouillon seulement si disponibles, inventaire borné de ressources et métadonnées réelles, identité de contenu revérifiée au moment de la persistance, G06-08 alignement du validateur avec lecture/décodage sécurisé POR05. Protection des octets originaux et des transactions à prouver. L'intégration native, le navigateur, les technologies d'assistance et les véritables rendus Pillow restent à qualifier. Les six réserves UX-RES ne sont pas six anomalies architecturales prouvées. Les catalogues candidats/non disponibles sont des restrictions connues, pas à contourner ni à lever par homologation artistique dans POR06.

Réutiliser POR01 à POR04 clôturés, POR05 dans ses périmètres acquis, PL07.3 R1/R2/R3. Références immuables : `docs/architecture/pl07-3/README.md`, `decisions.md`, `ecarts.md`, `acceptation.md` ; `docs/architecture/por05/referentiel-fonctionnel.md`, `suspension-reprise.md`. Préserver R25-04, R25-08-M, MET-E01, MET-D01–08 ; R25-08-D-DEP et R25-09 hors périmètre. Aucun changement de verdict ni rejeu historique injustifié. CI POR05 de référence : 49390433706, 49475634350, 49476323533, 49477416508, 49477887825, 49488802836, 49490608811, 49493065000, 49496732911. Les dossiers historiques sont autoritatifs pour leurs verdicts ; aucune relecture CI ou nouvelle preuve revendiquée.

## 12. Matrice de couverture par besoin et par lot de recette

| Besoin | Phases / arbitrages | Critères UX principaux |
|---|---|---|
| UX06-01 Organisation | PH01–02, UX-A01–20 | UX-CA01–12, 13–19 |
| UX06-02 Modes et ambiguïté | PH02, UX-A21–40 | UX-CA13–27 |
| UX06-03 Composants | PH03, UX-A41–60 | UX-CA28–42 |
| UX06-04 Comparaison | PH04, UX-A61–80 | UX-CA43–57 |
| UX06-05 États et erreurs | PH04–06, UX-A61–80, 96–98, 101–114 | UX-CA43–57, 69–70, 73–82 |
| UX06-06 Sélection permanente | PH05, UX-A81–100 | UX-CA58–72 |
| UX06-07 Accessibilité | PH01–06, UX-A115–119 | UX-CA11, 83–86, dialogues des phases précédentes |
| UX06-08 Cohérence | PH01, PH06, UX-A01–06, 120 | UX-CA01, 10, 12, 87 |

Les 12 stories et 7 campagnes John restent inchangées. C1 registre 12 ; C2 fiche/modes 10 ; C3 génération/personnalisation 16 ; C4 prévisualisation/concurrence 22 ; C5 personnalisés/persistance 30 ; C6 sécurité/résilience 18 ; C7 intégration navigateur/GAP28 10 ; total indicatif 118. Intégrer la recette UX aux campagnes existantes, pas 87 tests supplémentaires systématiques. C7 / S11 : navigateur, rendu natif, accessibilité et thèmes ; C1–C6 : preuves fonctionnelles et interactions correspondantes. Clôture GAP28 seulement lorsque PL07.3-CA33 (« Le Data Studio permet la prévisualisation et la gestion manuelle. »), CA34 (« Une erreur de portrait ne bloque pas la consultation du joueur. »), CA35 (« Les portraits personnalisés sont protégés du nettoyage du cache. ») sont démontrés, avec couverture des exigences POR06 et preuves acquises.

## 13. Vérification inverse des 178 exigences fonctionnelles

Le référentiel distant au commit indiqué a été relu : 60 lignes POR06-D, 70 lignes CA et 48 lignes A, soit 178 exigences. Les références Dxx dans ce dossier désignent les POR06-Dxx, non les décisions PL07.3. Les références CAxx et Axx désignent celles de POR06, non celles de POR05. Contrôle documentaire des références explicites dans les 87 lignes UX-CA : 33 décisions, 44 critères et 32 arbitrages distincts (109/178). Les 69 autres références sont couvertes par les rattachements complémentaires ci-dessous. Ce tableau ne change aucun libellé original et ne prétend pas que chaque exigence technique possède un critère UX dédié.

| Exigences non citées directement dans les lignes UX-CA | Rattachement de conception ou preuve attendue |
|---|---|
| D03, D10, D13, D14 ; CA01, CA07, CA08 ; A03, A04, A05 | PUX01, sections 4 et 7 ; UX-A10, 63, 78–80 ; C1/C2, preuve réelle de résolution POR05 et des profils 128/256/512 |
| D07, D08, D12, D16 ; CA02, CA03, CA04, CA05, CA06 ; A01, A06, A08 | PUX01, section 4, matrice générale ; C1/C2 : filtre présence, chargement réseau différé, registre utilisable, N01 autorisé et distinction de l'état ambigu. UX-A01, 20, 23, 64 ; UX-CA14, 62 (ce dernier spécifique au sélecteur, ne remplace pas CA05 registre) |
| D23 ; A36 ; CA64 | TR06-01–09, UX-A24–40 ; C2/C5 : validation exclusive des deux champs et atomicité même en cas d'échec |
| D38, D39 ; CA17, CA27 ; A25 | PUX02/04, PV06-01–05 ; UX-A12, 65–66 ; C3/C4 : génération et aperçu explicite avant sauvegarde sans joueur temporaire |
| D04, D40 ; CA29 | UX-A06, 54, 63 ; section 7 ; C4/C7 : unique moteur Pillow natif, aucune composition navigateur (preuve technique, pas seulement aspect visuel) |
| D44, D45, D46, D47, D48 ; CA33, CA34, CA35, CA43, CA47 ; A15, A16 | CP06, UX-A81–100 ; C5/C6 : contrôle de formats et limites POR05, octets intacts, exclusion chemins cache et arbitraires, protection de l'original lors du nettoyage ; preuves POR04/POR05 réutilisables, compléter intégration |
| D05, D50 ; CA37, CA38, CA39 ; A35 ; CA63 | PS06, ER06, UX-A103–112 ; C5 : 44 champs préservés, validateur POR01, seules modifications explicites, atomicité, révision, normalisation affectant apparence signalée (vérification explicite de CA63) |
| D55, D56, D57, D58 ; CA41, CA42, CA45 ; A09, A20, A46 | UX-A64, 71, 76, 80, 82, 98, 113–114 ; C6 : session Studio native, refus non divulguant, quotas/temporisation, aucune association ou droit de jeu conféré au brouillon |
| D06, D59 ; CA48 ; A19 | Sections 3, 6, 7, 11 ; C6 : contexte administratif intrinsèque, pas de métier fictif ni levée des dépendances suspendues |
| A13 | UX-A50–58, section 6 ; C3 : contrôles guidés par catalogues |
| D60 ; CA49, CA50 | Section 12, S12/C7 : consolidation de GAP28 et réutilisation des preuves sans rejeu |

Bilan de rattachement documentaire : 60/60 décisions, 70/70 critères, 48/48 arbitrages. La couverture n'est pas une validation technique. Les références complémentaires indiquent les parcours, spécifications ou campagnes responsables ; toutes les exigences du référentiel John restent à satisfaire selon leur preuve propre, même si aucune nouvelle preuve UX n'est requise. Les liens ne remplacent pas une matrice de résultats d'exécution. En particulier, les critères CA01–08 du registre et de la fiche ne sont pas tous couverts explicitement par les 87 critères UX originaux ; ils restent dans les campagnes fonctionnelles C1/C2. Les preuves techniques de sécurité, d'atomicité et de protection des originaux restent obligatoires.

## 14. Transmission à Amelia (à utiliser après publication autorisée)

Active exclusivement Amelia, agent Développeur BMAD Method v6.12.4 du projet BB. Commence exclusivement la réalisation et la qualification technique de POR06 — Intégration des portraits dans Data Studio (GAP28), après autorisation explicite de réalisation.

Dépôt JeanLamora75/BB, branche spike/por06-data-studio. Référentiel fonctionnel : docs/architecture/por06/referentiel-fonctionnel.md au commit e8a2f322dc6758618f5208bf6b1cbceb246bc976. Dossier UX à publier ultérieurement : docs/architecture/por06/dossier-ux.md ; utiliser le SHA distant effectivement vérifié lors de sa publication (ne pas inventer le SHA ni supposer la publication effectuée).

John : 60 décisions, 70 critères, 48 arbitrages, 16 écarts/besoins G06, 18 risques R06, 12 stories et 7 campagnes (118 scénarios indicatifs). Sally : 120 arbitrages UX, 87 critères de recette, huit parcours, neuf transitions, matrices générale/PV06/CP06/PS06/ER06, six réserves UX-RES. Respecter les formulations et les limites, sans rouvrir les décisions validées. Charger seulement les sections utiles au lot courant.

1. Inventorier l'existant et les preuves réutilisables ; établir la matrice de preuves POR06, corriger exclusivement les écarts réels.
2. DEV06-01 registre/filtres/miniatures/consultation : profils PNG 128/256/512, chargement réellement différé, N01 autorisé, continuité de la fiche et de l'agrandissement.
3. DEV06-02 modes et états historiques : trois modes exclusifs, diagnostic ambigu, neuf transitions et confirmations, aucune mutation implicite, préserver les modifications non graphiques autorisées.
4. DEV06-03 POR02/personnalisation : catalogues natifs, statuts et mode autorisé, références versionnées, JSON avancé validé, aucune substitution ni homologation artistique anticipée.
5. DEV06-04 prévisualisation administrative : portrait enregistré/brouillon/aperçu distincts, demande explicite, isolation des associations, concurrence bornée, réponses obsolètes ignorées, aucune création temporaire, validation et composition natives. Ne proposer annulation effective ni agrandissement brouillon que si contrat disponible et démontré.
6. DEV06-05 sélection des originaux permanents : bibliothèque autorisée et bornée, métadonnées réelles, vérification à la sélection et à l'enregistrement, cohérence du validateur avec POR05, refus des ressources modifiées/interdites, originaux intacts. Aucun import, modification physique, déplacement ou suppression.
7. DEV06-06 persistance : transitions atomiques, révision et transaction, brouillon conservé en cas de refus, résultat indéterminé sans réécriture aveugle, pas de fusion automatique, reprise explicite, affichage de la réponse persistée et des normalisations affectant l'apparence.
8. DEV06-07 sécurité/résilience : session Studio native, budgets explicites, refus non divulguants, retrait des images lorsque perte de droits constatée, reprise du brouillon uniquement autorisée ; pas de stockage permanent automatique ni confusion administrateur/manager.
9. DEV06-08 recette UX et GAP28 : navigateur réel, clavier, focus, dialogues, annonces, thèmes clair/sombre, zoom/redimensionnement, rendus natifs Pillow. Démontrer les 87 critères UX avec les 70 critères fonctionnels et les preuves techniques, traiter UX-RES01–06 et les réserves conditionnelles de la section 11. Ne pas multiplier les tests si une preuve acquise suffit. Consigner les résultats et ne clôturer que sur preuve de PL07.3-CA33/34/35 et de GAP28.

Préserver POR01–04 clôturés, POR05 dans ses périmètres acquis, R1/R2/R3, R25-04, R25-08-M, MET-E01 et MET-D01–08 inchangés ; R25-08-D-DEP et R25-09 hors périmètre. Aucun nouveau moteur navigateur, aucune donnée métier fictive, aucun générateur complet de joueurs, aucune anticipation POR07/POR08 ou homologation artistique complète. Utiliser uniquement la branche de réalisation explicitement autorisée ; ne modifier ni main ni Jira. Aucun autre agent ni workflow BMAD sans autorisation. Signaler les blocages réels avant de modifier les contrats historiques. Commencer par DEV06-01 et la matrice de preuves, sans rejeu redondant.

## 15. Publication proposée (non effectuée)

Destination : `docs/architecture/por06/dossier-ux.md`, branche `spike/por06-data-studio`. Vérifier la tête de branche et l'absence de conflit avant publication. Commit documentaire proposé : `docs(por06): consolidate validated UX design dossier`. Relire le fichier distant et vérifier son identité avec le fichier autorisé, le commit et la liste des fichiers modifiés. Ne modifier aucun référentiel original. Actualiser le prompt Amelia avec le SHA publié. Aucune publication autorisée dans la présente mission.

Sources de vérification : [référentiel fonctionnel](https://github.com/JeanLamora75/BB/blob/e8a2f322dc6758618f5208bf6b1cbceb246bc976/docs/architecture/por06/referentiel-fonctionnel.md), [éditeur joueurs](https://github.com/JeanLamora75/BB/blob/e8a2f322dc6758618f5208bf6b1cbceb246bc976/admin/data-studio/editors/players.mjs), [Slate Studio](https://github.com/JeanLamora75/BB/blob/e8a2f322dc6758618f5208bf6b1cbceb246bc976/admin/data-studio/slate-studio.css), [POR02](https://github.com/JeanLamora75/BB/blob/e8a2f322dc6758618f5208bf6b1cbceb246bc976/scripts/portraits/v2/por02/generator.py), [POR01](https://github.com/JeanLamora75/BB/blob/e8a2f322dc6758618f5208bf6b1cbceb246bc976/scripts/portraits/v2/por01/graphics.py), [suspension POR05](https://github.com/JeanLamora75/BB/blob/e8a2f322dc6758618f5208bf6b1cbceb246bc976/docs/architecture/por05/suspension-reprise.md).