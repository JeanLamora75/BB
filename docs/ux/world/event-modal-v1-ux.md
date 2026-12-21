# Roughby — Modale immersive générique des événements V1

Statut : conception UX validée par le porteur du projet ; intégration et recette à venir.
Auteur : Sally (BMAD UX Designer).
Référence normative : [contrat WM01/WM02](../../architecture/world/int-wm01-wm02-integration-contract.md), complément EVT-F01 à EVT-F15 et CA-01 à CA-18. Version étudiée : 7ebe7c137dce9ec780f1a49c31914688535059e1. Le contrat prévaut sur les exemples de ce document.

## 1. Structure

Une seule modale générique, centrée sur la Worldmap assombrie, dès acceptation du voyage. Réutilisable pour entraînements, tavernes, club. Panneau latéral réservé à la consultation et confirmation du départ. Style bois, parchemin, laiton, ornements existants. Pas de fermeture volontaire avant bilan (ni Échap ni clic extérieur). Focus clavier maintenu, libellés accessibles.

Cibles desktop : largeur 90 % de l'espace disponible, maximum 1440 px, hauteur 90 %. Illustration 33 %, récit 27 %, décisions 40 % (proportions indicatives, bandeau ressources inclus dans la zone inférieure). Titre, récit, effets, actions et trésorerie disponible clairement distincts. Pas de défilement en situation standard à 1366×768 et au-delà ; tester aussi 1600×900 et 1920×1080. En mode compact, illustration jusqu'à 20 %, priorité aux textes et actions ; défilement interne de secours sans masquer définitivement les choix. Aucun texte tronqué définitivement.

## 2. États et progression

| État | Contenu | Action |
|---|---|---|
| Préparation | Illustration, récit, coût fixe et fatigue systématique | Prendre la route (pas de seconde transaction) |
| Voyage paisible | Récit, absence d'effet supplémentaire | Continuer |
| Incident automatique | Récit, effets résolus | Continuer |
| Rencontre interactive | Récit, cartes de décision, trésorerie | Choisir |
| Bonne surprise | Récit, bénéfices résolus | Continuer |
| Conséquence narrative | Récit et effets du choix | Continuer |
| Arrivée | Illustration, bilan collectif réel | Explorer la localité |
| Arrivée pendant absence | Même bilan, mention de résolution automatique et choix automatiques | Explorer la localité |

Les scènes sont pilotées par la configuration, pas par des types de voyage codés en dur. Étapes silencieuses automatiquement traversées ; choix interactifs toujours visibles. Cascades dans la même fenêtre. Fondu de 200–300 ms, non bloquant, supprimé en préférence de mouvement réduit. Aucun délai métier ni barre de pourcentage fictive. Actions neutralisées pendant résolution pour éviter doubles clics. En cas de perte réseau, message d'état ; reprise de l'état réel ou bilan persistant, sans rejouer les transactions. Le voyage engagé doit arriver à son terme ; modalités techniques à définir par Winston.

## 3. Décisions et bilan

Cartes de taille comparable, 1 choix pleine largeur, 2 ou 3 côte à côte si place, 4 en grille 2×2, davantage par extension verticale ; empilement en largeur réduite. Quatre maximum conseillé, sans restriction métier. Boutons explicites. Effets certains issus de la configuration, signes et unités, vert bénéfique/rouge défavorable sans dépendance exclusive à la couleur. Risque éventuel signalé sans révéler le tirage. Choix indisponibles visibles avec motif ; au moins une issue inconditionnelle. Exactement un choix automatique par défaut par résolution interactive, inconditionnel et sans dépense supplémentaire.

Exemple contractuel : voyage 1000 PO et +10 fatigue/joueur ; provisions 300 PO et récupération 5/joueur. Trésorerie disponible après débit initial : 299 PO interdit l'achat, 300 PO l'autorise. Fatigue fixe appliquée à la finalisation, plafonnée à 100, puis récupération bornée à 0–100. Ne pas bloquer le voyage pour fatigue. Distinguer effets théoriques et variation réelle. Bilan : dépenses/gains, total, trésorerie restante, effets fatigue et variation moyenne réelle, autres effets éventuels ; aucun détail par joueur. Explorer la localité ne déclenche aucune transaction. En absence, conserver les décisions/tirages déjà effectués, appliquer les choix automatiques restants, présenter le bilan non consulté à la reconnexion.

Conseils éditoriaux non bloquants : titre 60 caractères, récit 350, intitulé choix 40, description choix 120, motif 100. Tester dépassements et traductions.

## 4. Ressources graphiques

Standard : WebP opaque, 1536×512, ratio 3:1, cible 250–400 Ko, comics fantasy encrés, sans texte ni cadre intégré, sujets essentiels centrés pour recadrage. Éviter race, blason et couleurs de club identifiables ; privilégier matériel, silhouettes et décors. Les visuels livrés restent à valider en situation ; six sont issus d'une planche recadrée et agrandie. Dépôt des assets par le porteur du projet encore attendu.

Répertoire existant : `assets/ui/illustrations/`.

| Code proposé | Fichier | Sujet |
|---|---|---|
| TRV01 | travel-preparation.webp | Bagages, matériel, chariot |
| TRV02 | travel-peaceful.webp | Route paisible |
| TRV03 | travel-incident.webp | Intempéries, route difficile |
| TRV04 | travel-merchant.webp | Marchand et provisions |
| TRV05 | travel-good-surprise.webp | Accueil chaleureux |
| TRV06 | travel-arrival.webp | Entrée de localité |
| EVT01 | event-fallback.webp | Livre, dés, équipement |

Codes indicatifs à raccorder au référentiel réel. Illustration générique protégée si ressource absente. Réutilisation des visuels sans duplication ; pas de chemin d'image métier codé en dur.

## 5. Data Studio

Conserver l'éditeur et le simulateur existants. Bibliothèque commune : galerie compacte avec miniatures, recherche, filtre catégorie, import ; fiche avec aperçu, code, nom, catégorie, référence ressource, usages et enregistrement. Menu secondaire : remplacer globalement, dupliquer, archiver/restaurer, supprimer uniquement si inutilisée. Archivage sans casser les références ; protéger le fallback. Import et sélection de ressources existantes ; stockage des assets selon conventions GitHub.

Dans l'éditeur : sélection des illustrations d'ouverture/conclusion au niveau événement (obligatoires voyage, facultatives autres), titre et description traduits et illustration au niveau résultat, mode narratif/silencieux, choix automatique par défaut. Masquer les champs narratifs inutiles en mode silencieux sans masquer une résolution interactive. Prévisualiser via la véritable modale dans le simulateur, sur état fictif isolé ; aucune modification d'équipe réelle. Faisabilité et raccordement exact à confirmer par lecture ciblée de l'implémentation.

## 6. Recette et transmission

Vérifier les huit états, 1 à 4 choix et davantage, textes longs/traductions, choix désactivé avec motif, risque sans révélation, cascades silencieuses, absence de scroll standard, clavier, mouvement réduit, fallback, reconnexion et bilan automatique, absence de double transaction, seuils et bornes du contrat (CA-01 à CA-18), bibliothèque et simulation isolée, non-régression entraînement. Tester la cohérence des illustrations avec différentes races et couleurs d'équipe.

Winston : définir architecture générique, intégration et persistance, résolution automatique/idempotence, snapshot de configuration, bibliothèque et simulateur ; signaler les écarts avant implémentation. Amelia : implémentation progressive après validation architecturale. Aucun code ni backlog modifié par ce livrable.
