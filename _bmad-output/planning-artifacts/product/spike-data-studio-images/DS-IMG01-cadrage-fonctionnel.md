# BB Data Studio — Images d'items

**Référence :** DS-IMG01 — V1  
**Auteur :** John — Product Manager BMAD  
**Projet :** BB  
**Statut :** Validé intégralement par le porteur du projet le 10 décembre 2026  
**Phase :** Spike

## 1. Contexte

BB Data Studio permet actuellement de créer, modifier et tester les objets du jeu, notamment les consommables et les équipements.

Ces objets disposent de propriétés métier, de traductions, de résolutions et d'effets, mais ne disposent pas encore d'une association structurée avec leurs représentations visuelles.

Cette capacité est nécessaire pour alimenter les futures interfaces joueur.

## 2. Objectifs

- Associer une représentation visuelle à chaque objet.
- Centraliser les références aux ressources graphiques.
- Permettre la réutilisation d'une même image par plusieurs objets.
- Prévisualiser les images depuis BB Data Studio.
- Préparer l'exploitation de ces images dans les différents Labs et dans le futur jeu.
- Éviter la duplication inutile des fichiers graphiques.

## 3. Principes fonctionnels

**DS-IMG-D01 — Séparation des données**

Les données métier d'un objet et ses ressources graphiques sont indépendantes.

**DS-IMG-D02 — Référentiel graphique**

Un référentiel dédié permet d'enregistrer et d'identifier les ressources graphiques disponibles.

**DS-IMG-D03 — Réutilisation**

Une même ressource graphique peut être associée à plusieurs objets.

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

## 5. Référentiel des ressources graphiques

Chaque ressource dispose au minimum des informations suivantes :

| Information | Description |
|---|---|
| Identifiant stable | Référence unique de la ressource |
| Libellé | Nom compréhensible par le concepteur |
| Type | Icône ou illustration |
| Emplacement | Référence vers le fichier graphique |
| Aperçu | Prévisualisation de l'image |

Les formats, dimensions, conventions de nommage et modalités de stockage seront définis par Winston en cohérence avec l'architecture existante.

## 6. Évolution de la fiche objet

La fiche objet de BB Data Studio comporte une nouvelle section « Visuels » permettant de :

- Sélectionner une icône dans le référentiel graphique.
- Sélectionner une illustration facultative.
- Prévisualiser les images associées.
- Remplacer une image existante.
- Dissocier une image.
- Identifier une image manquante ou indisponible.

L'association s'effectue à partir d'une référence contrôlée, sans saisie manuelle obligatoire d'un chemin technique.

## 7. Gestion du référentiel

Le concepteur peut :

- Enregistrer la référence d'une image disponible.
- Consulter les images enregistrées.
- Rechercher et filtrer les ressources.
- Prévisualiser une image.
- Modifier ses informations.
- Consulter les objets qui l'utilisent.
- Supprimer une référence lorsqu'elle n'est plus utilisée.

La suppression d'une ressource encore associée à un objet doit être bloquée.

La suppression d'un objet ne doit pas entraîner automatiquement celle de ses ressources graphiques.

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

Les associations graphiques doivent pouvoir être importées et exportées à partir de références stables, sans intégrer les fichiers binaires aux CSV.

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

Le référentiel doit néanmoins pouvoir évoluer ultérieurement vers d'autres familles de contenus : sponsors, événements, équipes, personnages et lieux.

## 11. Critères d'acceptation

| ID | Critère |
|---|---|
| CA01 | Enregistrer une ressource graphique. |
| CA02 | Prévisualiser une ressource. |
| CA03 | Associer une icône à un objet existant. |
| CA04 | Associer une illustration facultative. |
| CA05 | Réutiliser une même image sur plusieurs objets. |
| CA06 | Remplacer une image sans modifier les données métier. |
| CA07 | Afficher une image de remplacement si nécessaire. |
| CA08 | Bloquer la suppression d'une ressource utilisée. |
| CA09 | Conserver les associations après redémarrage. |
| CA10 | Importer et exporter les références graphiques par CSV. |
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

- Implémenter le référentiel graphique.
- Faire évoluer les fiches objets.
- Ajouter les contrôles d'intégrité.
- Implémenter les aperçus et les associations.
- Qualifier les douze critères d'acceptation.
- Vérifier l'absence de régression.

Aucun développement ni changement architectural n'est autorisé par le présent cadrage seul.

## Traçabilité de la validation

Le 10 décembre 2026, le porteur du projet a validé intégralement DS-IMG01 et les décisions DS-IMG-D01 à DS-IMG-D06. Il a autorisé uniquement la sauvegarde documentaire sur une branche dédiée, sans développement ni modification de main ou Jira. La transmission à Winston puis à Amelia interviendra sur demande ultérieure.

Sources de contexte :
- [Configuration des référentiels](https://github.com/JeanLamora75/BB/blob/main/admin/data-studio/config/references.json)
- [Consolidation finale DS-DEV07.4](https://github.com/JeanLamora75/BB/blob/main/docs/data-studio/DS-DEV07.4-consolidation-finale.md)
