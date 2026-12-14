# POR02-CA20 — Audit des paramètres sans effet visuel
Base : catalogue POR01 SHA-256 2880c4bd8b7d5d1b4037b839682f882cd72cad9ada6a84f66e3059d6f8b524f2 ; preuves PL07.3 R2/R3 ; CI POR02 49269894445.

## Analyse effectuée
Lecture du catalogue gelé, de species_catalog.py, de r2-log-report.json, original/r3-corpus.json et original/r3-report.json. Jointure R3 par index avec pools[0].cold.results; comparaison de toutes les paires intra-espèce de 50 entrées, en comptant les différences sur les clés natives (absence distincte d'une valeur). Aucun nouveau rendu.

| Espèce | R2 configurations uniques | R2 pixels uniques | R3 configurations uniques | R3 pixels uniques | Paires R3 à un paramètre différent | Paires à pixels identiques parmi celles-ci |
|---|---:|---:|---:|---:|---:|---:|
| human |250|250|50|50|0|0|
| orc |234|234|50|50|18|0|
| elf |250|250|50|50|0|0|
| dwarf |250|250|50|50|0|0|

17 entrées elfiques sur les 300 R2+R3 ont hair absent/NONE et hair_color renseigné. Le générateur n'émet hair_color que si le composant hair est présent ; la palette des sourcils reste indépendante de cette applicabilité. Les métadonnées, seed, équipement et équipe sont exclus de morphology(), test_ca20_nonvisual_context réussi. Le catalogue ne fournit pas de palettes de peau/iris pour human, ni de palettes pour orc ; le générateur ne les tire pas. L'absence facultative est représentée explicitement, pas comme une variation supplémentaire.

## Limites et verdict
L'égalité des cardinalités R2 ne constitue pas un test causal de chaque paramètre. R3 ne comporte aucune paire à variation isolée pour human, elf, dwarf. Dans les corpus combinés, 63 références de composants humains ne sont pas observées : 2 bouches (B07, B07-v2), 13 pilosités, 48 cicatrices. Les autres espèces couvrent leurs options de composants, sans prouver leur effet dans tous les contextes. Une différence de pixels n'est pas une mesure de diversité perceptuelle.
CA20 demeure PARTIEL au sens strict : les paramètres non applicables identifiés et les métadonnées sont exclus ; l'absence de variantes natives visuellement équivalentes n'est pas démontrée. Ne pas déclarer POR02 clôturé ni GAP12 résolu. Une preuve isolant les variantes non couvertes serait nécessaire si cette exigence est maintenue ; aucune composition nouvelle autorisée dans cet audit.

## Décision de clôture du propriétaire — 14 décembre 2026
Le verdict PARTIEL ci-dessus constitue le constat historique avant arbitrage. Le propriétaire valide la distinction : CA20 porte exclusivement sur l'exclusion des paramètres connus comme non applicables ou sans effet morphologique par le générateur. Verdict final CA20 : PASS dans ce périmètre. La qualification visuelle exhaustive des références natives, notamment les 63 références humaines non observées, demeure une exigence graphique distincte. GAP12 reste ouvert. Aucune homologation production, aucune nouvelle composition. Voir traceabilite.md pour le verdict POR02 et les preuves CI 49269894445.
