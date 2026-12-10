# DS-UX05.6 — Résolutions — V1
Statut : validé intégralement par l'utilisateur le 10 décembre 2026 (RES-UX01–15, RES-CA01–20, D178–D200). Prérequis D01–D177 validés. Slate Studio DS-UI V1.0, G02/G03/G04/G06. Base auditée 4066e2d5e3f1dcc9e91a62a4ed11681345efe46e. Aucun changement métier.
## Maquettes
RES-UX01 Catalogue : libellé/code, méthode, faces si applicable, nombre de résultats et associations, recherche/tri/filtres, inspecteur.
RES-UX02 Inspecteur : synthèse, résultats, utilisations, technique.
RES-UX03 Éditeur G04 : définition/résultats/utilisations/technique, configuration 65% et simulation 35%, sauvegarde fixe, panneau rétractable.
RES-UX04 Méthode : options provenant exclusivement du contrat existant, nombre de faces conditionnel, changement incompatible signalé sans effacement silencieux.
RES-UX05 Carte des faces : sélection d'une face, état configuré/non configuré, distinction absence de résultat et résultat sans effet selon contrat. Grille paginable pour grands dés. Exemple D6 fictif.
RES-UX06 Éditeur de résultat : seuil/face et propriétés réellement prises en charge ; association d'effets existants, pas de nouveau moteur.
RES-UX07 Effets ordonnés : liste numérotée, ajout, retrait, déplacement clavier, consultation liée ; préserver règles de répétition et d'ordre.
RES-UX08 Distribution : probabilités théoriques uniquement si méthode et mapping attestés ; D6 uniforme illustratif, aucun nouveau poids ni règle de sélection.
RES-UX09 Simulation : état initial, tirage aléatoire ou forcé selon service ; distinguer définition enregistrée/brouillon ; invalidation des résultats obsolètes.
RES-UX10 Comparateur : avant/après, variation effective, résultats non numériques, données absentes explicitement.
RES-UX11 Trace : résultat sélectionné, effets appliqués dans ordre attesté, erreurs et étapes non exposées distinguées.
RES-UX12 Couverture : contrôler faces manquantes, doublons, références invalides conformément au contrat ; avertissement distinct de blocage.
RES-UX13 Dépendances : objets/événements et autres associations attestées ; modification partagée confirmée selon contrat ; duplication sans réaffectation automatique.
RES-UX14 Opérations : duplication, CSV, suppression, sauvegarde et erreurs selon contrats existants ; composants communs.
RES-UX15 Adaptation : clair/sombre, 1920x1080 nominal, 1280x720 cible, clavier, panneau simulation rétractable.
## Décisions validées
D178 catalogue Slate ; D179 libellé métier sans champ nouveau ; D180 inspecteur ; D181 G04 ; D182 quatre sections ; D183 méthode contextuelle ; D184 protéger changements incompatibles ; D185 grille de faces ; D186 distinguer résultat absent et sans effet ; D187 éditeur de résultat dédié ; D188 ordre des effets ; D189 réutiliser sélecteur relationnel ; D190 distribution attestée ; D191 tirage aléatoire/forcé ; D192 identifier version simulée ; D193 comparateurs ; D194 trace attestée ; D195 contrôle couverture ; D196 dépendances ; D197 sécuriser modifications partagées ; D198 opérations communes ; D199 adaptation desktop et clavier ; D200 critères RES-CA01–20.
## Critères validés
CA01 consultation 1 clic ; CA02 recherche/filtres ; CA03 méthode lisible ; CA04 champs contextuels ; CA05 changement sans perte silencieuse ; CA06 faces lisibles ; CA07 distinguer absent/sans effet ; CA08 association effets ; CA09 ordre ; CA10 probabilités conformes ; CA11 modes simulation existants ; CA12 version simulée visible ; CA13 résultat obsolète signalé ; CA14 avant/après ; CA15 trace attestée ; CA16 couverture conforme ; CA17 dépendances ; CA18 CSV/duplication/suppression et protection saisies ; CA19 thèmes/clavier/1280x720 ; CA20 moteur et données préservés.
## Limites
Maquettes conceptuelles, exemples et calculs fictifs, aucune qualification navigateur. Méthodes exactes, règles de couverture, probabilités, duplication, CSV et données de trace à vérifier avant implémentation. Pas d'assets graphiques définitifs. Prochaine étape après validation : DS-UX05.7 Conditions.
