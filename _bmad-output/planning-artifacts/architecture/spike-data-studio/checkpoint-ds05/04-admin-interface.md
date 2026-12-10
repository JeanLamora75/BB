# BB Data Studio — 04 | Interface d'administration

## Organisation
Navigation latérale : Référentiels, Mécaniques, Localisation, Laboratoire. Interface de bureau sobre, distincte de la direction artistique du jeu. Tableau de bord simple facultatif. Aucun écran pixel-perfect ni framework imposé.

## DS01 — Gestionnaire générique
Une configuration par référentiel autorisé décrit les champs visibles, types, libellés, contraintes de saisie et relations. Elle réside dans les fichiers du projet. Le backend conserve une liste explicite des opérations autorisées ; la configuration ne donne pas accès à du SQL libre.

Tableau avec recherche, filtres, tris ; fiche de création/modification, duplication simple (nouveau code, références conservées, état initial inactif si applicable), activation/désactivation si le domaine le permet, confirmation de suppression et blocage en présence de dépendances. Les identifiants sont stables. Types initiaux : texte, nombre, pourcentage, booléen, choix, relation simple ou multiple, texte long. Les champs varient selon le référentiel ; pas de constructeur universel d'applications.

## DS02 — Relations et CSV
Sélecteurs par libellé et code ; affichage des dépendances depuis la fiche. Pour N:M, les associations sont gérées sans exposition de la table de jointure. Avertissement si une modification affecte plusieurs contenus ; possibilité de dupliquer simplement plutôt que modifier l'original.

Parcours : télécharger un modèle ou exporter toutes les lignes / lignes filtrées, modifier facultativement dans Excel, charger un CSV, contrôler, prévisualiser ajouts/modifications/inchangés/erreurs, confirmer. Un seul référentiel par import. Codes stables pour résoudre les relations. Les lignes absentes ne sont pas supprimées. Les erreurs bloquantes empêchent l'import entier ; une association existante ne doit pas être dupliquée. Les traductions manquantes sont signalées. Les contrôles sont rejoués à la confirmation. Gestion correcte des guillemets, séparateurs internes et retours à la ligne par un parseur CSV ; conventions initiales détaillées dans 03.

## DS03 — Éditeurs de mécaniques
| Éditeur | Saisie minimale | Test |
|---|---|---|
| Effets | Type, cible, valeur, durée selon le type ; sélection des références métier | Avant/après sur état fictif |
| Résolutions | Dé numérique, tirage pondéré ou résultat fixe ; liste de résultats et effets associés | Résultat forcé ou aléatoire |
| Événements | Déclencheur, cible, conditions simples, probabilité, résolution, carence si nécessaire | Éligibilité, survenance, résultat et conséquences |
| Objectifs | Sponsor facultatif, métrique, périmètre, paliers, effets de récompense, meilleur palier ou cumul | Progression fictive puis règlement |

Le concepteur configure les comportements existants sans saisir de JSON brut. Les objets et autres référentiels restent dans le gestionnaire générique avec les références nécessaires. Les comportements minimaux pour les quatre cas sont modification de caractéristique, modification de santé, monnaie, réputation et durée d'effet. Les autres comportements envisagés (attribution d'objet ou de compétence, etc.) ne sont pas des obligations de réalisation initiale. Un résultat sans effet est possible ; plusieurs effets peuvent être associés. La résolution fixe et les tirages pondérés font partie de la conception DS03, mais les quatre cas DS05 ne les qualifient pas exhaustivement.

## DS04 — Localisation
Fichiers UTF-8 par langue et domaine (exemple logique : locales/fr/items.json, locales/en/items.json). Clé stable dans la donnée métier ; noms et descriptions traduits dans les fichiers. Structure JSON imbriquée proposée ; clés CSV à plat pour les échanges. Pas de table de traduction. Deux langues de test FR/EN ; cible 10–12 sans liste définitive.

Éditeur commun accessible depuis les fiches et depuis la rubrique Localisation : recherche par clé ou texte, filtre par domaine et langue, manques, édition, aperçu, couverture calculée à partir des fichiers. Variables dynamiques et pluriels via un formateur standard à choisir. Repli proposé : langue demandée → français → clé technique pendant le spike. Les règles de jeu ne changent pas avec la langue. Interfaces extensibles et polices adaptées ; éviter les textes incrustés dans les textures si possible.

Import/export CSV des traductions : colonnes key, fr, en, etc. Cellule vide = ne pas écraser la traduction existante ; suppression explicite seulement. Refuser JSON invalide, clés dupliquées et incohérences de paramètres requis ; signaler les manques. Le backend valide avant remplacement des fichiers ; stockage persistant indispensable. Ne pas prétendre qu'une transaction SQL couvre aussi les fichiers : pour le spike, enregistrer les données métier et traductions séparément, signaler un éventuel échec et permettre de le corriger. Cette modalité technique est une proposition de consolidation, à confirmer.

## Laboratoire
État de test commun, actions manuelles, jets forcés ou aléatoires, trace lisible, réinitialisation. Aucun effet sur les référentiels ou sur un vrai compte joueur. Les résultats forcés ne sont jamais accessibles dans un futur parcours joueur réel.

Références : https://www.postgresql.org/docs/current/sql-insert.html ; https://www.i18next.com/principles/namespaces ; https://unicode-org.github.io/icu/userguide/format_parse/messages/
