# BB-GFX V2 — Registre des composants

Le module `registry.py` charge et valide `registry.json` (AC-24). Il ne modifie
aucun code ni artefact V1 et ne lance **aucune** composition d'image.

## Utilisation

Depuis la racine du dépôt, avec Python >= 3.10 (sans `uv`) :

```bash
python -m unittest discover -s scripts/portraits/v2/tests -p 'test_*.py' -v
```

```python
from scripts.portraits.v2.registry import load_registry, load_registry_data

registry = load_registry()
category = registry.get("tattoo")
category.validate_count(1)
```

Pour ajouter une catégorie, ajouter un objet à `categories` dans une **copie**
du registre JSON, avec un `categoryId` unique, une famille déclarée, les slots,
ancres, masques, rôles couleur, profils, politique de visibilité et multiplicité.
Choisir `compositionStrategy` parmi les stratégies déjà autorisées :
`standard-overlay`, `skin-overlay`, `facial-hair`, `adaptive-eyebrows`,
`equipment`, `anchored-overlay`, `palette-transform`.
Aucun changement Python n'est nécessaire pour enregistrer la catégorie.
Une stratégie inconnue produit `RegistryError` ; aucun plugin n'est chargé.

`multiplicity.min` et `max` définissent le nombre d'instances sélectionnables
pour une catégorie (`max: null` signifie sans maximum). Les deux catégories
`hair-front` / `hair-back` sont déclarées `linked-pair`.

## Limites explicites

Le registre **déclare** des métadonnées ; il ne valide pas encore les ressources
PNG, la disponibilité des profils, l'appariement des cheveux, ni les relations
entre gabarits et composants. Ces vérifications appartiennent aux étapes V2
ultérieures. Les listes de masques vides n'affirment pas qu'un masque est
facultatif dans un assemblage réel. Les identifiants de profils sont des
références déclaratives, pas des profils déjà résolus ou certifiés.
