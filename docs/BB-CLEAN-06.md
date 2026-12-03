# CLEAN-06 — Consolidation graphique

Statut : qualification ouverte. Base CLEAN-05 d9dc04f427d6947d61b590a28dfa59795e26610e ; référence graphique 41e5d89d67a091d599f5b05fdc5e7394120630c3.

- Arbre assets identique : bb17ee15d0f5103ee9820297614b40750cdce9c8. Aucun asset supprimé.
- Tous les scripts graphiques communs ont des empreintes Git identiques ; les scripts historiques exclus ne sont pas réimportés sans preuve de nécessité. V1 conservé pour compatibilité, V2 cible de production.
- Dépendances déclarées : jsonschema 4.25.1 et Pillow 11.3.0. Python 3.12 en CI. Ne pas supprimer de dépendance sans test.
- CI de qualification dérivée de BB21 acceptance, restreinte à chore/bb-clean, lecture seule. Suite V2, V1, géométrie, régression P06, SC01 quatre variantes, matrices, archive et restauration de migration. Artefacts hors arbre Git.
- Les workflows historiques de publication contiennent des références explicites à la branche historique et ne sont pas réactivés tels quels. La reprise et la publication nominale sur BB-CLEAN restent à qualifier séparément.
- Aucun résultat de test nouveau revendiqué avant achèvement CI. Validation artistique humaine et certification exhaustive des anciennes expérimentations hors périmètre.
