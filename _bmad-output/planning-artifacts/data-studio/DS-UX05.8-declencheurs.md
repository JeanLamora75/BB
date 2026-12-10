# DS-UX05.8 — Déclencheurs — V1
Statut : validé intégralement par l'utilisateur le 10 décembre 2026 (TRG-UX01–10, TRG-CA01–14, D220–D233). D01–D219 validés. Slate Studio DS-UI V1.0, G02/G03/G06. Base auditée 4066e2d5e3f1dcc9e91a62a4ed11681345efe46e.
Source : admin/data-studio/config/references.json, déjà consultée en DS-UX05.7. Propriétés code/type ; types daily, consume, equip, match_validated. Relation events.trigger_code. Aucune nouvelle mécanique, fréquence, programmation ou simulation autonome.
## Maquettes
TRG-UX01 Catalogue compact : libellé dérivé, type, code accessible, utilisations attestées si disponibles, recherche/filtre/tri, inspecteur ; pas de galerie.
TRG-UX02 Inspecteur : synthèse, événements associés, technique ; lecture seule.
TRG-UX03 Éditeur G03 : code selon contrat, type, aperçu, sauvegarde et protection du brouillon ; pas d'éditeur plein écran obligatoire.
TRG-UX04 Sélecteur des quatre types : pictogramme, libellé, code, description prudente ; ne pas supposer unicité ni créer de type.
TRG-UX05 Lecture du cycle : signal de déclenchement vers événements associés, condition/carence/probabilité/résolution selon contrat ; schéma pédagogique sans ordre moteur garanti.
TRG-UX06 Utilisations : events.trigger_code, navigation contextuelle vers événements ; nombre attesté ou indisponible, zéro non assimilé à invalidité.
TRG-UX07 Modification partagée : avant/après et dépendances, confirmation selon contrat, duplication sans réaffectation ; pas de changement automatique des événements.
TRG-UX08 Qualification : accès au simulateur Événements ou Laboratoire selon capacités existantes ; aucun lancement automatique, aucune écriture ni simulateur autonome.
TRG-UX09 Opérations et états : CSV, duplication, suppression, erreurs, référence inconnue et brouillon ; préserver contrats existants.
TRG-UX10 Adaptation : clair/sombre, clavier, 1920x1080 nominal, 1280x720 cible, inspecteur rétractable.
## Décisions validées
D220 catalogue compact Slate ; D221 libellés dérivés sans nouveau champ ; D222 inspecteur à trois onglets ; D223 G03 prioritaire ; D224 sélecteur des quatre types attestés ; D225 distinguer type et instance ; D226 expliquer rôle sans simuler fréquence ; D227 visualiser relation déclencheur/événement ; D228 présenter dépendances attestées ; D229 sécuriser modification partagée et duplication ; D230 réutiliser simulations existantes sans moteur autonome ; D231 opérations communes ; D232 adaptation thèmes/clavier ; D233 critères TRG-CA01–14.
## Critères validés
CA01 consultation 1 clic ; CA02 recherche/filtre/tri ; CA03 quatre types attestés ; CA04 code accessible ; CA05 éditeur compact ; CA06 distinction type/instance ; CA07 lecture métier fidèle ; CA08 dépendances attestées ; CA09 navigation liée et retour contexte ; CA10 changement partagé protégé ; CA11 qualification via outils existants sans nouveau moteur ; CA12 CSV/duplication/suppression/brouillons préservés ; CA13 thèmes/clavier/1280x720 ; CA14 moteur et données préservés.
## Limites
Maquettes conceptuelles, données d'exemple fictives, aucune qualification navigateur. Vérifier contraintes d'unicité, de modification de code/type, duplication, CSV, compteurs et possibilités de navigation vers simulateurs. Prochaine étape après validation : DS-UX05.9 Traductions.
