# Roughby — Architecture des événements immersifs V1

Statut : neuf décisions validées par le porteur du projet, 21 décembre 2026.
Responsable : Winston, architecte BMAD v6.12.4.
Périmètre : voyages V1, architecture réutilisable pour entraînements, tavernes et club.

## Références et limites

- [Contrat fonctionnel John](int-wm01-wm02-integration-contract.md) : EVT-F01 à F15, CA-01 à CA-18 et exigences VOY maintenues.
- [Livrable UX Sally](../../ux/world/event-modal-v1-ux.md).
Ces documents restent normatifs pour leurs domaines. Les décisions ci-dessous sont validées au niveau logique ; les structures physiques, API, transactions, droits de publication et raccordements doivent être confirmés par lecture ciblée du code au lot 01. Aucun code ni test n'a été exécuté dans cette phase. Ne pas introduire de moteur parallèle ni de refonte opportuniste.

## D01 — Architecture générique

EventModal est un composant de présentation unique, sans logique métier ni accès direct à la persistance. Un contrôleur orchestre les étapes, commandes et projections du moteur existant ; le serveur est autoritaire sur décisions, tirages, conditions, effets et transactions. Le Data Studio configure les événements. Une seule instance graphique évolue pendant tout le parcours, cascades comprises. Le contexte métier distingue les activités ; aucune règle de voyage ni contenu spécifique ne doit être codé dans la modale. Le panneau Worldmap conserve consultation et confirmation du départ.

## D02 — États narratifs

États logiques : OPENING, RESOLVING, NARRATIVE, CHOICE, FINALIZING, COMPLETED.
Après engagement, OPENING présente la préparation ; Prendre la route avance sans nouvel engagement. RESOLVING traite les résolutions fixed, dice, weighted et choice ; les résultats silencieux enchaînent automatiquement, les narratifs attendent Continuer, les choix attendent une décision valide. Les cascades restent dans la même modale. FINALIZING applique les effets différés et l'arrivée ; COMPLETED présente conclusion et bilan. Ouverture et conclusion obligatoires pour les voyages, facultatives ailleurs. Les commandes en cours désactivent les actions ; aucune fermeture volontaire avant achèvement, aucun délai narratif artificiel. Les choix affichent coûts et bénéfices certains dérivés des effets, risques sans révéler le tirage, motifs de refus et distinction entre valeurs théoriques et réelles. Toute résolution interactive immersive possède exactement un choix automatique gratuit et inconditionnel ; rejeter cycles et chemins automatiques bloquants.

UX : modale centrée 90 % de l'espace disponible, largeur maximale 1440 px, hauteur 90 %, zones 33/27/40 %, sans scroll normal à partir de 1366×768 ; compact avec illustration 20 % et scroll interne si nécessaire. Focus piégé, clavier accessible, pas de fermeture Escape ou clic extérieur, transitions 200–300 ms non bloquantes et respect du mouvement réduit. Respecter les dispositions et recommandations de Sally, sans troncature permanente ni limite arbitraire de quatre choix.

## D03 — Résolution automatique

Serveur propriétaire du voyage accepté. Signal de présence toutes les 10 s pendant l'événement interactif, absence 30 s, balayage serveur partagé toutes les 5 s ; fermeture explicite déclenche l'automatisme si notification reçue. Pas de durée maximale tant que présence valide, ni durée de voyage ajoutée. Rechargement rapide reprend si l'automatisme n'a pas commencé ; basculement automatique irréversible une fois acquis. Reconnexion pendant automatisme attend le résultat ; après achèvement restitue le bilan non consulté. Préserver décisions, tirages et effets acquis, ignorer attentes narratives, choisir les défauts restants, terminer avec le même moteur. Reprendre les instances persistées au redémarrage. Délai nominal 30–35 s en cas de perte brutale, non garanti pendant panne serveur ; reprise dès disponibilité. Réutiliser infrastructure existante, pas de bus ou service distribué imposé.

## D04 — Persistance et transactions

Modèle logique d'instance : instanceId, teamId, eventId, configurationSnapshot, status, executionMode, currentStep, version, decisions, rolls, effects (appliqués/différés), context (départ/destination pour voyage), lastSeenAt, summary, acknowledgedAt. Ce n'est pas une prescription de table physique. Figer la configuration métier à l'engagement (coûts, probabilités, effets, défauts, cascades) ; les références graphiques restent remplaçables globalement.

Trois frontières atomiques courtes :
1. Engagement : contrôler autorisation, adjacency/direction, ressources et absence d'activité incompatible ; débiter une seule fois et créer l'instance ensemble.
2. Étapes : vérifier version, conditions et ressources ; enregistrer décisions, tirages, effets immédiats et progression ensemble ; conserver les effets différés.
3. Finalisation : appliquer effets différés, fatigue et récupération dans l'ordre métier, changer la position, persister le bilan et COMPLETED ensemble.

Clé d'idempotence stable par commande, contrôle de version et verrou transactionnel ou mise à jour atomique conditionnelle. Les répétitions ne redébitent ni ne retirent ; restituer l'état acquis. Arbitrer atomiquement choix manuel et automatique, onglets concurrents, finalisation et autres mutations. Aucune transaction ouverte pendant attente utilisateur. Bloquer les mutations incompatibles de l'équipe pendant le voyage, consultations permises ; lever le blocage à la finalisation. Position conservée au départ jusqu'à arrivée. Pas de nouveau voyage avant restitution du bilan non consulté. Explorer la localité accuse consultation sans déplacement ni effet métier ; accusé idempotent. Bilan persistant si fermeture avant accusé, mention des décisions automatiques.

Fatigue : appliquer la fatigue systématique à chaque joueur avec plafond 100, puis récupérations facultatives, bornes 0–100. Les variations collectives positives/négatives et effets multiples sont supportés. Ne pas modifier les règles d'entraînement (refus si dépassement 100, égalité autorisée). Exemple configurable : départ 1000 PO, fatigue +10, provisions 300 PO et récupération 5 ; avec provisions, fatigues initiales 0/50/95/100 deviennent 5/55/95/95 ; sans achat 10/60/100/100. Après débit initial, 299 PO interdit l'achat, 300 l'autorise. Aucun de ces chiffres n'est codé en dur. Bilan synthétique : dépenses/gains, trésorerie restante, fatigue et variation moyenne réelle, autres effets, aucune ventilation individuelle.

## D05 — Bibliothèque d'illustrations

Référentiel unique Illustration : id stable, code unique, name, category, assetPath relatif, width, height, status (brouillon/active/archivée), protected, assetVersion, updatedAt. Usages calculés depuis références. Fichiers dans GitHub, pas de binaires en base. Références openingIllustrationId et closingIllustrationId au niveau événement, illustrationId au niveau résultat.

Répertoire assets/ui/illustrations/ ; codes John et noms Sally :
| Code | Fichier |
|---|---|
| travel_preparation | travel-preparation.webp |
| travel_normal | travel-peaceful.webp |
| travel_incident | travel-incident.webp |
| travel_merchant | travel-merchant.webp |
| travel_surprise | travel-good-surprise.webp |
| travel_arrival | travel-arrival.webp |
| event_default | event-fallback.webp |

WebP opaque 1536×512, ratio 3:1, cible 250–400 Ko, comics fantasy générique sans texte ni identité raciale/club imposée. Référencer fichiers existants ou importer via Data Studio : aperçu, validation serveur format/dimensions/poids/nom, publication GitHub par service serveur autorisé, vérification de disponibilité dans le jeu, activation. Aucun secret GitHub côté navigateur. Échec : brouillon, ancienne version conservée lors d'un remplacement jusqu'à disponibilité effective. Pas de stockage externe imposé. Vérifier faisabilité selon déploiement et droits ; signaler blocage avant alternative.

Ajouter, modifier métadonnées, remplacer globalement, dupliquer référence sans copie inutile, consulter usages, archiver/restaurer sans casser références, supprimer seulement si inutilisée et non protégée (inclure instances engagées ; ne pas supprimer fichier partagé). Fallback protégé event_default puis fond neutre si indisponible. Absence des sept fichiers non bloquante.

## D06 — Data Studio

Étendre éditeurs existants : section repliable Présentation immersive avec titre/description traduits et illustration pour ouverture/conclusion ; résultat avec titre/description traduits, illustration et mode narratif/silencieux (masquer sans effacer les champs, jamais masquer un choix interactif). Sélecteur unique du choix automatique au niveau résolution. Coûts et bénéfices calculés depuis effets, pas de duplication textuelle. Galerie compacte avec recherche, catégorie, aperçu, usages et opérations D05.

Validation immédiate UI puis autoritaire serveur avant activation : bloquer défaut absent/multiple/conditionnel/payant, cascade cyclique ou sans issue garantie, ouverture/conclusion voyage manquante, référence d'illustration inexistante. Avertir fichier temporairement absent, traduction manquante, plus de quatre choix, longueur UX excessive. Valider tout le graphe. Exigences immersives non rétroactives sur événements historiques. Pas de nouvel éditeur complet ni graphe visuel imposé.

## D07 — Simulateur

Conserver simulation technique et tableau avant/après ; ajouter mode immersif avec véritable EventModal et moteur commun. Contexte fictif : trésorerie, effectif, fatigue, position, historique et bilan isolés ; état conservé entre tentatives jusqu'à réinitialisation explicite. Configurations valides publiées ou de travail et illustrations partagées. Tirages naturels ou forcés (résultats/cascades issus de configuration), interruption et reconnexion simulées ; forçage limité à sélection du résultat, mêmes conditions et effets. Appeler même basculement automatique sans attendre 30 s en simulation ; ne remplace pas tests réels réseau/redémarrage. Isolation serveur : aucun accès en écriture aux équipes réelles, instances exclues du balayage réel ; simple booléen client insuffisant.

## D08 — Non-régression

Mode historique par défaut pour données existantes ; voyages V1 immersifs, autres activités historiques jusqu'à raccordement explicite. Moteur commun, évolutions additives, champs facultatifs historiques. Préserver entraînements, générateur joueurs, clubs, simulateur historique et règles Worldmap (position réelle, liens directs, refus sans mutation, arrivée et voisins, autorisation, transactions, Lab et rafraîchissement ressources). Aucun changement hors périmètre.

Tests ciblés à chaque lot, non-régression métier après changement partagé, qualification complète avant recette finale. Couvrir entraînements (trésorerie, fatigue, refus), quatre types de résolution et cascades, concurrence et répétitions, interruption et redémarrage, bibliothèque, isolation simulateur, ergonomie/accessibilité. Ne pas relancer toute la suite pour chaque changement purement graphique. Ne pas activer un parcours incomplet.

## D09 — Plan d'implémentation progressif Amelia

| Lot | Travaux | Porte de validation | CA principaux |
|---|---|---|---|
| 01 Fondations | Lecture ciblée du code, modèle narratif, persistance, modes | Historique et entraînements compatibles | 15,17 |
| 02 Résolution | États, cascades, choix, fatigue, transactions et idempotence | Moteur voyage opérationnel sans UI | 02–08,16 |
| 03 Automatisme | Présence, reprise, défauts, bilan | Interruption terminée sans doublon | 09,10,16 |
| 04 Illustrations | Référentiel, sept références, import, cycle de vie, fallback | Fonctionne sans fichiers Sally | 11–14 |
| 05 Modale | Composant commun, scènes, choix, bilan, UX | Modale opérationnelle en contexte isolé | 01,03–05,18 |
| 06 Data Studio | Éditeurs, validation, simulateur immersif | Configuration et recette sans mutation réelle | 03,08,12–14,17 |
| 07 Worldmap | Départ, modale, arrivée, ressources, reconnexion, Explorer | Parcours complet opérationnel | 01,09,10,16,18 |
| 08 Qualification | CA-01 à CA-18, VOY maintenus, non-régression, corrections | Aucune anomalie bloquante connue avant recette manuelle | Tous |

Un lot à la fois, publication GitHub progressive après validation technique, commits cohérents, documentation synthétique. Vérifier les points physiques au lot 01 ; ne pas inventer chemins ni dépendances. Les anciens critères techniques T01–T06 doivent être réconciliés avec EVT avant qualification. Demander arbitrage avant écart fonctionnel/UX ou changement architectural significatif. Les illustrations manquantes ne bloquent pas. GitHub source de vérité code et documents ; Jira source de vérité backlog. Ce document ne crée ni ne modifie de ticket.

## Points de vigilance à confirmer au lot 01

Persistance et atomicité disponibles, mécanisme de balayage/reprise serveur, contrôle de concurrence inter-commandes, adaptation du moteur partagé et du simulateur, droits de publication et disponibilité des assets après déploiement. Confirmer l'ordre des autres effets facultatifs si ambigu dans le contrat, sans modifier l'ordre fatigue systématique puis récupération. Vérifier les commandes de tests existantes. Aucun résultat de test ni faisabilité physique n'est revendiqué à ce stade.
