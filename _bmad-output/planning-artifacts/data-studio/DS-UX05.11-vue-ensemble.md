# DS-UX05.11 — Vue d'ensemble — V1
Statut : proposition Sally, à valider. D01–D283 validés. Slate Studio DS-UI V1.0, G01, 1920x1080 nominal, 1280x720 cible. Base auditée 4066e2d5e3f1dcc9e91a62a4ed11681345efe46e.
Source ciblée : admin/data-studio/app.mjs ; réutiliser GET /api/config, /api/references/{table}, /api/destinations, /api/image-files/{table}, services de localisation déjà audités. Aucun endpoint agrégé attesté ; qualification du coût et du périmètre nécessaire. Lecture seule, chargement progressif, pas de balayage des dépendances fiche par fiche, pas de mutation ni nouveau stockage métier.
## Maquettes
OVR-UX01 Accueil G01 : contexte, priorités actionnables, référentiels, localisation, visuels, reprise locale.
OVR-UX02 Synthèse des huit référentiels : compteurs de lignes attestés, accès direct, zéro distinct d'indisponible ; pas de pourcentage d'achèvement du jeu.
OVR-UX03 File qualité : anomalies attestées et compléments facultatifs séparés ; regroupement par catégorie avec liens filtrés ; pas de statut de workflow.
OVR-UX04 Couverture EN/FR : périmètre service, présents/total, manquants, repli non compté, domaine si dérivable, N/A si total nul.
OVR-UX05 Visuels : sponsor logo_file, item icon_file/illustration_file ; absence association distincte de fichier absent ; illustration avec fallback icône distinguée ; aucun décodage massif, fichier présent ne signifie pas image valide.
OVR-UX06 Relations : détecter seulement références non vides absentes d'un référentiel complètement chargé, contraintes attestées ; pas de scan N+1, pas de correction automatique, absence de relation facultative non erreur.
OVR-UX07 Accès rapides : création et import via éditeurs/assistants existants, sans action automatique ; contexte préservé.
OVR-UX08 Reprise locale : dernier référentiel, sélection, filtres, tri et défilement selon D54 ; aucun journal d'audit ou suivi multi-utilisateur promis ; ne pas persister de brouillon sensible supplémentaire.
OVR-UX09 Fraîcheur : actualisation explicite, heure de collecte, compteurs partiels, erreurs par panneau, données anciennes signalées ; ignorer réponses obsolètes, pas de polling automatique.
OVR-UX10 Environnement : identité et connexion attestées ; distinguer données métier, JSON locaux et laboratoire bb_test ; ne pas appeler API laboratoire en POST depuis accueil.
OVR-UX11 États : chargement, vide, indisponible, partiel, aucune anomalie détectée dans périmètre ; pas de score global ni certification de qualité.
OVR-UX12 Adaptation : clair/sombre, clavier, 1920x1080/1280x720, cartes compactes, liens accessibles, ordre priorité avant volume.
## Décisions proposées
D284 accueil G01 orienté production ; D285 compteurs attestés ; D286 pas de score global d'achèvement ; D287 accès directs filtrés ; D288 distinguer anomalies et compléments ; D289 couverture linguistique existante ; D290 distinguer présence/repli ; D291 état des associations graphiques ; D292 distinguer fallback et absence de fichier ; D293 relations attestées uniquement ; D294 aucun balayage N+1 ; D295 raccourcis sans mutation automatique ; D296 reprise locale ; D297 actualisation explicite et fraîcheur ; D298 chargement progressif et partiel ; D299 identité environnement attestée ; D300 séparation laboratoire et accueil ; D301 états explicites ; D302 thèmes/clavier/Desktop ; D303 critères OVR-CA01–20.
## Critères proposés
CA01 accueil accessible ; CA02 huit compteurs attestés ; CA03 zéro/inconnu distincts ; CA04 absence de score d'achèvement ; CA05 liens filtrés exacts ; CA06 anomalies/compléments distincts ; CA07 couverture conforme ; CA08 repli exclu ; CA09 associations graphiques ; CA10 fichier absent/fallback distincts ; CA11 relations vérifiables ; CA12 absence de scan N+1 ; CA13 accès rapides sans mutation ; CA14 reprise contexte ; CA15 fraîcheur ; CA16 erreurs partielles ; CA17 environnement attesté ; CA18 aucun POST laboratoire automatique ; CA19 thèmes/clavier/1280x720 ; CA20 données et moteur préservés.
## Limites
Maquettes conceptuelles, statistiques fictives, aucune exécution API ni mesure navigateur. Disponibilité des filtres, intégralité des listes, coût des GET, identité environnement et règles de complétude à qualifier. Aucun nouvel endpoint imposé, aucune certification automatique. Prochaine étape après validation : DS-UX05.12 Composants transversaux.
