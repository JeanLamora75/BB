# NAIN-04D — Qualification exploratoire ciblée

Source : main, commit 1cb457d022e52b747751e3e3ccd429075c706708. Les cinq adaptations coiffures-barbes sont proposées, en attente de validation artistique explicite.

Depuis la racine du dépôt, avec Pillow et NumPy :

```bash
python scripts/portraits/v2/dwarf/nain-04d/verify.py . output/nain-04d scripts/portraits/v2/dwarf/nain-03d
```

Le script reprend la préparation du script NAIN-03D (avant sa boucle de qualification) et les empreintes RGBA historiques. Les 1 080 visages ont été reproduits et 4 320 références avec barbe comparées aux empreintes NAIN-03D. Les cinq adaptations ont été testées dans tous les 1 080 contextes chacune : 5 400 paires avant/après, 10 800 rendus. Les 127 associations non ciblées (137 160 contextes) suivent le chemin nominal sans nouvelle règle et n'ont pas été rendues individuellement dans cette passe.

Vérifications : alpha final conservé, changement limité au support de l'adaptation, protection des cheveux et de la barbe, préservation des couleurs RGB du calque adapté, empreintes des ressources contrôlées inchangées. Les comparatifs couvrent 15 paires représentatives, non une revue visuelle exhaustive. Entrée autoréférente du registre NAIN-02H exclue, comme dans NAIN-03D. Aucune homologation V2 ni publication distante.
