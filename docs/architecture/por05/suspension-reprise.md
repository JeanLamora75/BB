# POR05 — Dossier architectural de suspension et de reprise

**Projet BB — Winston, Architecte BMAD 6.12.4**  
**État :** suspension métier validée ; qualification technique globale non clôturée.  
**Référence immuable :** `ca58c49b59034530562243cb9364b4cc972f9464`, branche `spike/por05-portrait-api`.  
**Publication proposée (non effectuée) :** `docs/architecture/por05/suspension-reprise.md`.

## 1. Baseline et invariants

160 décisions originales, 145 critères (120 originaux + 25 complémentaires), 105 arbitrages fonctionnels, 12 architecturaux, 5 dispositions de suspension, 14 stories et 7 campagnes. 144 décisions et 109 critères techniquement validés selon l'état transmis ; aucun nouveau verdict technique dans cette consolidation.

Le [référentiel fonctionnel original intégral](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/docs/architecture/por05/referentiel-fonctionnel.md), blob `8ce0e1902f25847d5e19a3325aade62d82355fc5`, est incorporé par référence immuable pour les 160 décisions, les 120 critères, les 14 stories, les 7 campagnes et leurs paramètres. Les matrices originales restent la source de vérité des verdicts techniques. Ne pas remplacer leurs libellés, ni réécrire CA60. Sa portée transversale devra être étendue explicitement aux critères complémentaires lors de la qualification finale, sans modifier son texte original.

## 2. Dispositions de suspension validées

| ID | Formulation |
|---|---|
| S01 | Consolider la qualification architecturale des huit dépendances. |
| S02 | Suspendre R25-04 jusqu'à disponibilité des sources de contexte graphique. |
| S03 | Suspendre R25-08-M jusqu'à disponibilité des fournisseurs d'autorisations métier. |
| S04 | Conserver MET-E01 comme écart de raccordement à examiner lors de la reprise. |
| S05 | Geler les qualifications acquises et préparer le dossier définitif de reprise. |

Ne pas confondre S01–S05 avec les stories POR05-S01–S05. Les réserves suspendues restent ouvertes techniquement.

## 3. Arbitrages fonctionnels historiques (42)

Identifiants originaux conservés : A01–A08, API01–API10, G26-A01–A12, SEC01–SEC12. Il n'existe pas de série historique continue A09–A42 dans le référentiel publié.

| ID | Arbitrage | Formulation |
|---|---|---|
| A01 | État ambigu | Substitut neutre, sans suppression ni priorité automatique entre les deux modes. |
| A02 | Substitut universel | Un visuel neutre indépendant de l'espèce et du genre. |
| A03 | Format par défaut | PNG ; WebP reste techniquement disponible sans homologation artistique. |
| A04 | Portrait personnalisé | Autoriser les variantes dérivées, mais protéger strictement l'original. |
| A05 | Résolution en lecture seule | Aucune mutation des données players par l'API. |
| A06 | Erreurs temporaires | Temporisation bornée et récupération lorsque la dépendance redevient disponible. |
| A07 | Contrôle d'accès | Aucun substitut retourné en cas de demande interdite. |
| A08 | Non-régression | Réutilisation des preuves acquises, sans campagne historique redondante. |
| API01 | Trois endpoints | Portrait courant, métadonnées et rendu immuable. |
| API02 | Métadonnées sans génération | Observer l'état connu sans déclencher de composition. |
| API03 | Profil par défaut | PNG 128 pixels. |
| API04 | Profils WebP | Sans perte par défaut ; Q85 si compression avec perte demandée. |
| API05 | HTTP 200 pour les substituts | Distinguer le succès HTTP du résultat graphique. |
| API06 | Rendus immuables stricts | Aucun substitut sous l'identifiant d'un véritable rendu. |
| API07 | Cache HTTP conservateur | Privé avec revalidation ; no-store pour les substituts et erreurs. |
| API08 | Portraits personnalisés non carrés | Conserver les proportions et compléter avec des marges transparentes. |
| API09 | Protection contre la divulgation | Masquer l'existence des ressources lorsque les droits l'exigent. |
| API10 | Validation stricte des paramètres | Rejeter toute valeur inconnue, incohérente ou dupliquée. |
| G26-A01 | Classification des erreurs | Six familles et distinction temporaire/durable. |
| G26-A02 | Temporisation exponentielle | Délais configurables, bornés et variation de 0 à 20 %. |
| G26-A03 | Limite par requête | Une seule tentative orchestrée, hors réparation interne POR04. |
| G26-A04 | Suspension prolongée | Cinq minutes après dix échecs consécutifs. |
| G26-A05 | Coupe-circuit | CLOSED, OPEN et HALF_OPEN par dépendance technique. |
| G26-A06 | Cache négatif | 10 000 entrées, 16 Mio et rétention maximale de 24 heures. |
| G26-A07 | Délais d'exécution | File 1 s, résolution 3 s, préparation HTTP 5 s. |
| G26-A08 | Visuel neutre | Silhouette universelle N01, sans distinction d'espèce ou de genre. |
| G26-A09 | Substituts préparés | 16 fichiers autonomes, protégés de l'éviction. |
| G26-A10 | Récupération à la demande | Aucune campagne de régénération en arrière-plan. |
| G26-A11 | Observabilité | Compteurs distincts et limitation des journaux répétitifs. |
| G26-A12 | Qualification ciblée | Horloge simulée, injections et réutilisation des preuves POR04. |
| SEC01 | Authentification commune BB | Aucun nouveau système de comptes ou de jetons. |
| SEC02 | Visibilité métier | Autoriser les portraits adverses lorsque le joueur est consultable. |
| SEC03 | Autorisation par ressource | Contrôle indépendant du joueur et du rendu demandé. |
| SEC04 | Refus par défaut | Aucune image si les droits ne peuvent être déterminés. |
| SEC05 | Confidentialité des joueurs | 404 lorsque leur existence doit rester protégée. |
| SEC06 | Stockages séparés | Originaux, cache, substituts et ressources historiques protégés. |
| SEC07 | Sources personnalisées | PNG/JPEG/WebP statiques, 20 Mio et dimensions maximales 4096 × 4096. |
| SEC08 | Confidentialité des variantes | Réencodage sans métadonnées privées inutiles. |
| SEC09 | Révocation et ETag | Contrôle des droits à chaque nouvelle demande, y compris les 304. |
| SEC10 | Quotas | 600 demandes générales, 120 métadonnées, 60 coûteuses par minute et 4 coûteuses simultanées par identité. |
| SEC11 | Moindre privilège | Lecture seule des données métier et des originaux permanents. |
| SEC12 | Qualification ciblée | 188 scénarios indicatifs, sans rejeu historique redondant. |

## 4. Arbitrages fonctionnels complémentaires (63)

Formulations validées dans la conversation de qualification résiduelle de John ; pas encore publiées au commit de référence.

| ID | Formulation |
|---|---|
| A43 | Les deux couleurs officielles sont des propriétés métier de l'équipe. |
| A44 | Le domaine équipe est seul responsable de leur définition, validation et modification. |
| A45 | La préférence d'affichage du casque appartient au manager qui consulte le portrait. |
| A46 | Cette préférence est personnelle et persistante, indépendante du joueur et de l'équipe consultés. |
| A47 | Un joueur sans équipe est présenté dans son apparence intrinsèque, sans équipement aux couleurs d'une équipe. |
| A48 | En l'absence de couleurs valides, restituer un portrait intrinsèque sans inventer de couleurs. |
| A49 | En l'absence de préférence casque, privilégier la visibilité du visage : casque masqué. |
| A50 | Un transfert ou changement de poste modifie uniquement le contexte graphique, sans modifier l'identité permanente. |
| A51 | Les modifications métier sont prises en compte dès la demande suivante. |
| A52 | Le portrait d'un adversaire autorisé utilise les couleurs de son équipe et la préférence casque du manager consultant. |
| A53 | L'identité du manager provient exclusivement du système d'authentification général de BB. |
| A54 | La relation manager-équipe-joueur est déterminée par les données métier courantes, jamais par une déclaration du client. |
| A55 | Un manager peut consulter les portraits des joueurs de ses équipes, sous réserve des restrictions métier applicables. |
| A56 | Un manager peut consulter le portrait d'un adversaire lorsque le domaine jeu autorise la consultation de ce joueur. |
| A57 | L'absence d'équipe ne rend pas automatiquement un joueur visible. |
| A58 | Un joueur du gacha devient consultable uniquement lorsque les règles du gacha autorisent sa présentation à ce manager. |
| A59 | Les statuts `active`, `retired` et `dead` ne déterminent pas seuls la visibilité. Celle-ci dépend également du contexte métier. |
| A60 | L'accès au portrait courant exige une autorisation portant sur le joueur concerné. |
| A61 | Les métadonnées sont soumises à une autorisation au moins aussi restrictive que celle du portrait. |
| A62 | Un rendu immuable exige une autorisation courante et une association valide avec un joueur autorisé. |
| A63 | Un transfert, départ ou changement de propriétaire déclenche une réévaluation des droits dès la demande suivante. |
| A64 | La perte de visibilité, la perte d'habilitation ou l'invalidation de la session entraîne la révocation des droits correspondants. |
| A65 | Les domaines métier concernés sont responsables de l'état courant des autorisations et de leur révocation. |
| A66 | Une ressource non divulguable doit être extérieurement indiscernable d'une ressource inexistante, conformément au contrat HTTP déjà qualifié. |
| A67 | Un appel interne nécessite une identité de service reconnue et une habilitation explicite correspondant à sa mission. |
| A68 | Les droits administratifs Data Studio et les droits des managers du jeu restent strictement séparés. |
| A69 | La mutualisation graphique ne transfère aucun droit entre joueurs, managers ou consommateurs. |
| A70 | Toute autorisation absente, indéterminée ou impossible à vérifier entraîne un refus par défaut. |
| A71 | Les deux couleurs officielles forment un ensemble ordonné : couleur principale et couleur secondaire. |
| A72 | Les deux couleurs sont lues comme un ensemble cohérent, sans mélange entre deux versions successives. |
| A73 | Une seule couleur valide ne suffit pas à constituer un contexte d'équipe complet. |
| A74 | Une erreur d'accès aux couleurs est distinguée d'une absence métier légitime. |
| A75 | POR05 ne définit aucune restriction esthétique supplémentaire sur les couleurs officielles. |
| A76 | La préférence casque exprime une demande d'affichage, jamais une obligation de créer un équipement inexistant. |
| A77 | Un service interne ne peut utiliser la préférence d'un manager que dans un contexte de délégation explicitement autorisé. |
| A78 | Un service interne sans manager représenté applique le défaut fonctionnel casque masqué. |
| A79 | Une modification de préférence ne modifie ni le joueur ni son identité graphique permanente. |
| A80 | L'identité authentifiée et la relation de gestion d'une équipe constituent deux informations distinctes. |
| A81 | Les droits issus de la gestion d'une équipe sont déterminés à partir des relations métier courantes. |
| A82 | POR05 ne présume pas du nombre d'équipes qu'un manager peut gérer. |
| A83 | Une demande ne peut pas attribuer une identité ou une relation de gestion par simple déclaration du client. |
| A84 | Une identité authentifiée ne confère pas automatiquement un droit de consultation de tous les joueurs. |
| A85 | La visibilité d'un joueur et l'autorisation de consulter son portrait peuvent être distinctes. |
| A86 | Les droits de consultation peuvent être limités à un contexte métier déterminé. |
| A87 | Un droit accordé dans un contexte ne devient pas automatiquement un droit global. |
| A88 | Un joueur retraité ou décédé peut rester consultable dans un historique autorisé. |
| A89 | Le type de joueur n'accorde aucun droit implicite de consultation. |
| A90 | En l'absence de règle de visibilité définie par le domaine concerné, POR05 refuse la consultation. |
| A91 | Une information générique sur une récompense ne confère aucun droit sur un joueur individualisé. |
| A92 | La génération préalable d'un portrait ne constitue pas un événement de révélation. |
| A93 | Le domaine gacha est seul compétent pour autoriser la révélation individualisée. |
| A94 | Une autorisation de révélation n'est pas automatiquement transmissible à un autre manager. |
| A95 | La fin du contexte gacha entraîne une réévaluation selon la nouvelle situation métier du joueur. |
| A96 | Une révocation s'applique aux nouvelles demandes, y compris les demandes HTTP conditionnelles. |
| A97 | Une révocation ne nécessite pas la suppression physique d'un rendu mutualisé. |
| A98 | La conservation d'un rendu ne constitue pas la conservation d'un droit d'accès. |
| A99 | Une ancienne autorisation positive ne peut remplacer une décision métier courante indéterminée. |
| A100 | Une révocation serveur ne garantit pas la récupération des images déjà légitimement transmises au client. |
| A101 | L'identité technique d'un service et sa finalité métier doivent être distinguées. |
| A102 | Un service interne ne bénéficie d'aucune exemption générale aux contrôles POR05. |
| A103 | Une délégation pour un manager ne peut élargir les droits métier de ce manager. |
| A104 | Une habilitation de génération interne ne constitue pas une habilitation de divulgation externe. |
| A105 | Toute finalité interne non reconnue ou non autorisée entraîne un refus. |

## 5. Critères complémentaires validés (25, preuves techniques à produire)

| ID | Formulation |
|---|---|
| CA121 | Les couleurs proviennent exclusivement de la source métier autoritative de l'équipe actuelle du joueur. |
| CA122 | La préférence casque appliquée correspond au manager consultant et non au propriétaire du joueur. |
| CA123 | Un joueur sans équipe ou sans couleurs valides est représenté sans couleurs d'équipe inventées. |
| CA124 | En l'absence de préférence casque, le visage reste visible conformément au défaut validé. |
| CA125 | Une modification des couleurs, du poste ou de l'équipe est reflétée lors de la demande suivante sans altérer l'identité permanente. |
| CA126 | Un joueur non révélé par le domaine gacha ne peut être identifié par les ressources POR05. |
| CA127 | Le statut ou le type du joueur ne crée aucune autorisation implicite de consultation. |
| CA128 | Après transfert, les droits sont déterminés par les nouvelles relations métier. |
| CA129 | Une session administrative Data Studio n'accorde aucun droit implicite de manager, et réciproquement. |
| CA130 | Une indisponibilité du fournisseur d'autorisations entraîne un refus sans divulgation. |
| CA131 | Les couleurs principale et secondaire proviennent d'une lecture métier cohérente. |
| CA132 | Un contexte graphique incomplet est distingué d'une erreur du fournisseur. |
| CA133 | La préférence casque ne crée aucun équipement incompatible avec les catalogues. |
| CA134 | Une délégation interne ne permet pas de substituer arbitrairement l'identité d'un manager. |
| CA135 | L'absence de manager représenté applique le défaut casque validé. |
| CA136 | La relation de gestion d'une équipe est vérifiée indépendamment de l'authentification. |
| CA137 | Une autorisation de visibilité limitée à un contexte n'est pas étendue à un autre contexte. |
| CA138 | La consultation historique d'un joueur retraité ou décédé respecte les droits du contexte. |
| CA139 | La visibilité générique d'une récompense ne révèle pas un joueur individualisé. |
| CA140 | Un portrait généré avant révélation gacha reste inaccessible au manager non autorisé. |
| CA141 | La fin du contexte gacha entraîne une nouvelle décision de visibilité. |
| CA142 | La révocation empêche les nouveaux accès conditionnels, même lorsque le rendu existe toujours. |
| CA143 | Une autorisation antérieure ne permet pas de contourner l'indisponibilité du fournisseur métier. |
| CA144 | Une habilitation de traitement interne n'accorde aucun droit implicite de divulgation externe. |
| CA145 | Un appel interne dont la finalité n'est pas autorisée est rejeté. |

## 6. Arbitrages architecturaux validés (12)

| ID | Formulation |
|---|---|
| POR05-ARC01 | Conserver les frontières d'intégration et contrats d'autorisation POR05 existants. |
| POR05-ARC02 | Interdire la création de domaines métier de substitution dans POR05. |
| POR05-ARC03 | Lire les deux couleurs officielles depuis une source autoritative cohérente. |
| POR05-ARC04 | Obtenir la préférence casque depuis le contexte authentifié du consultant. |
| POR05-ARC05 | Distinguer une absence métier légitime d'une indisponibilité technique. |
| POR05-ARC06 | Réutiliser l'identité générale BB sans authentification autonome POR05. |
| POR05-ARC07 | Déléguer les relations de gestion et la visibilité aux domaines propriétaires. |
| POR05-ARC08 | Fonder les autorisations sur l'acteur, la ressource, l'opération et le contexte, sans hiérarchie globale de visibilité. |
| POR05-ARC09 | Déléguer exclusivement au domaine gacha la décision de révélation individualisée. |
| POR05-ARC10 | Vérifier les droits courants lors de chaque demande, sans cache d'autorisation positif non maîtrisé. |
| POR05-ARC11 | Limiter les habilitations internes par identité, finalité et périmètre. |
| POR05-ARC12 | Suspendre les raccordements dont les sources métier ne sont pas disponibles, sans clôture technique artificielle. |

## 7. Dépendances et contrats de reprise

C2 : éléments existants mais insuffisants pour le raccordement ; CX : état du fournisseur métier non vérifié. C1 : source suffisante ; C3 : domaine spécifié non implémenté ; C4 : domaine non spécifié. C3/C4 ne sont pas démontrés. Six C2, deux CX, zéro C1. Arborescence exacte examinée (5 827 entrées, non tronquée) et lectures ciblées ; absence absolue de fournisseurs non démontrée.

| Dépendance / prérequis | Classe | Acquis | Contrat minimal et condition de reprise |
|---|---|---|---|
| MET-D01 / PRE-M01 | C2 | players.team_id ; contrat équipement ; palette neutre et rôles chromatiques | Domaine équipe : paire ordonnée de couleurs officielles, lecture cohérente, distinction absence/invalide/indisponible ; aucune couleur inventée. |
| MET-D02 / PRE-M02 | C2 | Contrat casque ; contextFor | Domaine manager : préférence persistante du consultant authentifié ; défaut masqué si absence légitime ; compatibilité catalogue ; délégation vérifiée ; indisponibilité distincte. |
| MET-D03 / PRE-M03 | CX | Authentification administrative Studio | Identité générale BB : acteur stable, nature, validité, représentation autorisée ; pas de système autonome. |
| MET-D04 / PRE-M04 | C2 | players.team_id ; Team sportif | Relations de gestion actuelles vérifiables ; aucun droit par simple déclaration client ; propriété distincte de l'identité. |
| MET-D05 / PRE-M05 | C2 | Statut/type ; authorize | Décision métier par acteur, joueur, opération, contexte et association applicable ; visibilité et droits distincts. |
| MET-D06 / PRE-M06 | CX | Exigences de révélation validées | Domaine gacha : décision de révélation individualisée pour bénéficiaire et contexte ; fin du contexte réévaluée. |
| MET-D07 / PRE-M07 | C2 | Réévaluation technique, révocation injectée | État courant autoritatif des identités et droits ; refus si indéterminé ; réévaluation avant 304. |
| MET-D08 / PRE-M08 | C2 | authenticate / authorize | Identité de service reconnue, finalité et opération autorisées, périmètre, délégation éventuelle, validité courante. |

Aucun raccordement complet nouveau n'est démontré réalisable. Les sources de qualification, les fixtures, la palette neutre et les droits Studio ne sont pas des autorités métier du jeu.

### Traçabilité (associations documentaires, sans nouveaux arbitrages)

| Dépendance | Arbitrages | Décisions originales | Critères |
|---|---|---|---|
| D01 | A43–44, A47–48, A50–52, A71–75 | D04, D08 | CA08, CA121, CA123, CA125, CA131–132 |
| D02 | A45–46, A49, A52, A76–79 | D04, D08 | CA122, CA124, CA133–135 |
| D03 | A53, A68, A80, A83–84 | D02, D61, D131, D133 | CA103, CA129, CA134, CA136 |
| D04 | A54–55, A63, A81–82 | D61, D133–134, D139 | CA102–103, CA128, CA136 |
| D05 | A55–61, A66, A70, A85–90 | D61, D99, D133–134, D138 | CA80, CA102–103, CA106, CA127, CA137–138 |
| D06 | A58, A91–95, A104 | D61, D99, D134, D138–139 | CA126, CA139–141, CA144 |
| D07 | A62–65, A69–70, A96–100 | D133, D137, D139 | CA105, CA107, CA128, CA130, CA142–143 |
| D08 | A67–68, A70, A77, A101–105 | D02, D61, D140 | CA109, CA129, CA134, CA144–145 |

D01–D08 dans la première colonne désignent MET-D01–MET-D08, non les décisions POR05.

### Graphe logique de prérequis

```mermaid
flowchart TD
  D03[MET-D03 Identité] --> D02[MET-D02 Préférence]
  D03 --> D04[MET-D04 Relations]
  D04 --> D05[MET-D05 Visibilité]
  D06[MET-D06 Gacha] --> D05
  D05 --> D07[MET-D07 Droits courants]
  D01[MET-D01 Couleurs] --> A[Adaptateur métier POR05]
  D02 --> A
  D07 --> A
  D08[MET-D08 Services] --> A
  A --> P[POR05 existant]
```

Ce graphe n'impose ni microservices ni ordre de développement global. Le contexte graphique peut être préparé indépendamment ; la restitution demeure soumise aux autorisations applicables.

## 8. MET-E01 — Granularité du contrat d'autorisation

Observation de code au commit de référence : `authorize(identity, request.playerId, request.renderId)` ne transmet pas explicitement opération, contexte métier, finalité et délégation. `authenticate(request)` pourrait transporter une partie de ces informations ; aucun transport fiable complet n'est démontré. Écart de raccordement, pas échec de test.

À la reprise : examiner les fournisseurs réels ; vérifier que l'opération et le contexte sont fiables et non auto-déclarés ; n'étendre le contrat que si nécessaire ; préserver les consommateurs existants, les décisions par ressource et le contrôle avant lecture/304. Aucun changement de signature décidé maintenant.

Contrat existant : allow → poursuite ; hidden → 404 PLAYER_NOT_FOUND ; deny → 403 ACCESS_DENIED si existence divulguable ; résultat indéterminé → 503 AUTHORIZATION_UNAVAILABLE sans image. Aucun substitut pour demande interdite, aucun accès par empreinte seule. Les erreurs fournisseur ne doivent pas être converties en autorisation ou en absence métier légitime. Préserver la cohérence entre droits, instantané et projection lors du raccordement ; stratégie transactionnelle à établir sur les sources réelles.

## 9. Réserves et preuves gelées

| Réserve | État |
|---|---|
| R25-01, R25-02, R25-03, R25-05, R25-06, R25-07 | Clôturées dans leurs périmètres respectifs |
| R25-04 | Suspendue, techniquement partielle ; D04/D08, CA08 et CA121–125, CA131–133, CA135 ; CA134 transversal |
| R25-08-Q | Clôturée |
| R25-08-D-TECH | Clôturée dans le périmètre local qualifié |
| R25-08-M | Suspendue ; D61/D99/D131/D133/D134/D137/D138/D139/D140 ; CA80/102/103/105/106/107/109 ; CA126–130, CA134, CA136–145 |
| D02 | Transversal, adaptateur jeu non qualifié |
| R25-08-D-DEP | Ouverte, hors mission (déploiement réel) |
| R25-09 | Ouverte, hors mission (qualification finale) |
| GAP26 | Toutes preuves acquises préservées |

D70, D100, D150, D160, CA59, CA60, CA120 non clôturés par ce dossier. POR01–POR04, PL07.3, R1/R2/R3, N01 et qualifications GAP26 inchangés.

### Index des preuves acquises (références, sans rejeu)

| CI | Preuve conservée |
|---|---|
| [49390433706](https://github.com/JeanLamora75/BB/actions/runs/49390433706) | Contrat initial du résolveur |
| [49475634350](https://github.com/JeanLamora75/BB/actions/runs/49475634350) | Trois endpoints HTTP, confidentialité, ETag et réponses conditionnelles |
| [49476323533](https://github.com/JeanLamora75/BB/actions/runs/49476323533) | Instantané cohérent D94/CA77 |
| [49477416508](https://github.com/JeanLamora75/BB/actions/runs/49477416508) | D30/CA25 et CA30, catalogues natifs et variation de projection |
| [49477887825](https://github.com/JeanLamora75/BB/actions/runs/49477887825) | Associations personnalisées et révocation injectée |
| [49488802836](https://github.com/JeanLamora75/BB/actions/runs/49488802836) | Authentification Studio, sécurité et quotas ; Linux 152350053076, Windows 152350052901, 3/3 par OS |
| [49490608811](https://github.com/JeanLamora75/BB/actions/runs/49490608811) | Quotas HTTP 429 et preuve permissions Linux |
| [49493065000](https://github.com/JeanLamora75/BB/actions/runs/49493065000) | Répertoire et secret Windows |
| [49496732911](https://github.com/JeanLamora75/BB/actions/runs/49496732911) | Fichiers runtime Windows, job 152376534478, 2/2 ; création/remplacement/relecture/refus ACL |
| [49383162089](https://github.com/JeanLamora75/BB/actions/runs/49383162089) | Clôture POR04 |

Le registre complet des preuves, y compris celles non énumérées ici, demeure incorporé par référence aux matrices et dossiers GAP25/GAP26 ci-dessous. Les CI ne sont pas revérifiées dans cette consolidation. Les preuves injectées ne démontrent pas les règles métier réelles ni les privilèges du déploiement final.

## 10. Plan de reprise Amelia (conditionnel, non autorisé à exécuter maintenant)

| Lot | Condition | Action minimale | Scénarios |
|---|---|---|---|
| DEV-M01 | PRE-M01 | Raccorder couleurs officielles | MET01, MET03, MET04 |
| DEV-M02 | PRE-M02/03 | Raccorder préférence authentifiée | MET02, MET03 |
| DEV-M03 | PRE-M03/04 | Raccorder identité et relations | MET05, MET08, MET10 |
| DEV-M04 | PRE-M05 | Raccorder visibilité par opération ; instruire MET-E01 | MET05, MET07, MET09 |
| DEV-M05 | PRE-M06 | Raccorder révélation gacha | MET06 |
| DEV-M06 | PRE-M07 | Raccorder réévaluation des droits | MET08, MET11 |
| DEV-M07 | PRE-M08 | Raccorder habilitations internes | MET10 |
| DEV-M08 | Sources concernées disponibles | Consolider preuves résiduelles et critères applicables | MET01–MET11 selon écarts |

Scénarios originaux de John :

- MET01 : Lecture des couleurs officielles depuis le domaine équipe.
- MET02 : Deux managers ayant des préférences casque différentes consultent le même joueur autorisé.
- MET03 : Joueur sans équipe, couleurs absentes et préférence non renseignée.
- MET04 : Transfert, changement de poste et modification des couleurs entre deux demandes.
- MET05 : Consultation d'un adversaire autorisé puis non autorisé par le domaine jeu réel.
- MET06 : Joueur libre, joueur du gacha révélé ou non révélé.
- MET07 : Visibilité d'un joueur retraité ou décédé selon le contexte métier.
- MET08 : Révocation réelle et réévaluation des droits après transfert.
- MET09 : Deux joueurs mutualisant un rendu, avec des droits métier différents.
- MET10 : Séparation effective des identités Studio, jeu et services internes.
- MET11 : Fournisseur d'autorisations indisponible ou incapable de déterminer les droits.

Reprise d'un lot : identifier un commit du fournisseur ; vérifier son caractère autoritatif et sa compatibilité ; obtenir autorisation de raccordement ; corriger uniquement l'écart réel ; produire les preuves ciblées sur les environnements applicables ; mettre à jour uniquement les verdicts démontrés. Les deux réserves peuvent être reprises séparément, sans restituer de ressources en l'absence d'autorisation. Aucun nouveau test maintenant.

## 11. Sources immuables et limites

Base : https://github.com/JeanLamora75/BB/tree/ca58c49b59034530562243cb9364b4cc972f9464

- [docs/architecture/por05/referentiel-fonctionnel.md](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/docs/architecture/por05/referentiel-fonctionnel.md)
- [docs/architecture/por05/matrice-decisions.md](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/docs/architecture/por05/matrice-decisions.md)
- [docs/architecture/por05/matrice-acceptation.md](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/docs/architecture/por05/matrice-acceptation.md)
- [docs/architecture/por05/qualification-gap25.md](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/docs/architecture/por05/qualification-gap25.md)
- [docs/architecture/por05/qualification-gap26.md](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/docs/architecture/por05/qualification-gap26.md)
- [docs/architecture/por05/qualification-r26-05.md](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/docs/architecture/por05/qualification-r26-05.md)
- [docs/architecture/pl07-3/decisions.md](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/docs/architecture/pl07-3/decisions.md)
- [data/schema/players-v1.sql](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/data/schema/players-v1.sql)
- [data/references/positions.json](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/data/references/positions.json)
- [data/schema/domain-v2.sql](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/data/schema/domain-v2.sql)
- [data/schema/schema.sql](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/data/schema/schema.sql)
- [data/schema/lab-v2.sql](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/data/schema/lab-v2.sql)
- [data/schema/qualification.sql](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/data/schema/qualification.sql)
- [src/index.ts](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/src/index.ts)
- [src/stats/team.ts](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/src/stats/team.ts)
- [scripts/data-studio/domain-fixture.mjs](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/scripts/data-studio/domain-fixture.mjs)
- [src/lab/config.ts](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/src/lab/config.ts)
- [scripts/data-studio/server.mjs](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/scripts/data-studio/server.mjs)
- [src/data-studio/services/player-portraits.mjs](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/src/data-studio/services/player-portraits.mjs)
- [src/portraits/por05-resolver.mjs](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/src/portraits/por05-resolver.mjs)
- [src/portraits/por05-studio.mjs](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/src/portraits/por05-studio.mjs)
- [src/portraits/por05-http.mjs](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/src/portraits/por05-http.mjs)
- [assets/portraits/palettes/neutral-team.json](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/assets/portraits/palettes/neutral-team.json)
- [assets/teams/banners/catalogue.json](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/assets/teams/banners/catalogue.json)
- [_bmad-output/planning-artifacts/architecture/spike-portraits/EQUIPMENT-CONTRACT.md](https://github.com/JeanLamora75/BB/blob/ca58c49b59034530562243cb9364b4cc972f9464/_bmad-output/planning-artifacts/architecture/spike-portraits/EQUIPMENT-CONTRACT.md)

Les dossiers GAP26 et qualification-r26-05 sont référencés pour préserver leur registre existant, non relus intégralement lors de cette consolidation. La classification C2/CX repose sur les lectures ciblées précédentes, pas sur l’analyse exhaustive de chaque fichier. La validation de A71–A105 et CA131–CA145 a initialement été interprétée à partir de « Ok peux-tu continuer ? », puis confirmée explicitement dans la mission transmise à Winston.

## 12. Publication future (proposition, aucune écriture distante)

1. Obtenir l’autorisation explicite de publier sur `spike/por05-portrait-api`.
2. Vérifier la tête distante, sa relation au commit de référence et les éventuels changements concurrents.
3. Publier ce dossier documentaire dans `docs/architecture/por05/suspension-reprise.md` sans écraser le référentiel historique ni les matrices techniques.
4. Vérifier le commit distant, le contenu et les identifiants. Aucun lancement volontaire de test ; vérifier les éventuels workflows automatiques avant publication.
5. Ne modifier ni main ni Jira.

Aucun domaine fictif, nouveau schéma, nouveau moteur graphique, nouvelle authentification ou nouvelle règle métier. Aucun traitement de POR06–POR08, R25-08-D-DEP ou R25-09.