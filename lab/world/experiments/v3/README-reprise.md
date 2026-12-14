# BB V3 — paquet de reprise expérimental

Extraire à la racine du dépôt BB après avoir sélectionné la branche `spike/world-map-ux-v3`. Ne pas envoyer le ZIP extérieur tel quel : conserver le ZIP intérieur `BB-V3-tile-pair-input.zip` intact à son chemin exact. Son ajout déclenche le workflow `.github/workflows/bb-v3-tile-pair.yml` déjà présent.

Les autres fichiers conservent le fond maître HD, son fond recalé antérieur, le masque officiel et la preuve d’assemblage historique (les chemins locaux dans cette preuve sont conservés sans modification). Aucun fichier runtime, géométrie officielle ou workflow existant ne doit être remplacé. Les sous-dossiers R00/master et R00/evidence sont une organisation expérimentale proposée ; le chemin du ZIP pilote est confirmé par le workflow distant.

Le masque original est 1792 × 1344 ; le maître est 2616 × 1962. Le masque pilote est obtenu par redimensionnement nearest-neighbor puis découpe au même repère. Aucun fond ancien du runtime n’est utilisé. Les licences Tile Upscaler restent non qualifiées ; aucune intégration production.
