# Sauvegarde artistique Nains masculins — pilosité

12 coiffures et 11 barbes complètes (moustaches intégrées), versions sélectionnées selon les validations de la conversation. Les PNG originaux des archives retenues sont copiés sans réencodage. Le fichier inventory.json documente leur provenance et leurs empreintes. Les sources historiques et les rendus de revue sont conservés sous sources/pilosite-v1 ; certaines sources proviennent d'une étape antérieure du même asset. Les scripts historiques sont conservés pour traçabilité et peuvent nécessiter les chemins de leur environnement d'origine.

Depuis la racine du dépôt, après installation des dépendances du lot facial :

```sh
python scripts/portraits/v2/dwarf/face-v1/verify_and_render.py
python scripts/portraits/v2/dwarf/pilosite-v1/verify_and_render.py
```

Option --output pour exporter des compositions dans un dossier neuf. Les 11 barbes sont reproduites sur leurs témoins archivés, pixel pour pixel. Les coiffures sont composées sur le gabarit nu ; leurs rendus historiques sont conservés mais leurs témoins exacts ne sont pas identifiés dans les archives sélectionnées, donc leur reproduction pixel à pixel n'est pas certifiée. Les 46 supports alpha correspondent aux calques. Les 14 masques candidats de recoloration/protection métal existants sont archivés sans homologation ; les masques sémantiques manquants (notamment recoloration des cheveux, iris, bouche et barbes restantes) ne sont pas inventés. Le masque anatomique des oreilles reste candidat.

Sauvegarde uniquement : pas de catalogue officiel V2, pas de changement de registre, de moteur, de workflow ou d'autres espèces. Qualification des compatibilités et homologation normative à effectuer après réception sur main. Les noms de familles hair et facial-hair suivent les dossiers existants sur main ; les sous-dossiers de sauvegarde sont propres au lot nain.
