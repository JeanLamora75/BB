# DS-UX05.7 — Conditions — V1
Statut : validé intégralement par l'utilisateur le 10 décembre 2026 (CON-UX01–12, CON-CA01–18, D201–D219). D01–D200 validés. Slate Studio DS-UI V1.0, G02/G03/G06. Base auditée 4066e2d5e3f1dcc9e91a62a4ed11681345efe46e.
Source ciblée : admin/data-studio/config/references.json. Cibles character/coach/team ; 24 métriques déclarées ; opérateurs eq/ne/lt/lte/gt/gte/contains/not_contains ; value scalaire. Les combinaisons et types exacts sont à qualifier côté service. Aucun nouveau moteur ni conditions composites.
## Maquettes
CON-UX01 Catalogue : phrase métier dérivée, cible, donnée, opérateur, valeur typée, utilisations si disponibles ; recherche, filtres et tri ; pas de galerie.
CON-UX02 Inspecteur : règle, utilisations, technique ; code accessible ; lecture seule par défaut.
CON-UX03 Éditeur G03 : cible, donnée, opérateur, valeur ; aperçu de phrase ; extension si nécessaire ; sauvegarde et protection du brouillon.
CON-UX04 Cible et métrique : choix compatibles attestés, signaler incompatibilités sans effacement silencieux.
CON-UX05 Opérateurs : égal/différent/inférieur/inférieur ou égal/supérieur/supérieur ou égal/contient/ne contient pas ; filtrer selon contrat.
CON-UX06 Valeur : contrôles adaptés au scalaire réellement accepté (nombre, booléen, texte si autorisés), préserver type et distinction vide/zéro/faux.
CON-UX07 Lecture métier : phrase dérivée sans champ SQL ; code et valeur brute consultables.
CON-UX08 Comparateur pédagogique : exemple numérique fatigue >= 60, valeur observée, seuil, résultat ; outil de compréhension local non autoritatif, pas de nouveau simulateur métier ; intégrer résultats du service uniquement si disponibles.
CON-UX09 Cas limites : seuil exact, voisinage, égalité stricte, absence de donnée distincte de faux ; résultat réel non présumé.
CON-UX10 Utilisations : events.condition_code et effects.duration_condition_code ; distinction éligibilité/maintien ; consultation liée, modification partagée confirmée si requise ; duplication sans réaffectation.
CON-UX11 Opérations et états : CSV, duplication, suppression, erreurs, référence manquante, modification non enregistrée ; préserver contrats existants.
CON-UX12 Adaptation : clair/sombre, clavier, 1920x1080 nominal, 1280x720 cible, inspecteur rétractable.
## Décisions validées
D201 catalogue Slate ; D202 phrase métier dérivée ; D203 inspecteur à trois onglets ; D204 G03 prioritaire ; D205 sélection contextuelle des cibles/données ; D206 opérateurs lisibles et filtrés ; D207 valeur typée ; D208 préserver vide/zéro/faux ; D209 protéger changements incompatibles ; D210 aperçu immédiat ; D211 comparateur pédagogique sans moteur parallèle ; D212 distinguer faux/non évalué/erreur ; D213 présenter cas limites ; D214 dépendances directes ; D215 distinguer éligibilité et maintien ; D216 sécuriser modifications partagées et duplication ; D217 opérations communes ; D218 adaptation thèmes/clavier ; D219 critères CON-CA01–18.
## Critères validés
CA01 consultation 1 clic ; CA02 recherche/filtres ; CA03 phrase fidèle ; CA04 code accessible ; CA05 choix compatibles ; CA06 huit opérateurs déclarés accessibles selon contrat ; CA07 valeur typée ; CA08 vide/zéro/faux distincts ; CA09 incompatibilité sans perte ; CA10 aperçu ; CA11 comparateur explicitement pédagogique ; CA12 faux/non évalué/erreur distincts ; CA13 cas limites ; CA14 dépendances attestées ; CA15 modification partagée et duplication sûres ; CA16 CSV/suppression/saisie préservés ; CA17 thèmes/clavier/1280x720 ; CA18 moteur et données préservés.
## Limites
Maquettes conceptuelles, exemples fictifs, aucune validation navigateur. Pas de service autonome d'évaluation supposé ; vérifier types scalaires, opérateurs par métrique et diagnostics avant implémentation. Pas d'assets définitifs. Prochaine étape après validation : DS-UX05.8 Déclencheurs.
