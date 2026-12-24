# BB — Architecture du cycle de vie des joueurs v1

Statut : décisions ARCH-JOU-01 à ARCH-JOU-10 validées par le responsable produit le 24 décembre 2026.
Architecte : Winston — BMAD 6.12.4.
Référence fonctionnelle : [JOU-01 à JOU-10](jou-functional-player-lifecycle-v1.md).
Périmètre : génération, progression LRB6, valeur, salaire, moral, réputation, retraite et décès. Priorité à la simplicité, à la réutilisation et aux tests locaux.

## ARCH-JOU-01 — Modèle de données
Réutiliser public.players : xp = SPP cumulés ; ma/st/ag/av, skills, profile_id, position_id, value, salary, morale, reputation, age, status, team_id, club_id, is_captain et compteurs existants. Statuts active, retired, dead déjà autorisés. Joueurs libres : actifs sans équipe, sous réserve de cohérence avec les règles existantes de club et de recrutement. Niveau, nombre d'améliorations débloquées, salaire attendu et libellé de réputation calculés à la demande. Aucune nouvelle table. Seule nouvelle colonne autorisée : progression (ARCH-JOU-03). Préserver les données existantes.

## ARCH-JOU-02 — Statistiques et moteur
Réutiliser src/stats/individual.ts, src/stats/team.ts et src/export/match.ts. Le calcul eventStarPlayerPoints existe : 3*touchdowns + completedPasses + 2*interceptions + 2*casualtiesCredited, nullable selon couverture causale. Ne pas convertir une donnée inconnue en zéro. Ajouter 5 SPP par MVP éligible lors du futur raccordement officiel ; respecter les critères LRB6 des passes, interceptions, sorties et MVP. Les simulations expérimentales ne modifient jamais les carrières. Préparer une interface métier recevant les statistiques individuelles certifiées ; différer la persistance officielle et son idempotence jusqu'à l'intégration du moteur. À terme clôture atomique, identité unique du match, crédit unique des compteurs, SPP et réputation. Aucun stockage de match inventé maintenant. Les KO, kills, catches et ejections ne donnent pas de SPP supplémentaires. Un décès pendant un match n'annule pas les gains éligibles.

## ARCH-JOU-03 — Progression
Seuils fixes LRB6 : 0–5 débutant (0 amélioration), 6–15 expérimenté (1), 16–30 vétéran (2), 31–50 étoile montante (3), 51–75 star (4), 76–175 superstar (5), 176+ légende (6). SPP continuent à s'accumuler après le sixième seuil. Module métier commun sans SQL direct, indépendant du Data Studio et du moteur, RNG injectable pour tests. Jet 2D6 : 2–9 compétence, 10 MA/AV ou compétence, 11 AG ou compétence, 12 ST ou compétence ; doubles ouvrent les catégories autorisées supplémentaires. Respecter catégories par poste, maximum +2 par caractéristique initiale et maximum 10, ainsi que restrictions LRB6 applicables. Manager choisit pour club humain ; BOT et carrières synthétiques choix automatique adapté au poste. Traiter les seuils dans l'ordre. Pas de potentiel caché, rareté ni multiplicateur XP.
Migration : public.players.progression JSONB NOT NULL DEFAULT '{"applied":[],"pending":[]}'::jsonb. applied contient niveau, jet et choix (skill ou stat) ; pending contient niveau et jet. Conserver les jets, interdire les relances et doubles applications ; valider choix et niveau côté serveur, appliquer atomiquement caractéristiques/skills/value/progression. Conserver les améliorations malgré les blessures. Vérifier les catégories et codes exacts dans les références existantes. Les 28 joueurs observés avaient xp=0 ; revérifier avant migration, ne pas inventer d'historique pour d'éventuels joueurs expérimentés. Aucun changement de portrait ou régénération.

## ARCH-JOU-04 — Carrières synthétiques
Étendre src/data-studio/services/player-generation.mjs et generatePlayerBatch, loadGenerationSnapshot/loadSharedReferences (races, player_profiles, positions, skills, noms JSON). Conserver génération par lots, validation, sessions, portraits et ordre de présentation. Ajouter carrière avant portrait : profil initial, niveau fixe ou aléatoire, nombre de matchs et statistiques cohérentes avec poste, SPP calculés depuis compteurs, améliorations légales via module commun, âge, valeur, réputation et séquelles éventuelles. Pas de simulation des anciens matchs ni IA externe. Distribution initiale ajustable : 35/30/18/10/5/1,8/0,2 % dans l'ordre des sept niveaux. Aucun plafond de population. Paramétrer fréquences par profil, nombre de matchs par niveau, pondération compétences, probabilité de séquelles ; valeurs d'équilibrage non définies à valider. Favoriser passes pour lanceurs, réceptions/TD pour receveurs, TD/sorties pour blitzers, sorties pour big guys, polyvalence pour trois-quarts. Statistiques et SPP cohérents, génération bornée sans boucle illimitée, maximum six améliorations. Réutiliser pour population du monde et joueurs libres. Adapter contrats de session, validation et insertion à progression sans dupliquer les générateurs. Préserver les joueurs existants.

## ARCH-JOU-05 — Valeur
value = profile.cost + somme des améliorations appliquées : compétence normale 20 000 PO (même sur double), compétence uniquement accessible sur double 30 000, MA/AV 30 000, AG 40 000, ST 50 000. Recalcul déterministe depuis profil et progression lors de génération/amélioration. Aucun effet de l'âge, blessure, moral, fatigue, réputation, salaire ou SPP sans amélioration. Barème fixe LRB6. Prix de recrutement distinct, calcul à la demande, peut dépendre de réputation, âge, blessure et facteurs économiques ; ne pas inventer de formule non validée.

## ARCH-JOU-06 — Salaires
Salaire attendu = value * taux * (1 + reputation/200), défaut taux 2 %, coefficient réputation ajustable (majoration max 50 % par défaut), période 168 heures réelles ajustable. Arrondi monétaire entier. salary = salaire réel choisi, pas de révision automatique. À chaque échéance, variation morale = arrondi au point le plus proche de 100*(salary/salaire attendu - 1), résultat borné 0–100. Si attendu nul, pas de variation ; traiter explicitement les valeurs nulles existantes sans inventer de contrat. Joueurs actifs sous contrat, blessés/suspendus/remplaçants inclus ; libres, retraités, décédés exclus. BOT/humains mêmes règles. Pas d'historique salarial détaillé.
Réutiliser bb_game.clubs.treasury, initialized_at, command_receipts JSONB. Cycle initial depuis initialized_at ; prochaine échéance persistée ; changement de période prospectif. Entrée payroll avec last_paid_at, next_due_at, last_amount ; préserver les autres clés. Verrouiller le club, vérifier échéance, débiter trésorerie, ajuster moral et enregistrer preuve dans une transaction unique ; pas de double paiement après concurrence/redémarrage. Trésorerie négative autorisée pour salaires, sans intérêts, faillite, dette individuelle ou pénalité supplémentaire. Vérifier contraintes SQL, droits, cohérence des contrats et politique des échéances manquées avant mise en production ; ne pas inventer de rattrapage rétroactif. Si contraintes incompatibles, signaler et faire valider correction ciblée. Pas de nouvelle colonne/table.

## ARCH-JOU-07 — Âge
Débutants générés 20–25 ans, expérimentés âge cohérent avec carrière, actifs jusqu'à 34 ans, retraite à 35 ans toutes races. Aucun effet sur performances, compétences, valeur, réputation ou salaire. Pas d'anniversaire individuel ni horloge provisoire. Vieillissement automatique reporté aux saisons après migration du moteur et création des championnats/coupes : un an par saison sportive, tous actifs y compris libres, clôture unique, retraite automatique à 35 ans. Retraités/décédés ne vieillissent plus. Cycles économiques en heures réelles indépendants.

## ARCH-JOU-08 — Réputation
Réutiliser reputation, bornée 0–100. Gains TD +2, interception +2, sortie éligible +1, MVP +3, passe/participation 0 ; coefficients ajustables Data Studio, non rétroactifs. Initialiser depuis carrière synthétique, incrémenter à clôture officielle future. Aucun traitement périodique ni baisse automatique. Libellés 0–19 inconnu, 20–39 connu localement, 40–59 reconnu, 60–79 célèbre, 80–100 icône. Descriptifs, pas rareté. Effet sur salaire attendu et prix de recrutement uniquement à ce stade ; sponsors, affluence, produits dérivés ultérieurs. Aucun effet sportif, conservation après fin de carrière.

## ARCH-JOU-09 — Fin de carrière
Tous retraités et décédés conservés définitivement, y compris débutants. Transaction : status retired/dead, team_id et club_id NULL, is_captain false, updated_at ; retirer références de lineup et effectifs actifs. Préserver identité, portrait, âge, caractéristiques, skills, progression, SPP, compteurs, réputation, valeur, dernier salaire, blessures. Exclure des matchs, marché, salaires et vieillissement. Hall of Fame = lecture de public.players avec deux catégories retired/dead ; pas de table d'archives. Filtres proposés race, poste, expérience, réputation, nom ; UX détaillée à valider avec Sally. Historique des affiliations reporté : la dissociation perd le lien direct au dernier club, ne pas inventer un historique. Aucun joueur supprimé.

## ARCH-JOU-10 — Lots et recette
1. Socle : migration progression, module LRB6, valeur.
2. Génération synthétique : étendre générateur et sessions, statistiques, âge, réputation.
3. Data Studio : réutiliser mécanisme de paramètres, distributions et coefficients.
4. Salaires/moral : échéances, trésorerie, preuve transactionnelle.
5. Intégration jeu : affichage expérience, SPP, améliorations, réputation, salaire ; respecter UX existante.
6. Fin de carrière et Hall of Fame : statuts, nettoyage effectifs, consultation.
7. Recette globale et non-régression.

Validation utilisateur entre lots. Tests exclusivement sur PC, privilégier bb_test ; aucune CI volontaire. Migration non destructive et reproductible, vérifier permissions bb_app et contrats de lecture/écriture. Tests : sept niveaux et limites, doubles et choix légaux, six améliorations, jets persistants et idempotence, valeur exacte, cohérence SPP/statistiques, profils, portraits, préservation données ; salaire attendu, moral borné, paiement unique concurrent/redémarrage, trésorerie négative, réputation bornée ; retrait effectifs/lineup, exclusion marché/salaire, conservation fiches, deux catégories, aucune suppression. Tester également migration répétée, sessions de génération et non-régression recrutement/population. Aucun test déclaré exécuté dans ce livrable.

## Éléments observés et vérifications restantes
Audit local : public.players possède déjà les compteurs et statuts ; bb_game.clubs possède treasury, initialized_at, lineup et command_receipts. Aucune table de match identifiée par la recherche ciblée des noms dans public/bb_game ; aucune horloge/saison identifiée par recherche ciblée de fichiers. Ces recherches ne constituent pas un inventaire exhaustif. Générateur charge les références partagées et initialise actuellement xp et compteurs à zéro. Vérifier contenu des catégories de compétences, restrictions LRB6, stockage des paramètres, contrats de session et écritures SQL, contraintes de trésorerie, échéances manquées, nullabilité des salaires/moral, nettoyage lineup. Les paramètres d'équilibrage non fixés et comportements économiques non arbitrés doivent être soumis à validation. Ne pas anticiper moteur officiel, saisons, historique des affiliations ou nouvelles fonctionnalités.
Bilan : zéro nouvelle table, une colonne progression, sept lots. Aucun code ni base modifié par ce document.

## ARCH-JOU-11 — Traitement des jets sans choix légal
Complément validé à ARCH-JOU-03 et ARCH-JOU-05. Conserver le jet courant s'il offre un choix légal. Sinon énumérer les 36 couples ordonnés de dés et tirer uniformément parmi les couples légaux (équivalent conditionnel aux relances 2D6, sans boucle non bornée). Réévaluer après chaque amélioration, dans l'ordre des paliers. Si aucun couple légal, déplacer le palier dans applied avec roll:null et choice:{type:'none'}, sans modification des caractéristiques, compétences ou valeur. Ce palier est consommé. Persister sous verrou du joueur ; aucun nouveau stockage. Tester conservation, remplacement légal, épuisement total, valeur inchangée et absence de réouverture. Tests locaux sur bb uniquement, conformément à la décision ultérieure du responsable produit.


## DEC-02.1 — Plages de matchs synthétiques (validée)
Référentiel `data/references/player_career.json`. Dans l'ordre des sept niveaux LRB6 : 0–5, 3–15, 8–30, 15–50, 25–75, 40–120, 70–200 matchs. Pondérations sur 1000 : 350, 300, 180, 100, 50, 18, 2. Paramètres ajustables dans le Data Studio lors de son intégration. Les statistiques déterminent les SPP ; aucune simulation historique ni dépendance au calendrier.

## DEC-02.2 — Pondérations sportives synthétiques
Référentiel player_career.json, ordre passes réussies, interceptions, sorties, touchdowns, MVP. Pondérations initiales : lineman 20/5/25/30/20 ; thrower 60/5/5/10/20 ; catcher 5/10/5/60/20 ; runner 15/5/10/50/20 ; blitzer 5/5/35/35/20 ; blocker et black-orc 5/0/70/5/20 ; big-guy 0/0/80/0/20 ; wardancer 5/10/25/40/20 ; troll-slayer 0/0/75/5/20. Les zéros excluent actuellement certains événements synthétiques ; leur compatibilité avec les performances atypiques reste à arbitrer. Ajustables via Data Studio.

## DEC-02.3 — Cohérence des statistiques et de la progression
SPP calculés exclusivement depuis les cinq événements éligibles ; MVP au plus égal aux matchs ; zéro match implique zéro compteur. Tirage parmi les totaux atteignables du niveau demandé, sans boucle de rejet. Pour les légendes, borne synthétique initiale 176 + nombre de matchs, sans plafond de carrière réelle. Réutilisation des améliorations automatiques et de la valeur du lot 01. Compteurs secondaires : réception par match min(90,10+pondération TD) %, KO min(80,5+pondération sorties) %, expulsion 3 % par match, mort infligée 2 % par sortie. Ces coefficients et la borne synthétique sont des choix d'implémentation à confirmer en recette, pas des règles de match officiel.

## DEC-02.4 — Âge synthétique
Plages par niveau : 20–25, 20–27, 21–29, 22–30, 23–32, 25–34, 27–34 ans. Tirage uniforme dans la plage, sans calendrier. Réputation calculée selon ARCH-JOU-08, plafonnée à 100.

## DEC-02.5 — Séquelles synthétiques
Probabilités par niveau : 0, 2, 5, 10, 15, 20, 30 %. Réutiliser niggling_injuries ; aucun match implique aucune séquelle. Implémentation initiale limitée à une séquelle synthétique, sans blessure temporaire ni modification de valeur. Cette limite reste à confirmer en recette.

## DEC-02.6 — Réutilisation des générateurs (validée)
Paramètre facultatif careerRank : absent = génération historique à zéro SPP ; random = distribution ; identifiant LRB6 = niveau fixé. Data Studio : sélection et aperçu, configuration JSON avec contrôle de révision et verrou existant. Équipes initiales managers inchangées. BOT : niveau configurable par profil de puissance, y compris renouvellement et changement de race ; profil Standard historique sans expérience par défaut. Remplacement automatique des joueurs recrutés : distribution aléatoire. Vérifier les autres chemins de création de joueurs libres, les écritures SQL des BOT et les brouillons antérieurs avant clôture. Aucune nouvelle table. Tests sur bb local uniquement, aucun résultat de recette du lot 02 encore acquis.

## Lot 03 — Administration du cycle de vie
Le registre affiche niveau, SPP, réputation, matchs et valeur dans la fiche existante ; six paliers, jets et choix enregistrés en lecture seule, y compris les paliers consommés sans amélioration. Les seuils et identifiants de rang sont fournis par le catalogue depuis le module de progression. Les libellés restent propres à l'interface. Les coefficients secondaires sont désormais configurables dans player_career.json (base/plafond réceptions 10/90, KO 5/80, expulsions 3 %, morts par sortie 2 %), bornés de 0 à 100 et non rétroactifs. Compatibilité des anciens référentiels par défauts. Aucune nouvelle table ni route dédiée aux paliers. Recette globale reportée sur décision du responsable produit : 16 tests locaux réussis avant le lot 03 ; nouveau test secondaire et rendu, persistance BOT, sessions et intégration à vérifier. Les modifications manuelles des champs sportifs existants nécessitent une vérification de cohérence avec la progression avant clôture globale.

## Lot 04 — Décisions complémentaires validées
- DEC-04.1 : une seule échéance après interruption prolongée, sans rattrapage ; prochaine échéance depuis le paiement effectif.
- DEC-04.2 : supprimer la contrainte clubs_treasury_check pour autoriser la trésorerie négative conformément à ARCH-JOU-06.
- DEC-04.3 : privilégier une fonction SQL transactionnelle sécurisée, sans droits directs supplémentaires sur treasury et command_receipts pour bb_app.
- DEC-04.4 : initialiser salary au salaire attendu à l'intégration dans un club ; régularisation unique des contrats existants sans salaire, sans paiement rétroactif. Préserver les salaires renseignés.
Audit local : 28 actifs, 16 rattachés à un club, aucun salaire renseigné ; treasury >= 0 imposé ; bb_app ne dispose pas des droits UPDATE treasury et command_receipts, mais dispose du droit UPDATE morale. Corrections et recette globale encore à réaliser.

## Lot 04 — Implémentation et recette différée
Migrations 026 à 029 : trésorerie négative, règlement atomique, initialisation des contrats et sélection des échéances. Le moniteur de recrutement exécute la surveillance salariale après son cycle de 60 secondes ; cadence indicative. Le lanceur régularise les contrats actifs sans salaire et avec réputation connue, sans débit ni modification du moral. Aucun nouveau stockage.
Tests unitaires : tests/player-lifecycle/payroll.test.mjs. Exécution locale différée.
Recette SQL obligatoire sur bb : vérifier ordre des migrations et droits, création humaine et BOT avec progression, recrutement avec salaire, régularisation idempotente, paiement à échéance et non avant, concurrence et redémarrage sans double débit, trésorerie négative, maintien des contrôles de solvabilité hors salaire, moral borné, préservation des autres reçus, exclusion des libres/retraités/décédés, absence de rattrapage et changement prospectif de période. Vérifier également cohérence des statuts sous contrat, comportement des réputations inconnues, sécurité des fonctions exécutables par le rôle serveur et compatibilité des anciennes signatures. Aucune recette SQL effectuée à ce stade.

## Lot 06 — Fin de carrière : implémentation et recette différée
Migrations 030 à 032 : transition atomique, verrou club puis joueur, contrôle de révision, nettoyage des deux compositions sans remplacement automatique, exclusion du recrutement. Data Studio : enregistrer le changement de statut séparément. Transition actif vers retraité ou décédé uniquement ; retraité vers décédé non implémenté. Le service server/club/hall-of-fame.mjs consulte les deux statuts avec filtres, pagination et fiche individuelle. Tri réputation puis SPP décroissants, 50 résultats par défaut, maximum 100. Interface et raccordement HTTP différés jusqu'à validation UX ; lot 05 également différé. Aucun vieillissement ou moteur de match anticipé.
Recette locale sur bb : exécuter tests/player-lifecycle/hall-of-fame.test.mjs ; vérifier migrations et permissions, transition depuis Data Studio, conflit de révision, rollback, conservation de tous les champs historiques hors affiliations/capitaine/statut/date, retrait des titulaires et remplaçants des deux compositions sans modification des tactiques, absence de salaire futur, exclusion des offres et refus d'achat concurrent, exclusion des effectifs, consultation des deux catégories et filtres. Vérifier compositions devenues invalides et divergence préexistante des limites 16/20. Vérifier également que les autres chemins d'écriture ne contournent pas la transition. Les tests de match et vieillissement attendent leurs intégrations. Aucun test exécuté à ce stade. Aucune nouvelle table ni colonne pour ce lot.


## Lot 07 — Dossier de recette globale (préparation terminée, validation en attente)

Périmètre : lots 01 à 04 et partie technique du lot 06. Lot 05 différé sur décision du responsable produit ; interface et raccordement HTTP du Hall of Fame (06.6) différés jusqu'à validation UX. Pas de calendrier, vieillissement automatique ni intégration anticipée au moteur de match.

### Exécution locale exclusivement sur bb

Depuis la racine du dépôt, mettre à jour main, démarrer le lanceur habituel pour appliquer les migrations, puis arrêter le jeu et le Data Studio en conservant PostgreSQL disponible sur 127.0.0.1:55433. Prévoir une sauvegarde locale avant migration. La recette requiert un club initialisé, un joueur actif sous contrat, un club humain initialisé et un joueur libre actif. Ne pas créer de données artificielles en production pour contourner une absence de prérequis.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tests\player-lifecycle\run-local.ps1
node --test tests/recruitment-transaction.test.mjs tests/recruitment-replacement.test.mjs tests/club-foundation.test.mjs tests/data-studio/world-population-bots.test.mjs
node tests/player-lifecycle/payroll-contention.mjs
```

Le lanceur exécute les tests JavaScript du répertoire player-lifecycle et les cinq scripts SQL (intégrité, permissions, carrière, paie, recrutement). Arrêt au premier échec. Les scénarios SQL annulent leurs écritures par ROLLBACK ; le test de contention séparé utilise deux sessions psql sans écriture validée et nécessite une authentification non interactive configurée localement (ne pas transmettre de mot de passe). Il vérifie le verrou et la reprise, pas une course entre deux paiements validés. Les tests historiques ciblés sont exécutés séparément.

### Critères de recette

- Vérifier le démarrage et le redémarrage, l'ordre de préparation de la colonne progression avant les migrations de jeu, les migrations 026–032, les permissions et la régularisation des salaires sans débit.
- Vérifier génération historique et expérimentée, niveaux, statistiques, paliers, choix automatiques, valeur, portraits, persistance des sessions et des joueurs BOT.
- Vérifier les paramètres Data Studio, les cinq situations sportives et le diagnostic informatif de cohérence dans la fiche Carrière. Les écarts manuels restent autorisés ; les caractéristiques théoriques peuvent différer volontairement des caractéristiques enregistrées. Aucun recalcul automatique.
- Vérifier rémunération, moral, trésorerie négative, échéances, exclusion des joueurs libres et des carrières terminées, préservation des reçus et absence de double débit après redémarrage. Vérifier la concurrence réelle en complément du test de verrouillage.
- Vérifier recrutement, salaire initial, remplacement aléatoire, exclusion des retraités/décédés, fin de carrière atomique, refus de révision périmée et idempotence, conservation des historiques et tactiques.
- Vérifier les points encore ouverts des lots précédents : pondérations nulles et performances atypiques, coefficients synthétiques, limite de séquelles, limites d'effectif 16/20, changement de période avant première paie, droits directs du rôle Studio et compatibilité des autres chemins d'écriture. Les tests de match et vieillissement restent hors périmètre.

### État et preuves

Les seuls résultats locaux acquis avant la recette globale sont les 16 tests de progression et génération réussis avant le lot 03. Les nouveaux tests et audits ont été rédigés et revus partiellement sans exécution distante volontaire. Aucun résultat positif n'est présumé. Enregistrer pour la recette : révision main testée, date, résultats Node et SQL, avertissements, anomalies et vérifications visuelles. Clôture définitive après exécution locale et validation du responsable produit. Aucune nouvelle table ; seule colonne supplémentaire du projet de cycle de vie : public.players.progression.
