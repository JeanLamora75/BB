# Roughby — Cycle de vie des joueurs — spécification fonctionnelle v1

Date : 2026-12-24. Auteur fonctionnel : John (PM BMAD). Destinataire : Winston (architecte BMAD). Statut : dix décisions validées par le porteur du projet. Référentiel : LRB6, notamment progression et valorisation des joueurs. Les paramètres économiques et de génération sont propres à Roughby.

## Périmètre et contraintes transversales

Première version simple, sans fonctionnalité supplémentaire. Réutiliser les tables, colonnes, services, générateurs et paramètres existants. Aucune nouvelle table envisagée ; toute exception doit être justifiée par Winston et explicitement validée avant implémentation. Ne jamais supprimer physiquement un joueur dans le fonctionnement normal du jeu. Préserver les données existantes. Tests sur le PC du porteur du projet, sans lancement volontaire de CI. GitHub est la source de vérité des livrables ; Jira celle du backlog. Ce document ne prescrit pas une architecture technique ni une migration.

## JOU-01 — Niveaux d'expérience (validée)

L'expérience correspond aux SPP cumulés. Le niveau est dérivé des SPP, sans bonus artificiel, indépendamment de l'âge, du salaire et de la valeur.

| Niveau | SPP | Améliorations débloquées |
|---|---:|---:|
| Débutant | 0–5 | 0 |
| Expérimenté | 6–15 | 1 |
| Vétéran | 16–30 | 2 |
| Étoile montante | 31–50 | 3 |
| Star | 51–75 | 4 |
| Superstar | 76–175 | 5 |
| Légende | 176+ | 6 |

## JOU-02 — Acquisition des SPP (validée sur le principe ; raccordement technique à vérifier)

Barème LRB6 : passe réussie éligible 1, interception 2, sortie éligible 2, touchdown 3, MVP 5. Les sorties éligibles sont celles attribuables à un blocage selon le LRB6 ; ne pas assimiler toute blessure ou mort à une sortie créditée. MVP selon les règles LRB6, y compris les cas particuliers d'éligibilité et de concession. Comptabiliser les événements durant le match, créditer à la clôture du match officiel, sans double comptage. Même règle pour clubs utilisateurs et BOT. Aucun multiplicateur, aucun SPP directement attribué par entraînement ; conserver les SPP lors des transferts, blessures et périodes d'inactivité. Les légendes continuent à accumuler des SPP sans nouvelle amélioration au-delà de six.

Réutiliser xp comme cumul SPP sous réserve de confirmation du contrat existant. Les statistiques non certifiées ne doivent pas être transformées en zéros inventés.

## JOU-03 — Progression (validée)

À chaque seuil, jet 2D6 : 2–9 compétence ; 10 +1 MA ou AV ou compétence ; 11 +1 AG ou compétence ; 12 +1 ST ou compétence. Un double ouvre les catégories de compétences sur double autorisées ; respecter les catégories du profil, les restrictions LRB6 et les limites de caractéristiques (maximum 10 et au plus +2 par rapport à la valeur initiale). Le manager choisit parmi les options légales pour son club ; choix automatique adapté au poste pour BOT et joueurs générés. Mécanisme commun de progression. Pas de bonus de niveau supplémentaire.

## JOU-04 — Génération de carrières (validée)

Enrichir le générateur existant, sans simuler intégralement les anciens matchs. Générer le profil initial, tirer ou imposer le niveau, produire une carrière statistique synthétique adaptée au poste, calculer les SPP à partir des compteurs, appliquer les améliorations LRB6 correspondantes puis finaliser les données individuelles. Assurer la cohérence entre âge, nombre de matchs, performances, SPP, compétences et caractéristiques. Les carrières synthétiques ne sont pas des matchs réellement disputés. Les séquelles éventuelles doivent respecter les règles existantes.

Répartition initiale ajustable : débutant 35 %, expérimenté 30 %, vétéran 18 %, étoile montante 10 %, star 5 %, superstar 1,8 %, légende 0,2 %. Aucun plafond artificiel de légendes. Les paramètres du Data Studio couvrent la répartition, le niveau imposé ou aléatoire, les fréquences statistiques par profil, les nombres de matchs par niveau, la pondération des compétences et la probabilité de séquelles. Les fréquences favorisent les passes pour lanceurs, touchdowns et réceptions pour receveurs, sorties pour blitzers et Big Guys ; adapter aux profils existants, sans interdiction arbitraire de performances atypiques. MVP aléatoire selon les règles applicables. Réutiliser pour peuplement et génération de joueurs libres.

## JOU-05 — Valeur sportive (validée)

value = coût initial du profil + valorisation LRB6 des améliorations : compétence normale 20 000 PO, compétence sur double 30 000, MA ou AV +1 : 30 000, AG +1 : 40 000, ST +1 : 50 000. Ne pas modifier automatiquement cette valeur pour l'âge, les blessures persistantes, la réputation ou le salaire. Distinguer le prix de recrutement, calculé séparément, susceptible de tenir compte de la réputation et de facteurs économiques (âge et blessures notamment). Aucun nouveau stockage imposé ; formule du prix de recrutement non arrêtée, à raccorder au marché existant sans inventer de règle.

## JOU-06 — Salaire et moral (validée, version simplifiée)

Rémunération périodique en heures réelles, paramétrable dans le Data Studio, pour les joueurs sous contrat (titulaires, remplaçants, blessés, suspendus) ; aucun versement aux joueurs libres. Même règle pour BOT et utilisateurs. Salaire attendu = valeur sportive × taux salarial × (1 + réputation/100 × majoration maximale). Paramètres initiaux d'équilibrage : taux 2 %, majoration maximale 50 %, période 168 heures. Le salaire réel est stocké dans salary ; il ne change pas automatiquement lors du recalcul des prétentions. Revalorisation par le manager ou lors du recrutement selon les règles existantes. L'expérience agit indirectement via value ; pas de double comptage, ni analyse de performances récentes.

Au début de chaque période, comparer salaire réel et attendu. Variation du moral en points = 100 × (salaire réel − salaire attendu) / salaire attendu. Exemple : attendu 2 000, réel 1 800 → −10 points ; 2 200 → +10 points. Moral borné à 0–100. Aucun coefficient de sensibilité, seuil de tolérance ou plafond supplémentaire de variation. Arrondi et traitement du cas salaire attendu nul à préciser techniquement sans nouvelle mécanique. Vérifier la protection contre double paiement et double variation de moral. Les montants restent à équilibrer avec les revenus existants.

## JOU-07 — Âge (validée, version simplifiée)

Âge immersif, débutants générés entre 20 et 25 ans comme actuellement ; âge des joueurs expérimentés cohérent avec leur carrière. Retraite à 35 ans pour toutes les races. Pas de phases de carrière, de paramètres par race, de dégradation automatique des caractéristiques, compétences, SPP, valeur, salaire ou moral liée à l'âge. Réutiliser age. Le rythme de vieillissement reste à préciser avec le calendrier existant.

## JOU-08 — Diversité (validée)

Diversité par profils initiaux, performances, jets et choix de progression LRB6, blessures, parcours et réputation. Aucun potentiel caché, talent inné supplémentaire, rareté artificielle ou multiplicateur individuel d'XP. Aucun calcul de progression supplémentaire.

## JOU-09 — Retraite, décès et Hall of Fame (validée)

Retraite automatique à 35 ans. Les retraités rejoignent Hall of Fame — Retired ; les décédés rejoignent Hall of Fame — Décédé, quel que soit leur niveau. Aucun joueur supprimé. Retirer les joueurs concernés de l'effectif actif et du marché, arrêter la rémunération et interdire la participation aux matchs. Conserver identité, portrait, âge, caractéristiques, compétences, expérience, statistiques, réputation, dernière valeur et dernier salaire. Dissocier les relations actives d'équipe/club et le capitanat sans compromettre l'historique. Ne pas effacer salary si nécessaire à la consultation du dernier salaire : le statut doit empêcher le versement. Hall of Fame = consultation filtrée de public.players, sans nouvelle table. Statuts techniques envisagés active, retired, dead à vérifier et réutiliser selon les valeurs existantes. Pas de reconversion, indemnité, match d'adieu ou bonus d'héritage. Conservation également applicable au Data Studio et au peuplement.

## JOU-10 — Réputation (validée)

Notoriété individuelle propre à Roughby, distincte du Fan Factor LRB6 et de l'expérience. Échelle 0–100 ; catégories descriptives : inconnu 0–19, connu localement 20–39, reconnu 40–59, célèbre 60–79, icône 80–100. Barème initial ajustable : touchdown +2, interception +2, sortie éligible +1, MVP +3, passe réussie et participation 0. Plafond 100. Même calcul pour utilisateurs, BOT et carrières synthétiques (à partir des compteurs générés). Pas de diminution automatique dans cette version ; conserver après retraite ou décès. Influence sur salaire attendu et prix de recrutement ; affichage sur fiche et Hall of Fame. Aucun effet sur caractéristiques, SPP ou valeur sportive. Sponsors, affluence et produits dérivés hors périmètre actuel.

## Existant constaté lors de l'audit local

Les extraits transmis par le porteur du projet montrent :
- public.players possède notamment age, xp, reputation, salary, morale, value, ma, st, ag, av, skills, matches_played, touchdowns, completions, interceptions, casualties, mvp_awards, knockouts, kills, catches, ejections, niggling_injuries, status, team_id, club_id, is_captain, injury_code, injury_until et les données d'identité/portrait.
- src/data-studio/services/player-generation.mjs initialise les joueurs à 20–25 ans, profil de base, xp et compteurs à zéro, morale 100, salary null.
- src/data-studio/services/player-generation-session.mjs et src/data-studio/services/players.mjs exposent déjà les champs concernés ; admin/data-studio/editors/players.mjs affiche les statistiques.
- src/stats/individual.ts projette les événements touchdown, pass-completed, interception-success, casualty-awarded ; eventStarPlayerPoints = 3 × touchdowns + completedPasses + 2 × interceptions + 2 × casualtiesCredited lorsque la couverture causale est certifiée. MVP exclu, starPlayerPoints null, données non certifiées null.
- src/stats/team.ts agrège les statistiques ; src/export/match.ts exporte JSON/CSV. La persistance des statistiques de match n'est pas démontrée par ces extraits.
- Base locale de développement : 28 joueurs, tous xp=0, aucun match joué ni salaire renseigné. Situation normale avant mise en service.

## Mission de Winston et critères de conformité

Vérifier le contrat xp, l'identité persistante des joueurs dans le moteur, la production des événements éligibles LRB6, le MVP, la clôture officielle et la persistance idempotente ; distinguer simulations expérimentales et matchs officiels. Vérifier les catégories de compétences et la progression existante, le marché et la finance, le calendrier, les statuts autorisés, les relations d'équipe/club, la conservation de l'historique et les paramètres Data Studio existants. Réutiliser les mécanismes transactionnels existants ; ne pas décider de nouvelles fonctionnalités. Signaler toute incompatibilité ou décision métier manquante avant implémentation. Définir les tests locaux : seuils SPP, barème et cas non éligibles, absence de double crédit, progression légale, cohérence des carrières générées, valeur LRB6, salaire/moral, retraite à 35 ans, décès, conservation des joueurs et filtrage du Hall of Fame, réputation et plafond. Aucun lancement volontaire de CI.

Sources : LRB6 (sections Star Player Points, Improvements & Player Values, Post-match Sequence), décisions validées dans la conversation John, extraits locaux transmis par le porteur du projet. Aucun nouvel audit distant du code effectué pour cette consolidation.

## JOU-11 — Épuisement des améliorations légales
Décision complémentaire validée par le responsable produit. Conserver tout jet offrant au moins une amélioration légale. Sinon relancer les 2D6 jusqu'à obtenir un choix légal. Si aucun résultat possible ne permet une amélioration, clôturer définitivement le palier sans amélioration ni augmentation de valeur sportive. Le palier compte parmi les six paliers et les SPP continuent à s'accumuler. Même règle pour humains, BOT et carrières synthétiques. Adaptation propre à BB du LRB6.
