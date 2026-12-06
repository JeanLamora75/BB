# Nains masculins — lot facial de reprise

Validation artistique : 23 calques, 12 adaptations yeux–nez, 21 adaptations yeux–sourcils et 36 positions finales nez–bouche (validées le 5 décembre 2026, aucune remarque).

Ce lot est sauvegardé dans les répertoires propres à dwarf. Il ne contient ni modification du moteur, ni catalogue officiel, ni modification du registre. Les masques sont les supports alpha existants ; les masques sémantiques requis par les contrats V2 restent à qualifier. Le gabarit natif RGB est conservé octet pour octet ; le gabarit RGBA 512 est le dérivé utilisé pour les compositions.

Depuis la racine du dépôt :

```sh
python -m pip install -r scripts/portraits/v2/dwarf/face-v1/requirements.txt
python scripts/portraits/v2/dwarf/face-v1/verify_and_render.py
```

Option `--output chemin-neuf` pour exporter les 1080 PNG. Script Pillow local, pas la CLI officielle V2. Les scripts historiques sont archivés tels quels pour traçabilité ; ils supposent l'ancien environnement et ne sont pas directement exécutables depuis cette arborescence. Ne pas les lancer pour écraser les ressources validées.

Le JSON face-v1.json conserve les 96 entrées de tables (dont 69 adaptations non neutres) et les 1080 empreintes RGBA attendues.
