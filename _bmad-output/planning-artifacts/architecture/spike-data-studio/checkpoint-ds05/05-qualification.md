# BB Data Studio — 05 | Qualification conceptuelle DS05

**Bilan :** 4/4 scénarios couverts au niveau conceptuel ; 0/24 contrôles techniques exécutés. Aucun accès à une instance PostgreSQL ni certification de runtime. Les valeurs sont des hypothèses de test, pas du game design définitif.

## Fixture commune
Équipe Les Crânes Rouges, trésorerie 1 000 PO, deux potions, un talisman non identifié, personnage Gorbad : santé 100/100, force de base 4, réputation 10. Les autres personnages de test (Brutus, Grimgor) sont facultatifs. Décompter les blessures en matchs validés. La santé reste dans [0,100] ; le soin ne supprime pas automatiquement les modificateurs temporaires de force dans cette fixture.

## Q01 — Bagarre
Évaluation quotidienne d'un personnage éligible (actif, taverne accessible, hors match, non gravement blessé dans l'exemple), probabilité 5 %, carence 7 jours, notification à la connexion. La survenance et l'application sont séparées de la lecture de la notification. Forcer la survenance pour tester les conséquences ; tester aussi l'éligibilité et le déclenchement séparément. D6 :
| Face | Effet |
|---|---|
| 1 | Santé −40 et force −2 pendant 3 matchs |
| 2 | Santé −20 et force −1 pendant 2 matchs |
| 3 | Santé −10 |
| 4 | Aucun effet |
| 5 | Réputation +1 |
| 6 | Réputation +2 |

## Q02 — Potion
Consommable, prix fictif 100 PO, cible sélectionnée, résolution D6. Une unité consommée quel que soit le résultat ; stock nul interdit. Santé bornée. D6 :
| Face | Effet |
|---|---|
| 1 | Santé −10 |
| 2 | Aucun effet |
| 3 | Santé +25 |
| 4 | Santé +50 |
| 5 | Santé +75 |
| 6 | Santé restaurée à 100 |

Cette table DS05 remplace les exemples divergents des maquettes antérieures, notamment le soin obtenu sur 4. Elle n'est pas une règle définitive du jeu.

## Q03 — Talisman
Équipement ; premier résultat conservé par exemplaire dans cette hypothèse de qualification. D6 de 1 à 6 : modificateurs de force −2, −1, 0, +1, +2, +3. Retirer l'objet désactive son effet, le rééquiper restaure le résultat initial sans relancer le dé. Le choix définitif de relancer ou non reste ouvert.

## Q04 — Sponsor
Guilde des Bouchers, contrat Le Pacte du Crâne, accepté avant le prochain match. Observer les morts adverses homologuées ; rattacher au match concerné et ne compter chaque fait qu'une fois. Zéro : 0 PO ; une : 500 PO ; deux ou plus : 1 500 PO. Meilleur palier uniquement, versement à la validation du match, sans tirage supplémentaire. Un même contrat ne peut être payé deux fois.

## Parcours intégré attendu
| Étape | Action | Résultat attendu |
|---|---|---|
| 1 | Bagarre D6=1 | Santé 60, force 2 |
| 2 | Deux connexions | Valeurs inchangées |
| 3 | Potion D6=4 | Santé 100, stock 1, force 2 |
| 4 | Talisman D6=6 | Force 5 |
| 5 | Retirer talisman | Force 2 |
| 6 | Rééquiper | Force 5 sans nouveau jet |
| 7 | Accepter sponsor | Contrat actif |
| 8 | Deux faits distincts éligibles | Prime potentielle 1 500 PO |
| 9 | Valider match 1 | Trésorerie 2 500 PO, blessure restante 2 matchs |
| 10 | Valider match 2 | Pas de second versement, blessure restante 1 match |
| 11 | Valider match 3 | Blessure expirée, force 7 |
| 12 | Retirer talisman | Force 4 |
| 13 | Passer FR → EN | Textes changés, état métier inchangé |

## Registre des 24 contrôles (tous à exécuter)
| ID | Contrôle | Attendu |
|---|---|---|
| Q01.1 | Éligibilité | Refus si condition requise fausse ; contrôler déclencheur et carence séparément |
| Q01.2 | Six faces | Effets conformes à la table Q01 |
| Q01.3 | Blessures | Modificateur appliqué puis expiré au bon nombre de matchs |
| Q01.4 | Connexions répétées | Aucun effet réappliqué |
| Q02.1 | Consommation | Une potion par utilisation, y compris face 2 |
| Q02.2 | Six faces | Effets conformes à Q02 |
| Q02.3 | Bornes | Santé toujours entre 0 et 100 |
| Q02.4 | Stock nul | Refus sans modification de l'état |
| Q03.1 | Bonus/malus | Six faces conformes à Q03 |
| Q03.2 | Déséquipement | Retrait du seul modificateur du talisman |
| Q03.3 | Rééquipement | Résultat initial conservé |
| Q03.4 | Cumul | Somme attendue des modificateurs dans la fixture |
| Q04.1 | Acceptation | Contrat accepté avant le match concerné |
| Q04.2 | Contributions | Faits éligibles uniquement, doublon ignoré |
| Q04.3 | Paliers | 0 / 500 / 1 500 PO selon le résultat |
| Q04.4 | Règlement répété | Aucun deuxième crédit même si le même règlement est rejoué |
| Q05.1 | Création via interface | Quatre contenus configurables sans SQL |
| Q05.2 | Réutilisation | Effet commun référencé sans duplication de logique |
| Q05.3 | CSV | Export réimportable, aperçu exact, erreurs bloquant la transaction, aucune suppression implicite |
| Q05.4 | Intégrité | Référence inconnue ou suppression d'une donnée utilisée refusée |
| Q06.1 | FR/EN | Affichage correct des deux langues |
| Q06.2 | Variables | Substitution et pluriels corrects |
| Q06.3 | Repli | Traduction absente signalée, repli fonctionnel |
| Q06.4 | État métier | Changement de langue sans mutation métier |

## Modalités de preuve et limites
Pour chaque contrôle : noter fixture, action, attendu, observé, statut et preuve (capture ou trace minimale). Tester les refus autant que les réussites. Les garanties de persistance, concurrence, transactions et rejouabilité nécessitent une vraie intégration PostgreSQL ; une maquette locale ne suffit pas. Le simulateur conversationnel DS05 utilisait des valeurs codées en mémoire et ne validait pas le partage de données entre éditeurs, les vrais fichiers JSON, les imports, l'ordonnancement quotidien, la carence ni la déduplication des faits identifiés. Le second match du parcours vérifie l'absence de nouveau versement, mais Q04.4 doit également rejouer le même règlement. Aucun contrôle n'est déclaré réussi à ce stade.

La qualification technique ne pourra être clôturée qu'après exécution des 24 contrôles sur le prototype réel et traitement explicite des écarts. La validation DS05-D01 à D06 approuve le plan conceptuel, pas le résultat des tests.
