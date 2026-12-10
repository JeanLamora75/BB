# BB Data Studio — Images d'items

**Référence :** DS-IMG01 — V2 (amendement ciblé de V1)  
**Auteur V1 :** John — Product Manager BMAD  
**Consolidation V2 :** Winston — Architecte BMAD, sur décision du porteur du projet  
**Projet :** BB  
**Statut :** V1 validée le 10 décembre 2026 ; référencement direct des fichiers validé le même jour. Les autres exigences sont conservées sous réserve des amendements ci-dessous.  
**Phase :** Spike

## 1. Contexte

BB Data Studio permet actuellement de créer, modifier et tester les objets du jeu, notamment les consommables et les équipements.

Ces objets disposent de propriétés métier, de traductions, de résolutions et d'effets, mais ne disposent pas encore d'une association structurée avec leurs représentations visuelles.

Cette capacité est nécessaire pour alimenter les futures interfaces joueur.

## 2. Objectifs

- Associer une représentation visuelle à chaque objet.
- Référencer directement les noms de fichiers dans les fiches métier, sans catalogue SQL.
- Permettre la réutilisation d'une même image par plusieurs objets.
- Prévisualiser les images depuis BB Data Studio.
- Préparer l'exploitation de ces images dans les différents Labs et dans le futur jeu.
- Éviter la duplication inutile des fichiers graphiques.

## 3. Principes fonctionnels

**DS-IMG-D01 — Séparation des données**

Les données métier d'un objet et ses ressources graphiques sont indépendantes.

**DS-IMG-D02 — Référencement direct (amendé V2)**

Les répertoires assets/items/ et assets/sponsors/ constituent la source des fichiers disponibles. Les tables métier conservent uniquement les noms de fichiers facultatifs. Aucun catalogue graphique administré ou table intermédiaire.

**DS-IMG-D03 — Réutilisation**

Un même fichier dans le répertoire de sa famille peut être associé à plusieurs objets ou plusieurs sponsors. Aucun besoin de mutualisation physique inter-familles n'est imposé.

**DS-IMG-D04 — Stockage**

Les images sont conservées sous forme de fichiers, indépendamment de la base de données métier.

**DS-IMG-D05 — Production graphique**

La création et la retouche des images sont réalisées en dehors de BB Data Studio.

**DS-IMG-D06 — Indépendance métier**

La modification d'une image ne doit avoir aucune incidence sur les caractéristiques, les effets, les prix, les stocks ou les règles d'utilisation des objets.

## 4. Types de représentations visuelles

| Type | Usage | Exigence |
|---|---|---|
| Icône | Inventaire, boutique, récompenses, listes | Obligatoire pour un objet visuellement complet |
| Illustration | Fiche détaillée, présentation, acquisition | Facultative |
| Image de remplacement | Ressource absente ou non renseignée | Obligatoire au niveau du système |

Un objet peut être créé et testé sans image pendant sa conception. Son absence d'icône doit toutefois être signalée.

Lorsque l'illustration détaillée est absente, l'interface peut utiliser l'icône principale.

## 5. Fichiers graphiques (amendé V2)

Le concepteur dépose les images préparées hors Data Studio dans assets/items/ ou assets/sponsors/. Le nom du fichier est la référence ; le répertoire est déterminé par la famille. Aucun identifiant graphique, libellé séparé, type enregistré ou catalogue SQL. Data Studio liste les fichiers disponibles et permet leur aperçu. Les conventions techniques sont définies dans DS-IMG02 V2. Le logo sponsor est facultatif conformément à DS-SP01/DS-SP02.

## 6. Évolution de la fiche objet

La fiche objet de BB Data Studio comporte une nouvelle section « Visuels » permettant de :

- Sélectionner une icône parmi les fichiers du répertoire items.
- Sélectionner une illustration facultative.
- Prévisualiser les images associées.
- Remplacer une image existante.
- Dissocier une image.
- Identifier une image manquante ou indisponible.

L'association s'effectue par sélection d'un nom de fichier contrôlé, sans chemin technique. La fiche sponsor fonctionne de même pour son logo.

## 7. Sélection et intégrité des fichiers (amendé V2)

Le concepteur peut consulter, rechercher, sélectionner et prévisualiser les fichiers disponibles depuis les fiches métier. Il peut changer ou dissocier une référence. Aucun CRUD autonome de ressources, upload, renommage ou suppression physique dans Data Studio. Un fichier supprimé ou renommé manuellement hors application ne peut être protégé par PostgreSQL : les références concernées sont signalées indisponibles, conservées et remplacées visuellement par un fallback, sans bloquer le métier. Supprimer un item ou sponsor ne supprime aucun fichier. Les consommateurs d'un fichier peuvent être retrouvés par les champs métier si nécessaire, sans registre supplémentaire.

## 8. Exploitation dans les interfaces joueur

Les ressources doivent pouvoir être utilisées notamment dans :

- L'inventaire.
- Les boutiques.
- Les fiches détaillées des objets.
- Les équipements des personnages.
- Les récompenses.
- Les notifications d'acquisition.
- Les interfaces de consommation.
- Les interfaces de gacha.

La présentation graphique, les cadres de rareté, les quantités, les prix et les autres éléments d'interface restent indépendants de l'image de l'objet.

## 9. Compatibilité avec l'existant

L'évolution doit préserver :

- Les objets déjà créés.
- Les identifiants existants.
- Les mécanismes de consommation et d'équipement.
- Les résolutions et les effets.
- Les traductions.
- Les données locales.
- Le fonctionnement des Labs historiques.
- Les fonctionnalités d'import et d'export CSV.

Les associations graphiques doivent pouvoir être importées et exportées par noms de fichiers dans les CSV métier, sans fichier binaire ni CSV graphique autonome. Les anciens CSV doivent préserver les champs graphiques absents de l'en-tête.

## 10. Hors périmètre du spike

Ne sont pas demandés à ce stade :

- Génération automatique d'images.
- Retouche graphique.
- Gestion avancée des versions.
- Bibliothèque de droits et licences.
- Hébergement distant des images.
- CDN.
- Production automatique de déclinaisons graphiques.
- Gestion des animations.
- Workflow de validation artistique.
- Gestionnaire universel de médias.

La convention de référencement pourra être réutilisée ultérieurement pour d'autres familles si un besoin est validé, sans refonte des catalogues spécialisés existants.

## 11. Critères d'acceptation

| ID | Critère |
|---|---|
| CA01 | Détecter un fichier valide déposé dans le répertoire prévu et enregistrer son nom dans une fiche métier. (Amendé V2) |
| CA02 | Prévisualiser une ressource. |
| CA03 | Associer une icône à un objet existant. |
| CA04 | Associer une illustration facultative. |
| CA05 | Réutiliser une même image sur plusieurs objets. |
| CA06 | Remplacer une image sans modifier les données métier. |
| CA07 | Afficher une image de remplacement si nécessaire. |
| CA08 | Ne permettre aucune suppression physique depuis Data Studio ; détecter et signaler un fichier utilisé devenu absent après suppression externe, conserver les références et le fonctionnement métier. (Amendé V2) |
| CA09 | Conserver les associations après redémarrage. |
| CA10 | Importer et exporter les noms de fichiers dans les CSV métier, sans catalogue autonome. (Amendé V2) |
| CA11 | Préserver le fonctionnement des objets existants. |
| CA12 | Préserver le fonctionnement des Labs historiques. |

## 12. Transmission

**Winston — Architecte**

- Examiner l'organisation actuelle des ressources graphiques.
- Définir le modèle de données minimal.
- Définir les conventions de stockage et de référencement.
- Préparer l'évolution de la base existante.
- Définir les modalités d'exploitation des images par les Labs.

**Amelia — Développeur**

Après validation de l'architecture :

- Implémenter la lecture contrôlée des répertoires et le référencement direct des noms de fichiers.
- Faire évoluer les fiches objets.
- Ajouter les contrôles d'intégrité.
- Implémenter les aperçus et les associations.
- Qualifier les douze critères d'acceptation.
- Vérifier l'absence de régression.

Aucun développement ni changement architectural n'est autorisé par le présent cadrage seul.

## Traçabilité de la validation

Le 10 décembre 2026, le porteur du projet a validé intégralement DS-IMG01 et les décisions DS-IMG-D01 à DS-IMG-D06. Il a autorisé uniquement la sauvegarde documentaire sur une branche dédiée, sans développement ni modification de main ou Jira. Amendement du 10 décembre 2026 : le porteur valide explicitement le stockage direct des noms de fichiers dans items et sponsors et les répertoires assets/items/ et assets/sponsors/. DS-IMG-D02 et CA01/CA08/CA10 sont adaptés ; les 12 CA restent actifs. V1 conservée dans l'historique Git. Aucun développement ni modification main/Jira ; réalisation soumise à autorisation distincte.

Sources de contexte :
- [Configuration des référentiels](https://github.com/JeanLamora75/BB/blob/main/admin/data-studio/config/references.json)
- [Consolidation finale DS-DEV07.4](https://github.com/JeanLamora75/BB/blob/main/docs/data-studio/DS-DEV07.4-consolidation-finale.md)
