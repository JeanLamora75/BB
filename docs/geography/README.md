# BB — Registre géographique (spike)

Source unique : carte Warhammer fournie par BB, fichier SHDMotWOW (1).pdf, page 1. Le PDF et son image intégrale ne sont pas inclus dans le dépôt.

## Registre
`localities.csv` (UTF-8) : une entrée par localité ou site nommé ; continent, pays/région, subdivision, nom original, type, secteur source et statut.
- 1 046 entrées provisoires : 1 038 avant le huitième complément et 8 ajouts. Les entrées antérieures ne sont pas toutes revérifiées.
- Les types non établis restent à préciser ; les types déduits des mots du nom et les rattachements géographiques restent indicatifs.
- Les motifs de secteur (*), plutôt que des fichiers précis, signalent les références approximatives à affiner.
- Les sites tribaux, souterrains et ruines sont distingués des localités bâties. Ne pas traiter chaque entrée comme une ville.
- Exhaustivité, orthographe, doublons entre régions et frontières : non validés.

## Extraits
Importer le ZIP BB-geography-reference.zip à la racine de cette branche. Il contient 88 JPEG de travail sous `docs/geography/reference/old-world/`, regroupés en albion, empire, norsca, western-old-world et eastern-old-world. Les préfixes des fichiers sont des noms de secteurs de découpe, non des frontières. Certains secteurs orientaux dépassent le Vieux Monde strict. Les coordonnées du nom de fichier correspondent à l'origine de découpe prévue dans la grille de travail. Des extraits contigus peuvent se chevaucher ou être partiels. Le ZIP n'est pas encore publié sur GitHub : le connecteur ne permet pas de transférer directement les fichiers binaires locaux sans encodage.

## Suite
Poursuivre les Principautés Frontalières, les royaumes nains, Athel Loren, les Terres Arides, le Pays des Trolls, la Norsca et le Kislev ; vérifier ensuite les secteurs déjà relevés. Aucun ajout issu du web. Ne pas fusionner sur main sans autorisation.

## Complément 02
111 entrées ajoutées à partir des extraits de la carte : Principautés Frontalières (10), montagnes (19), Terres Arides (15), Pays des Trolls (16), Norsca (11), Kislev (5), Empire (35). Un nom déjà enregistré a été écarté ; les variantes orthographiques (dont Brovsk/Brovska) restent à rapprocher. Des tribus portant le même nom figurent à plusieurs emplacements distincts sur la carte ; ne pas les assimiler automatiquement à une ville ni les fusionner entre territoires. Les rattachements restent indicatifs.

Le complément `BB-geography-reference-complement-02.zip` contient cinq nouveaux JPEG sous `docs/geography/reference/old-world/central-old-world/` (93 extraits préparés cumulés). À importer sur cette branche avec le premier ZIP si nécessaire ; transfert binaire non effectué par le connecteur. La couverture n'est pas exhaustive : compléter les espaces intercalaires restants, la Norsca et le Kislev notamment.

## Complément 03
62 entrées ajoutées à partir de onze extraits JPEG existants : Norsca (51), Kislev (5), montagnes du Bord du Monde (5), Pays des Trolls (1). Les libellés, types et rattachements restent provisoires ; les sites nains sont identifiés par le symbole d'enclume. Les secteurs situés à l'est des montagnes, dans les Terres Sombres, sont exclus de ce complément. Aucune nouvelle découpe nécessaire pour cette étape (93 images préparées cumulées, transfert binaire toujours non vérifié). Poursuivre les secteurs intercalaires, les Terres Arides et Athel Loren, puis vérifier les transcriptions antérieures.

## Complément 04
43 ajouts : Athel Loren (9), Bretonnie (6), montagnes (16), Empire (9), Estalie (2), Terres Arides (1). Les sites naturels nommés sont explicitement distingués des localités bâties. Fusion de Brovsk/Brovska (lecture Brovska sur la carte), trois graphies précisées (Dreiflussen, Khazid Hafak, Sanglac Castle) et références de Rusty Daggaz et Floating Village actualisées. Total : 952 entrées. Deux nouveaux extraits natifs de 2200 × 1700 pixels, `south_13000_15200.jpg` (remplace pour la lecture `central_13000_15200.jpg`, partiellement gris) et `south_15100_15200.jpg`, ont été inspectés et sont dans `BB-geography-reference-complement-04.zip` sous `docs/geography/reference/old-world/central-old-world/`. 95 images préparées cumulées, dont une ancienne découpe à remplacer pour l'exploitation. Transfert binaire sur GitHub non effectué ni vérifié. Couverture et rattachements encore provisoires ; ne pas assimiler le total à un nombre de villes. Poursuivre la vérification des secteurs et des entrées anciennes, notamment les limites méridionales et les libellés de Kislev et de Norsca.

## Complément 05
10 entrées ajoutées à la bordure méridionale : Terres Arides (5), montagnes (5). Contrôle des homonymes Blue Face et Crooked Moon : deux symboles distincts sur leurs extraits respectifs, conservés. Broken Tooth : deux implantations distinctes dans les Terres Arides, désormais distinguées ; une troisième implantation à l'est des montagnes, dans les Terres Sombres, non incluse. Certains nouveaux sites se trouvent à la limite du périmètre continental ; leur rattachement est explicitement provisoire. Khemri, Numas et Cripple Peak - Nagashizzar ont été observés mais ne sont pas intégrés à ce complément du Vieux Monde, pour éviter d'étendre silencieusement le périmètre.

Six nouveaux extraits natifs de 2200 × 1700 pixels sont livrés dans `BB-geography-reference-complement-05.zip` sous `docs/geography/reference/old-world/southern-boundary/` (101 JPEG préparés cumulés selon les archives ; transfert GitHub non vérifié). Les découpes anciennes tronquées restent à contrôler. Les sites naturels sont distincts des villes et localités bâties. Total : 962 entrées provisoires, sans prétention d'exhaustivité.

## Complément 06
22 nouvelles entrées (Empire 13, Kislev 6, montagnes 2, Pays Perdu 1), 202 lignes anciennes reprises avec type et référence précise d'extrait, deux graphies corrigées (Vinteerholm, Novehozny). Les 7 localités bâties ou fortifiées d'Albion ont été revues sur les deux extraits natifs. Les contrôles portent sur le libellé et le symbole visible, non sur la frontière politique ni le rang exact de ville/village. 452 lignes conservent le type générique « Localité (type à préciser) ». Les nouveaux relevés et rattachements restent provisoires. Réutilisation des JPEG existants ; aucune nouvelle archive. Total : 984 entrées. Poursuivre la relecture des secteurs restants et vérifier le transfert des images.

## Complément 07
54 ajouts (Empire 48, montagnes 2, Pays Perdu 1, Principautés Frontalières 3). Relecture de 239 lignes dans huit extraits existants : secteurs centraux et orientaux de l'Empire, Bretonnie, Estalie et Tilée. Trois graphies proposées à partir des inscriptions (Gerdouen, Sternieste, Julbach) restent à revérifier. Le type générique « Localité (type à préciser) » passe de 452 à 235 lignes ; cela ne signifie pas que les 803 autres types sont définitivement validés. Les rattachements provinciaux restent indicatifs, en particulier à la frontière Empire/Kislev. Aucune nouvelle découpe ; transfert des 101 JPEG antérieurs non vérifié. Total : 1 038 entrées provisoires. Poursuivre la relecture des secteurs non contrôlés et la qualification des types.

## Complément 08
8 ajouts (Empire 2, Estalie 1, Kislev 1, Bretonnie 2, Norsca 2). Relecture des 235 entrées qui portaient le type générique « Localité (type à préciser) » : 233 qualifications par symbole visible, 2 graphies proposées avec qualification (Eicheschatten et Svatinevo). Parmi les 233 qualifications, Zurin remplace Zurrin. Deux implantations distinctes de Bernloch sont conservées sur l'extrait empire_13600_8800.jpg, à l'ouest en Averland et à l'est près du Black Fire Pass. Le total est de 1 046 entrées, dont 821 classées « Localité bâtie » : ce libellé décrit le symbole, non un rang de ville ou village. Le type générique initial est éliminé, mais cinq autres types contiennent encore une réserve explicite (à préciser/indicatif). Huit entrées conservent le statut « relevé antérieur à contrôler » ; d'autres graphies, rattachements et références demeurent provisoires. Réutilisation des extraits existants, sans nouveau ZIP. Transfert des 101 JPEG préparés non vérifié. Exhaustivité non démontrée.
