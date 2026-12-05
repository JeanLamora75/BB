# Sauvegarde partielle Elf Male — BB-GFX V2

Décompresser à la racine du dépôt BB sur la branche dédiée feat/elf-male-assets-v2 (à créer si absente). Ne pas fusionner sur main.

Les chemins des ressources suivent les catalogues officiels orc-male-face-v1.json et sc01-b01.json : assets/portraits/species/elf/male/base, parts et masks. Les catégories eyes, eyebrows, noses, mouths et hair sont calquées sur les chemins humains. Le segment elf est nouveau. Les coiffures restent des calques entiers historiques, pas des paires avant/arrière qualifiées.

Les scripts historiques sont archivés sous scripts/portraits/elf-male/recovery ; les audits, sources et pièces de reprise sous _bmad-output/test-artifacts/portraits/elf-male/recovery. Ces deux sous-répertoires spécifiques de sauvegarde sont des choix d'organisation, non des chemins elfiques déjà homologués par Winston. Les scripts historiques conservent leurs chemins locaux et nécessiteront adaptation pour exécution depuis le dépôt. Aucune modification du moteur, du registre ou des catalogues existants. Aucun masque support inventé. Les masques d'oreille candidats restent dans les références historiques. Aucun fichier manquant remplacé par une version ancienne.

La sauvegarde contient 25 calques faciaux, 25 masques faciaux, 20 coiffures, 40 masques capillaires et 1 gabarit. Les sources historiques incluses ne sont pas des assets définitifs. 43 ressources faciales manquent. Voir missing_files.json et recovery_report.json. Le manifeste SHA-256 décrit les octets sauvegardés, et ne constitue pas une qualification officielle V2.
