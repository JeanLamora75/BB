# NAIN-05 / NAIN-06 — transfert minimal pour le spike

Base : main ecf3211086392974b1ed693311fb6c52ed882229. Décompresser à la racine du dépôt.

- NAIN-05 : 388 colorations validées artistiquement ; palettes et primitives existantes dans le dépôt.
- NAIN-06 : C00 originale, C01–C05 candidates ; 30 harmonisations bouche–carnation validées, 10 corrections cutanées de pilosité validées.
- Utiliser les masques `*-recolor-nain06d.png` pour les dix assets concernés en priorité sur les versions antérieures ; conserver les protections métalliques existantes. Les autres masques capillaires restent ceux de NAIN-05 (H04 est désormais remplacé par sa version nain06d).
- La dernière recette des carnations et des lèvres est dans `nain-06d/lip-reference/produce.py`, exploitée par `nain-06d/verify.py`. Les résidus cutanés et l'exclusion chromatique sont dans `nain-06d-residual/` et `nain-06d-chromatic/`. Les scripts historiques et leurs README sont conservés sans réécriture ; leurs statuts candidats historiques ne remplacent pas les validations ci-dessus.
- Les deux CSV de référence nécessaires aux scripts sont conservés. Les autres CSV, audits et planches intermédiaires ne sont pas inclus. Les anciens registres de lots sont remplacés dans ce transfert par le registre unique ci-dessous (aucun fichier préexistant sur main n'est remplacé).
- Ceci est un transfert de ressources pour intégration, pas un catalogue exécutable V2 homologué. Les scripts historiques de qualification ne constituent pas une API de production. Aucune nouvelle qualification exhaustive n'a été exécutée pour ce ZIP.
