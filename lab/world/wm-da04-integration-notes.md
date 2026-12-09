# WM-DA04 — Intégration BTN01 / BTN02 dans les écrans du World Map Lab

Cette livraison prépare l’intégration visuelle de `BTN01` et `BTN02` dans le dossier `lab/world/`, en respectant l’arborescence D93 de Winston.

## Fichiers ajoutés

- `lab/world/wm-da04-buttons.css`
- `lab/world/wm-da04-buttons.mjs`
- `lab/world/wm-da04-lab-integration.html`

## Principe d’intégration

1. Charger `wm-da04-buttons.css` après la feuille de style principale du World Map Lab.
2. Charger `wm-da04-buttons.mjs` en module dans `index.html`.
3. Utiliser `BTN01` pour les CTA principaux et `BTN02` pour les commandes secondaires.

## Inclusion minimale

```html
<link rel="stylesheet" href="./wm-da04-buttons.css">
<script type="module" src="./wm-da04-buttons.mjs"></script>
```

## Markup recommandé

```html
<button class="wm-btn" data-wm-btn-skin="primary">Entrer dans la région</button>
<button class="wm-btn" data-wm-btn-skin="secondary">Retour monde</button>
```

## États supportés

- normal
- survol
- pressé
- sélectionné (`data-selected="true"` ou `aria-pressed="true"`)
- désactivé (`disabled`)
- focus (`:focus-visible` via overlay dédié)

## Remarques

- Les PNG restent dans `assets/world/ornaments/`.
- Les libellés sont gérés en HTML, pas intégrés dans les textures.
- L’intégration est livrée comme couche additive pour limiter le risque sur `main` et faciliter le travail sur la branche dédiée.
