# BB Data Studio — Enrichissement du référentiel des sponsors

**Référence :** DS-SP01 — V2 (amendement ciblé de V1)  
**Auteur V1 :** John — Product Manager BMAD  
**Consolidation V2 :** Winston — Architecte BMAD, sur décision explicite du porteur du projet  
**Projet :** BB  
**Statut :** V1 validée le 10 décembre 2026 ; abandon de la classification validé le même jour. Les autres exigences demeurent inchangées.  
**Phase :** Spike

## 1. Contexte

BB Data Studio dispose actuellement d'un référentiel des sponsors permettant d'enregistrer un identifiant et une clé de traduction du nom.

Les sponsors peuvent être associés à des objectifs comportant des paliers et des récompenses.

Toutefois, le référentiel actuel ne permet pas de définir leur identité commerciale, leur représentation graphique ou leur implantation géographique.

## 2. Objectifs

- Constituer un catalogue structuré des sponsors de BB.
- Donner une identité commerciale et visuelle à chaque sponsor.
- Préparer leur intégration dans la World Map.
- Préparer leur présentation dans les futures interfaces joueur.
- Préserver les objectifs et récompenses déjà configurés.
- Éviter le développement prématuré d'un moteur économique.

## 3. Principes fonctionnels

**DS-SP-D01 — Indépendance des sponsors**

Un sponsor représente une entreprise, une marque, une institution ou une organisation du monde BB.

Son existence est indépendante des objectifs et contrats qu'il propose.

**DS-SP-D02 — Identité stable**

Chaque sponsor conserve un identifiant unique et stable, indépendamment de l'évolution de son nom ou de ses visuels.

**DS-SP-D03 — Identité commerciale**

Chaque sponsor peut disposer d'un nom, d'une description, d'un slogan et d'un logo.

**DS-SP-D04 — Annulée en V2 : classification économique**

Décision du porteur du projet : abandon des secteurs et sous-secteurs structurés, faute de bénéfice de jeu identifié. L'activité commerciale peut être évoquée dans la description facultative. Aucun champ, catalogue, association ou filtre spécifique de classification.

**DS-SP-D05 — Implantation géographique**

Un sponsor peut être associé à une ville ou à un lieu d'origine du monde BB.

**DS-SP-D06 — Rayonnement commercial**

Chaque sponsor peut disposer d'un niveau de rayonnement commercial.

**DS-SP-D07 — Internationalisation**

Le nom, la description et le slogan utilisent le système de traduction existant de BB Data Studio.

**DS-SP-D08 — Mutualisation graphique**

Le logo utilise le futur référentiel graphique prévu par DS-IMG01, sans créer un système de stockage d'images indépendant.

**DS-SP-D09 — Préservation de l'existant**

Les sponsors, objectifs, paliers et récompenses existants doivent être conservés.

**DS-SP-D10 — Séparation des responsabilités**

La fiche sponsor décrit son identité. Elle ne porte pas directement les règles de fonctionnement des futurs contrats commerciaux.

## 4. Données de la fiche sponsor

| Propriété | Exigence | Description |
|---|---|---|
| Identifiant | Obligatoire | Identifiant stable et unique |
| Nom | Obligatoire | Nom commercial traduit |
| Description | Facultative | Présentation du sponsor |
| Slogan | Facultatif | Signature commerciale |
| Logo | Facultatif pendant le spike | Ressource graphique associée |
| Ville ou lieu d'origine | Facultatif | Référence géographique |
| Rayonnement commercial | Facultatif pendant le spike | Portée géographique indicative |

Un sponsor existant peut rester incomplet sans perdre ses associations métier.

Les données manquantes doivent être identifiables depuis l'administration. Seuls l'identifiant et le nom sont obligatoires ; l'absence de propriétés facultatives est signalée sans bloquer la sauvegarde. Aucun statut de complétude lié à une classification.

## 5. Classification économique — hors périmètre en V2

La proposition SP01 (20 secteurs et 120 sous-secteurs candidats) est abandonnée pour ce spike. Aucun catalogue à créer ni données à initialiser. Une éventuelle réintroduction nécessiterait un nouveau cadrage justifié par une mécanique de jeu.

## 6. Rayonnement commercial

Cinq niveaux sont proposés :

| Niveau | Portée indicative |
|---|---|
| Local | Une ville ou un lieu |
| Territorial | Un territoire |
| Régional | Plusieurs territoires |
| Interrégional | Plusieurs régions |
| Mondial | Ensemble du monde BB |

Le rayonnement est une information descriptive pendant le spike.

Il ne détermine pas automatiquement la disponibilité des contrats ni la présence effective des sponsors dans les villes.

Les règles commerciales correspondantes seront définies ultérieurement.

## 7. Gestion administrative

Le concepteur doit pouvoir :

- Créer un sponsor.
- Modifier son identité commerciale.
- Associer une ressource graphique.
- Prévisualiser son logo.
- Renseigner ses traductions.
- Associer une ville ou un lieu d'origine.
- Définir son rayonnement.
- Rechercher et filtrer les sponsors sans classification économique (notamment par rayonnement et informations manquantes).
- Consulter les objectifs associés.
- Identifier les fiches incomplètes.
- Dupliquer une fiche sans dupliquer automatiquement ses objectifs.
- Importer et exporter les données par CSV.

Les suppressions doivent respecter les dépendances existantes.

## 8. Exploitation future dans les interfaces joueur

Les informations du sponsor pourront être exploitées dans :

- Les fiches de présentation des sponsors.
- Les offres de sponsoring.
- Les objectifs sportifs.
- Les notifications.
- Les récompenses.
- Les boutiques.
- Les panneaux publicitaires des stades.
- Les maillots des équipes.
- La World Map.

Le présent cadrage ne demande pas l'implémentation de ces interfaces.

## 9. Compatibilité avec l'existant

L'évolution doit préserver :

- Les identifiants des sponsors existants.
- Les noms et traductions.
- Les associations entre sponsors et objectifs.
- Les paliers et récompenses.
- Les données PostgreSQL locales.
- Le fonctionnement du laboratoire Data Studio.
- Les mécanismes de simulation.
- Les fonctionnalités CSV.
- Les Labs historiques.

Aucune donnée commerciale manquante ne doit être inventée lors de la migration.

## 10. Hors périmètre

Ne sont pas demandés à ce stade :

- Classification économique structurée (secteurs et sous-secteurs).
- Moteur de gestion des contrats commerciaux.
- Négociation automatique des contrats.
- Conditions d'accessibilité selon la popularité.
- Exclusivité commerciale.
- Affinités et restrictions raciales.
- Budgets des sponsors.
- Relations concurrentielles.
- Rémunérations périodiques.
- Renouvellement et rupture de contrats.
- Implantation automatique des commerces.
- Gestion des produits commercialisés.
- Simulation de l'économie mondiale.
- Génération automatique des logos.
- Affichage effectif dans le moteur de match.

Ces fonctionnalités pourront faire l'objet de cadrages distincts si un besoin de jeu les justifie.

## 11. Critères d'acceptation

| ID | Critère |
|---|---|
| CA01 | Créer une fiche sponsor enrichie. |
| CA02 | Modifier son identité sans changer son identifiant. |
| CA03 | Renseigner une description et un slogan traduits. |
| CA04 | Associer et prévisualiser un logo. |
| CA05 | Annulé en V2 — sélection du secteur principal. |
| CA06 | Annulé en V2 — association des sous-secteurs. |
| CA07 | Associer une référence géographique existante. |
| CA08 | Renseigner le rayonnement commercial. |
| CA09 | Rechercher et filtrer les sponsors sans classification. |
| CA10 | Identifier les informations manquantes sans exigence de classification. |
| CA11 | Consulter les objectifs associés. |
| CA12 | Protéger les associations existantes. |
| CA13 | Conserver les données après redémarrage. |
| CA14 | Importer et exporter les données par CSV sans colonnes de classification, en préservant la compatibilité historique. |
| CA15 | Préserver les anciens sponsors sans perte de données. |
| CA16 | Préserver le fonctionnement de Data Studio et des Labs historiques. |

14 critères actifs ; CA05 et CA06 conservés uniquement pour la traçabilité, non applicables et non comptés comme réussis.

## 12. Transmission

**Winston — Architecte**

- Examiner le modèle actuel des sponsors.
- Définir le modèle de données minimal.
- Examiner la réutilisation du référentiel graphique DS-IMG01.
- Définir le référencement géographique compatible avec BB World Map.
- Préparer la migration des données existantes.
- Préserver la séparation entre identité commerciale et contrats.

**Amelia — Développeur**

Après validation de l'architecture :

- Faire évoluer le référentiel des sponsors.
- Adapter la fiche d'administration.
- Implémenter les associations et contrôles d'intégrité.
- Adapter les traductions et les fonctionnalités CSV.
- Préserver les données existantes.
- Qualifier les quatorze critères d'acceptation actifs (CA05 et CA06 annulés).
- Vérifier l'absence de régression.

Aucun développement ni changement architectural n'est autorisé par le présent cadrage seul.

## Traçabilité de la validation

Le 10 décembre 2026, le porteur du projet a validé intégralement DS-SP01 et les décisions DS-SP-D01 à DS-SP-D10. Seule la sauvegarde documentaire sur la branche dédiée spike/data-studio-sponsors est autorisée, sans développement ni modification de main ou Jira.

Références :
- [Référentiel actuel des sponsors](https://github.com/JeanLamora75/BB/blob/main/admin/data-studio/config/references.json)
- [Cadrage validé DS-IMG01](https://github.com/JeanLamora75/BB/blob/spike/data-studio-images/_bmad-output/planning-artifacts/product/spike-data-studio-images/DS-IMG01-cadrage-fonctionnel.md)
- [Contrat métier DS-FIX01](https://github.com/JeanLamora75/BB/blob/main/docs/data-studio/DS-FIX01-modele-metier.md)

Amendement du 10 décembre 2026 : le porteur du projet valide explicitement l'abandon des secteurs et sous-secteurs et autorise la consolidation documentaire DS-SP02 V2 et les amendements fonctionnels correspondants sur spike/data-studio-sponsors. DS-SP-D04, CA05 et CA06 sont annulés ; CA09, CA10 et CA14 adaptés. SP01-D01 à D15 restent non validées et sont hors périmètre. V1 reste accessible dans l'historique Git. Aucun autre changement fonctionnel, aucun développement, aucune modification de main ou Jira.
