# DS-UX05.12 — Composants transversaux — V1
Statut : validé intégralement par l'utilisateur le 10 décembre 2026 (COM-UX01–20, COM-CA01–25, D304–D328, DS-UI-COM V1.0). D01–D303 préalablement validés. Extension DS-UI-COM V1.0 validée, Slate Studio, G01–G06, 1920x1080 nominal, 1280x720 cible. Base auditée 4066e2d5e3f1dcc9e91a62a4ed11681345efe46e.
Source ciblée : admin/data-studio/components/reference-csv.mjs : export générique BOM UTF-8, séparateur point-virgule, CRLF, guillemets échappés, scalaire JSON.stringify, lignes archivées exclues. Contrats spécialisés (localisation, mécaniques) distincts ; ne pas généraliser ces formats sans preuve. Réutiliser les contrôles service et protections existants.
## Maquettes
COM-UX01 Navigation : quatre familles, 224/56 px, état courant, focus, libellé accessible, contexte conservé.
COM-UX02 Barre contextuelle : fil, titre, action principale, menu CSV, actions secondaires, compteurs attestés.
COM-UX03 Recherche/filtres : saisie, filtres actifs, remise à zéro, tri et état mémorisés par référentiel, résultats vides explicites.
COM-UX04 Tableau : 40/56 px, colonnes facultatives, tri, sélection, actions secondaires, en-têtes stables, clavier ; code accessible.
COM-UX05 Inspecteur : 320–560 px, 400 défaut, aperçu/relations/technique selon référentiel, extension, aucun empilement de modales.
COM-UX06 Formulaire : libellés, obligatoire/facultatif, contrôles typés, erreurs liées au champ, incompatibilités sans effacement, contrat serveur autoritatif.
COM-UX07 Sélecteur relationnel : recherche, libellé/code, sélection unique ou multiple seulement selon contrat, références absentes visibles, consultation liée et retour contexte.
COM-UX08 Sélecteur image : aperçu proportionné, nom de fichier, filtre, états non associé/absent/repli/présent, aucune modification binaire, préserver référence historique.
COM-UX09 Ordonnancement : positions explicites, boutons monter/descendre, clavier, glisser-déposer facultatif, préserver règles métier de répétition et ordre.
COM-UX10 Enregistrement : enregistrer/rester, fermer, créer selon compatibilité ; état en cours, succès attesté, erreur, succès partiel explicite, pas de double envoi.
COM-UX11 Brouillons : enregistrer et continuer, abandonner, rester ; si échec garder brouillon ; protéger navigation, sélection, fermeture et changement de type.
COM-UX12 Dépendances : relations directes attestées, indirectes facultatives, confirmer modification partagée si requise ; compteurs inconnus non assimilés à zéro.
COM-UX13 Duplication : expliciter copié/régénéré/non repris selon contrat ; nouvelle identité ; aucune réaffectation automatique.
COM-UX14 Suppression : nom/code, portée et dépendances, confirmation explicite, blocage serveur conservé, aucune cascade ajoutée.
COM-UX15 CSV G06 : menu selon référentiel ; fichier, contrôle, confirmation ; compteurs, diff, erreurs/avertissements, empreinte et limites selon contrat ; absence de ligne sans suppression implicite ; export générique préservé.
COM-UX16 Notifications : succès seulement après réponse, erreur persistante et actionable, avertissement distinct de blocage, non-survenance normale non erreur, annonces accessibles.
COM-UX17 Comparateur : avant/après d'états attestés même contexte, variation demandée/effective si disponible, base/effectif distincts, inconnue distincte de zéro, sens métier.
COM-UX18 Journal/technique : ordre et traces attestés, session isolée, JSON lecture seule/copie, aucune persistance d'audit supposée.
COM-UX19 Clavier : Tab/focus, Escape protégé, Ctrl+K recherche, Ctrl+S enregistrer, Ctrl+Shift+S enregistrer-fermer, Ctrl+Enter enregistrer-créer si compatibles ; conflits navigateur et accessibilité à qualifier, alternatives visibles.
COM-UX20 États/thèmes : chargement, vide, partiel, indisponible, obsolète, lecture seule ; Slate clair et Foundry sombre ; WCAG 2.2 AA applicable, 200% zoom, clavier, 1280x720 ; pas de certification avant tests.
## Décisions validées
D304 bibliothèque commune ; D305 navigation ; D306 barre contextuelle ; D307 recherche/filtres ; D308 tableau ; D309 inspecteur ; D310 formulaire typé ; D311 sélecteur relationnel ; D312 sélecteur image ; D313 ordonnancement ; D314 modes enregistrement ; D315 protection brouillons ; D316 dépendances ; D317 duplication ; D318 suppression ; D319 CSV G06 ; D320 conserver contrats CSV spécialisés ; D321 notifications ; D322 comparateur ; D323 journal et JSON ; D324 clavier ; D325 états ; D326 thèmes et accessibilité ; D327 mutualisation sans imposer architecture ; D328 critères COM-CA01–25.
## Critères validés
CA01 navigation sans doublon ; CA02 contexte stable ; CA03 filtres/tri ; CA04 tableau clavier et colonnes ; CA05 inspecteur ; CA06 formulaire typé ; CA07 erreur sans perte ; CA08 sélecteur relationnel ; CA09 états images ; CA10 ordre ; CA11 sauvegarde confirmée ; CA12 double envoi évité ; CA13 brouillon protégé ; CA14 dépendances attestées ; CA15 duplication explicite ; CA16 suppression sûre ; CA17 CSV formats ; CA18 preview/diff/empreinte selon contrat ; CA19 notifications ; CA20 comparaison fidèle ; CA21 journal/JSON ; CA22 clavier ; CA23 disponibilité/obsolescence ; CA24 thèmes/zoom/1280x720 ; CA25 moteur/données/contrats préservés.
## Priorités de réalisation proposées
P0 protections, contrats et états ; P1 navigation/tableaux/formulaires/sélecteurs/CSV ; P2 comparateurs, journal et confort. Les priorités ne sont pas un plan de développement validé. Réutilisation des composants spécialisés sans imposer une API universelle.
## Limites
Maquettes conceptuelles, exemples fictifs, aucune qualification navigateur ou contraste. Les prototypes interactifs ne sont pas archivés à l'identique. Aucun code ni modification main/Jira. Après validation, DS-UX06 consolidation et qualification documentaire UX, puis DS-UX07 transmission à Amelia.
