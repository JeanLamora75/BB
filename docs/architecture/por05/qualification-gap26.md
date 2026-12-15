# GAP26 — Consolidation des preuves

Statut : périmètre propre GAP26 consolidé par preuves ciblées ; clôture globale conditionnée aux exigences transversales GAP25/GAP26. Six réserves techniques closes dans leurs périmètres. CA91 et N01 inchangés.

## Preuves
- N01 : CI 49394270340, publication 25c017215693c05d380b20c37b9b8ec3af74042b, 16 variantes.
- R26-01 à R26-04 : CI 49396859887, jobs 152035690543 et 152035691166, 21/21 chacun, sans rejeu.
- R26-05 : qualification-r26-05.md, clôture 5da624fc08e02e87f561036410a19b6e06a173f6.

## Réserves résiduelles
- R26-01 : clé négative ne contient pas la version effective des ressources ; contrôle unique après suspension et configuration des politiques à démontrer.
- R26-02 : inspect appelle le pont sans admission circuit ; préserver L3 autonome avant admission. Classification de la cause interne et isolation des autres dépendances à compléter.
- R26-03 : compteurs présents, export et journal agrégé borné non démontrés ; couverture des refus et diagnostics restants.
- R26-04 : tests de délais simulés et conservation de promesse acquis ; preuve native de publication atomique tardive, budget global et absence de mutation à compléter.
- C4/C5 : compléter uniquement les lignes non démontrées (notamment CA43–45, CA50, CA53–54, CA58, CA97 et taxonomie exhaustive). Réutiliser les preuves POR04 pour publication atomique sans rejouer les campagnes historiques.

Les matrices conservent les formulations et les statuts déjà validés. Les lignes partielles ne constituent pas une clôture. CA60 et GAP25 hors clôture de cette opération.

## Qualification complémentaire 49472345299

SUCCESS Linux 152295544710 et Windows 152295544924, 5/5 chacun. Epoch procédural, politiques, admission inspection, agrégation, budget global testés. POR04 DiskCache.put inchangé : validation préalable, fichier temporaire, fsync, os.replace, nettoyage finally. Preuve de publication atomique réutilisée sans rejeu ; intégration tardive native non mesurée ici.

Correction complémentaire : exclusivité de la matérialisation après suspension jusqu'à règlement de la promesse, refus de démarrer une opération hors budget, tests des codes de substitution et de l'indisponibilité du substitut. Qualification dédiée à venir. Restent à distinguer : changement de source personnalisée sans révision métier, classification native exhaustive et preuve de publication tardive. N01 et CA91 inchangés.

## Qualification 49472556846

SUCCESS Linux 152296273357 et Windows 152296272733, 4/4 chacun. Contrôle exclusif matérialisation, classes de substitution, absence de mutation du snapshot, refus sans image et budget expiré validés. Dernière qualification native ciblée : remplacement d'un original personnalisé sans révision métier et publication L3 tardive après timeout ; résultats à établir. CA91 et N01 inchangés.

## Qualification native 49473183264

R26-04 : PASS Linux 152298341443 (26802 octets, SHA-256 db742addb5c038a8ef08b38973bbfcc14fa746e1deed470a76cdfc34268f31ff) et Windows 152298341751 (26981 octets, SHA-256 9e49e6d301b93eb87c8d478b2ef09513a945e5a7ade33de16e4ab5f78e9e7dae). Publication L3 tardive, relecture, nettoyage et absence de mutation démontrés. R26-04 clôturé dans ce périmètre.

R26-01 : FAIL sur les deux plateformes : CUSTOM_MISSING persiste après création du fichier. Cause constatée : customSourceFor accepté au constructeur mais omis de Object.assign. Raccordement corrigé ; workflow limité au scénario R26-01 défaillant. N01 et CA91 inchangés. GAP26 reste ouvert.

## Consolidation du 15 décembre 2026 — CI 49473873115

SUCCESS Linux 152300616028 et Windows 152300616295, 1/1 chacun, aucun échec ni skip. R26-01 clôturé : CI 49396859887 (TTL, changement configuration), 49472345299 (epoch procédural, politiques), 49472556846 (contrôle exclusif matérialisation), 49473873115 (source personnalisée absente/invalide/remplacée, Linux/Windows 1/1).

R26-04 et R26-05 clôturés dans leurs périmètres acquis ; N01 inchangé. R26-03 : agrégation et confidentialité qualifiées ; classification native restante commune à R26-02.

R26-02 reste partiel : dans scripts/portraits/v2/por05_bridge.py, OSError est globalement assimilée à CACHE_UNAVAILABLE et TimeoutError à SERVICE_BUSY indépendamment de la phase. Dans por05-resolver.mjs, guarded(inspect) appelle finish(success) sur les circuits Python/cache même si l'inspection ne compose pas ; une inspection réussie entre deux échecs de composition peut effacer le compteur de composition. Ces constats statiques empêchent une clôture intégrale D42/D101/D114/CA81/CA90. D66/CA100 restent partiels pour la couverture des compteurs. Les exigences partagées GAP25 et sécurité (notamment CA52/59/60) ne sont pas déclarées closes.

GAP26 OUVERT. Aucun nouveau test ni modification applicative dans cette consolidation. CA91 intact.

## Correction R26-02-A/B et R26-03

Attribution à la frontière disque POR04 et projection/composition, conservation du tag interne dans le pont Node, circuits inspection distincts des circuits matérialisation, compteurs bornés par phase et dépendance. Tests ciblés Python/Node publiés ; verdict en attente de CI. Aucun changement de POR04, N01 ou CA91.

## Verdict CI 49474464617 — 15 décembre 2026

CI 49474464617, jobs 152302557202 Linux et 152302556871 Windows, 4/4 chacun ; attribution des exceptions aux frontières et séparation des circuits inspection/matérialisation. Preuves complémentaires 49396859887, 49472345299, 49472556846.

- R26-02-A : CLÔTURÉ sur les exceptions injectées aux frontières Python/cache et verrouillage ; les tests Python utilisent des doubles du disque.
- R26-02-B : CLÔTURÉ sur la séparation des compteurs et circuits inspection/composition ; tests Node avec injections.
- R26-03 : CLÔTURÉ sur agrégation, confidentialité et dimensions bornées des compteurs phase/dépendance.
- N01, R26-01, R26-04 et R26-05 : verdicts acquis conservés. CA91 non rouvert.

## Contrôle de clôture intégrale

GAP26 reste OUVERT : D41/D101 (classification interne explicite des six familles E1–E6), D66 (couverture complète des compteurs par mode/résultat), D106 (une tentative orchestrée) restent PARTIEL ; D63/D64/D65/D69 et CA52/CA59/CA60 sont encore OUVERTS dans les matrices et partagés avec GAP25/sécurité. La CI ciblée ne démontre pas à elle seule une couverture exhaustive de ces exigences. Le pont natif utilise un adaptateur de disque ; les tests ne sont pas un nouveau test intégral du moteur POR04. Aucun rejeu, aucune modification applicative ni main/Jira.

## D41 / D101 / D66 / D106 — correction ciblée

Taxonomie interne E1–E6, récupération dérivée de la classification, compteurs croisés mode/résultat à cardinalité finie, garde d'une inspection native et d'une matérialisation par requête. Une inspection non génératrice suivie d'une matérialisation constitue une seule tentative de production ; réparations POR04 internes inchangées. Ce choix interprète G26-A03 sans interdire la lecture préalable. Tests dédiés publiés ; verdicts des quatre décisions restent partiels jusqu'à preuve CI. Les six réserves closes ne sont pas rouvertes.

## Consolidation du périmètre propre — CI 49475029964

CI 49475029964, jobs 152304409039 Linux et 152304408625 Windows, 4/4 chacun, aucun échec ni skip ; commit 11af106d203c7731a4a42ae5d5f5cb529f7644fc.

- D41 : VALIDÉ — Six familles E1–E6 explicites, codes publics stables ; test de classification représentatif.
- D66 : VALIDÉ — Compteurs croisés bornés à 25 combinaisons ; test des quatre modes, métadonnées et erreur avant identification.
- D101 : VALIDÉ — Classification interne et choix de rétention/backoff selon cause injectée ; complément attribution CI 49474464617.
- D106 : VALIDÉ — Une inspection non génératrice et une matérialisation maximum par demande ; rejet d'une seconde inspection native, aucun retry interne au résolveur ; complément CI 49396859887.

Toutes les lignes D41–D60, D66–D68 et D101–D130 ainsi que CA41–CA58 (hors CA52) et CA81–CA100 sont désormais marquées VALIDÉ dans les matrices. Ce constat est une consolidation des preuves ciblées, pas une nouvelle campagne intégrale. Le test D101 injecte une cause durable ; le test D66 couvre des combinaisons représentatives, non les 25 combinaisons possibles. D106 considère l'inspection non génératrice et la matérialisation comme une seule tentative de production. Aucun changement de code ni rejeu ; N01 et CA91 inchangés.

## Transmission exclusive à GAP25 — exigences communes non closes

- POR05-D61 — Vérifier les droits applicables avant de restituer un portrait.
- POR05-D63 — Réutiliser les protections de chemins et de fichiers qualifiées dans POR04.
- POR05-D64 — Ne jamais exposer directement les chemins internes du serveur.
- POR05-D65 — Déléguer la mutualisation des demandes graphiques concurrentes à POR04.
- POR05-D69 — Réutiliser les preuves POR01–POR04 pour les composants inchangés.
- POR05-D70 — Conditionner la clôture de POR05 à la démonstration complète de GAP25 et GAP26.
- CA52 — Les accès aux chemins non autorisés sont bloqués.
- CA59 — Les nouvelles frontières fonctionnelles sont qualifiées sous Linux et Windows.
- CA60 — Les preuves des 70 décisions et des 60 critères permettent de clôturer GAP25 et GAP26.

Ne pas rouvrir les six réserves techniques. Réutiliser les preuves de GAP26 dans la qualification commune ; clôture globale GAP26 et POR05 conditionnée à la vérification des exigences transversales et des critères de clôture. Les autres exigences propres à GAP25 et sécurité restent dans leurs périmètres respectifs. Aucun changement de main ou Jira.
