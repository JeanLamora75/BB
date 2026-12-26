# Import et export CSV des résultats de résolution

Dans Data Studio, ouvrir Mécaniques → Résolutions et sélectionner la résolution. Pour l'exemple [resolution-taverne.csv](resolution-taverne.csv), utiliser une résolution pondérée vide ou compatible avec les codes du fichier.

1. Exporter les résultats existants pour conserver une copie.
2. Cliquer sur Importer les résultats (CSV), sélectionner le fichier.
3. Vérifier les créations, modifications, erreurs et détails dépliables.
4. Appliquer au brouillon si aucune erreur.
5. Cliquer sur Enregistrer, puis rouvrir la résolution pour vérifier la persistance.

## Format

UTF-8 avec BOM recommandé pour Excel, séparateur point-virgule, guillemets doublés dans les champs entre guillemets. Les champs multilignes sont autorisés. Le code est obligatoire et unique. Les colonnes omises conservent les valeurs existantes. Les résultats absents du fichier ne sont pas supprimés.

| Colonne | Usage |
|---|---|
| code | Code technique du résultat |
| face | Entier pour la méthode dé |
| weight | Poids positif pour la méthode pondérée |
| name_key | Clé de traduction du titre, conserver celle exportée |
| title_fr / title_en | Titres bilingues |
| description_key | Clé de traduction de la description |
| description_fr / description_en | Descriptions bilingues |
| effects | Tableau JSON ordonné de codes, [] pour aucun effet |
| next_resolution_code | Code de résolution secondaire |
| illustration_code | Code illustration |
| narrative_mode | narrative ou silent |
| availability_condition_code | Condition de disponibilité pour un choix |
| automatic_choice | true ou false pour un choix, vide sinon |

Les clés de traduction sont générées si nécessaire. Les traductions existantes non vides ne peuvent pas être effacées par import. Les références nouvelles doivent être disponibles dans le référentiel. Limites : 100 résultats, 2 Mo par fichier. L'exemple ne contient aucun effet afin de ne pas supposer de code présent dans la base.

## Recette locale

Depuis la racine du dépôt :

```powershell
node --check admin/data-studio/editors/resolutions.mjs
node --test admin/data-studio/components/reference-csv.test.mjs
```

Dans le Data Studio, vérifier pour chacune des méthodes fixe, dé, pondérée et choix : export, réimport sans modification, ajout ou mise à jour compatible, conservation des résultats absents, ordre des effets, traductions, illustration, cascade, mode narratif, condition et choix automatique lorsque applicables. Vérifier les erreurs de code dupliqué, référence inconnue et face invalide. Annuler un import, puis appliquer un import sans enregistrer et rouvrir la résolution : les données persistées doivent rester inchangées. Enregistrer un import valide et rouvrir pour vérifier la persistance. Vérifier également l'import/export historique des cascades.

Les tests du composant CSV ne remplacent pas cette recette de l'éditeur et du serveur. Aucun test distant n'est requis.
