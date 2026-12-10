# DS-UX06.3 — Qualification documentaire des critères — V1
Statut : proposition à valider. DS-UX06.2 validé avec réserves. Aucun test exécuté, aucun Go développement.
## Couverture
242 identifiants : SP14 IT17 OBJ20 EVT22 EFF24 RES20 CON18 TRG14 LOC24 LAB24 OVR20 COM25. 145 libellés abrégés repris des sept livrables GitHub ; 51 résumés non verbatim issus du contexte conversationnel (SP/IT/OBJ) ; 46 libellés EVT/EFF non retrouvés individuellement. 196/242 disposent d'une orientation de vérification, non de scénario exécutable certifié. Voir DS-UX06.3-registre-criteres.md. Les 46 restent validés historiquement, non qualifiables individuellement sans source. Aucun libellé inventé.
## Méthodes et preuves
Q01 interaction : état initial, actions, résultat observable, contexte de retour ; capture ou trace navigateur. Une consultation = une activation depuis ligne visible, hors recherche préalable.
Q02 visuel/accessibilité : deux thèmes, 1920x1080 et 1280x720, clavier, focus, zoom 200%, contraste applicable ; captures et mesures, aucun certificat avant essais.
Q03 contrat/intégration : données de référence attestées, requête/réponse, avant/après, absence de mutation supplémentaire ; tests de non-régression. Formats CSV et modes spécifiques conservés.
Q04 robustesse : échec réseau, validation, conflit et résultat incertain selon contrat ; conservation de saisie, pas de succès fictif, pas de double envoi.
Q05 données/restitution : valeurs et provenance comparées à réponse réelle, absence/inconnu/zéro/faux distincts ; aucune donnée DS-DEMO utilisée comme oracle métier.
## Scénarios de qualification proposés (non exécutés)
QA01 consultation et retour : SP/IT/OBJ/RES/CON/TRG-CA01, COM-CA02 ; sélection d'une ligne visible, ouverture inspecteur en une activation, retour préserve contexte.
QA02 sauvegarde et brouillons : COM-CA11–13, LOC-CA07–10/19 ; provoquer échec puis reprise, brouillon conservé, succès seulement attesté, sauvegarde EN réussie et FR échouée explicitement partielle si parcours regroupé disponible.
QA03 CSV : COM-CA17–18, LOC-CA20–21, RES-CA18, CON-CA16, TRG-CA12 ; fichier conforme, erreur, prévisualisation obsolète selon contrat ; comparaison avant/après et absence de suppression implicite ; vérifier format par référentiel.
QA04 Laboratoire : LAB-CA01/10/19/20/24, OVR-CA18 ; environnement attesté, requête consommation interrompue, rejeu identique requestId/payload, pas de deuxième consommation ; conflit préfixe ; aucun POST laboratoire depuis accueil. Exiger preuve serveur et état test.
QA05 simulation : RES-CA10–15/20, CON-CA11–13, COM-CA20 ; comparer réponse du moteur, version simulée, avant/après et trace ; résultat obsolète signalé ; démonstration pédagogique non autoritative.
QA06 localisation : LOC-CA03–04/12–17/22, OVR-CA07–08 ; clé absente avec repli, paramètre divergent, pluriel other, aperçu service, suppression par langue ; couverture conforme, aucune suppression d'entité.
QA07 dépendances : COM-CA14–16, OVR-CA11–12, CON-CA14–15, TRG-CA08/10 ; référence partagée, suppression bloquée selon serveur, compteur inconnu distinct de zéro ; pas de balayage N+1.
QA08 accessibilité : COM-CA04/22/24, critères thèmes/clavier/desktop des familles ; navigation clavier et focus, contraste WCAG applicable, 200% zoom et reflow ; vérifier commandes visibles et alternatives raccourcis.
QA09 visuels : COM-CA09, IT-CA05–06, OVR-CA09–10 ; distinguer non associé, fichier absent, aperçu indisponible et repli ; conserver référence historique ; aucune modification binaire.
QA10 accueil : OVR-CA02–06/13–18 ; service indisponible, données partielles/anciennes, zéro attesté, liens filtrés, reprise locale, aucun score artificiel ni mutation.
## Mutualisation et limites
Les recouvrements entre critères transversaux et spécifiques sont attendus : mutualiser le protocole mais conserver chaque identifiant et preuve d'application par référentiel. Ne pas supprimer de critères. Critères composites (CSV/duplication/suppression, thèmes/clavier/dimensions, moteur/données) à décomposer en assertions lors de la préparation des tests, sans renumérotation historique. Les formulations qualitatives (lisible, fidèle, compact, sûr) requièrent exemples, oracle et seuils attestés ; aucun seuil de performance inventé. Options conditionnelles à traiter en DS-UX06.4. Les orientations génériques du registre ne constituent pas une qualification individuelle complète. Réserves COH16 maintenues.
## Verdict
GO documentaire conditionnel proposé pour DS-UX06.4 après validation utilisateur ; 242 identifiants indexés, 196 libellés/résumés disponibles, 46 à retrouver, 0 tests exécutés. Aucun résultat PASS/FAIL applicatif. DS-UX06.4–06.5 et DS-UX07 non engagés. Aucun développement, modification main/Jira ou fusion.
