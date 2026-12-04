# Lot T01–T10 — export de candidats BB-GFX V2

Validation artistique globale donnée par le porteur le 4 décembre 2026. T09 : référence IA approuvée, puis reconstruction Pillow distincte validée artistiquement par le porteur le 4 décembre 2026. Les dix assemblages publiés ont été recomposés pixel pour pixel depuis le témoin et leurs calques.

Décompresser à la racine d'un clone de la branche `tatouage`, vérifier les collisions et examiner les fichiers avant commit. Ne pas fusionner sur main. Les chemins tattoos/candidates reprennent la convention scars/candidates du dépôt ; cette famille de dossiers est nouvelle. Aucun registre ou catalogue existant n'est écrasé. `inventory.json` est un inventaire local, pas un catalogue nominal validé par le schéma V2.

Les calques sont RGBA 512×512, les masques sont alpha L. Les RGB invisibles ont été neutralisés sans changer le rendu. Les originaux sont archivés dans les preuves. Les images sources fournies sont incluses quand disponibles ; pour les motifs dessinés localement, le calque original est la source conservée. Le script fourni reproduit et contrôle les assemblages, pas le processus artistique d'extraction initial. Les preuves source SC01-B01 ne certifient pas les tatouages.

Qualification restante : gabarit original et calques individuels, catalogue/manifeste nominal V2, compatibilités et carnations (certains calques ont une pigmentation dépendante du témoin), contrôle des 46 règles, vérification distante. Pas de certification complète ni de publication réalisée.

Vérifier depuis la racine : `python scripts/portraits/v2/tattoos/verify_tattoo_export.py` (Pillow requis), puis `sha256sum -c docs/portraits/tattoos/T01-T10-20261204/SHA256SUMS`.

Source : https://github.com/JeanLamora75/BB/actions/runs/47281233711
