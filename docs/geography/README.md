# BB — Registre géographique (spike)

Source unique : carte Warhammer fournie par BB, fichier SHDMotWOW (1).pdf, page 1. Le PDF et son image intégrale ne sont pas inclus dans le dépôt.

## Registre
`localities.csv` (UTF-8) : une entrée par localité ou site nommé ; continent, pays/région, subdivision, nom original, type, secteur source et statut.
- 737 entrées provisoires : 658 reprises du relevé antérieur (non revérifiées dans cette étape), 79 lues sur trois extraits supplémentaires.
- Les types non établis restent à préciser ; les types déduits des mots du nom et les rattachements géographiques restent indicatifs.
- Les motifs de secteur (*), plutôt que des fichiers précis, signalent les références approximatives à affiner.
- Les sites tribaux, souterrains et ruines sont distingués des localités bâties. Ne pas traiter chaque entrée comme une ville.
- Exhaustivité, orthographe, doublons entre régions et frontières : non validés.

## Extraits
Importer le ZIP BB-geography-reference.zip à la racine de cette branche. Il contient 88 JPEG de travail sous `docs/geography/reference/old-world/`, regroupés en albion, empire, norsca, western-old-world et eastern-old-world. Les préfixes des fichiers sont des noms de secteurs de découpe, non des frontières. Certains secteurs orientaux dépassent le Vieux Monde strict. Les coordonnées du nom de fichier correspondent à l'origine de découpe prévue dans la grille de travail. Des extraits contigus peuvent se chevaucher ou être partiels. Le ZIP n'est pas encore publié sur GitHub : le connecteur ne permet pas de transférer directement les fichiers binaires locaux sans encodage.

## Suite
Poursuivre les Principautés Frontalières, les royaumes nains, Athel Loren, les Terres Arides, le Pays des Trolls, la Norsca et le Kislev ; vérifier ensuite les secteurs déjà relevés. Aucun ajout issu du web. Ne pas fusionner sur main sans autorisation.
