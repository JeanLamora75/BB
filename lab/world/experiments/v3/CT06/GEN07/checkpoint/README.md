# World Map — checkpoint BMAD GEN07 — 15 décembre 2026

Responsable : Sally, UX Designer. Branche exclusive : spike/world-map-ux-v3. Source de vérité GitHub. Aucun changement main/Jira, aucune mutation native, aucun rejeu. GEN07-A clôturé documentairement; GEN07-B autorisé par BB et périmètre retrouvé, exécution non commencée.

## Reprise minimale
Lire ce fichier puis [source historique](source-conversation-2026-12-15.md), uniquement les sections utiles. Source historique publiée au commit 3b9ddf4a93aed27cd43b6a8a5c2422684992270a (texte extrait, non archive binaire originale). P01–P10, A01–A16, CA01–CA20 et RES01–RES06 y sont conservés sans reformulation. Les validations utilisateur P01–P10 et A01–A08 figurent dans cette source; A09–A16 sont confirmés par le message de validation dans le contexte de projet, non reproduit dans cet extrait. CA01–CA20 validés comme critères par P08, non comme résultats atteints.

## Découpage validé (P02)
- A — Qualification des sources et du contrat artistique : clôture documentaire.
- B — Rendu cartographique mondial de référence : Appliquer expérimentalement le contrat R6-B à T2, sans modifier les coordonnées ni les géométries fonctionnelles.
- C — Hiérarchie graphique et transitions de zoom : Qualifier les épaisseurs, les pigments, la visibilité progressive, les raccordements et les transitions entre Z−1, Z0, Z1 et Z2.
- D — Corridors complexes et représentations adaptatives : Qualifier H2, T1 et X1. Contrôler également les représentations de X03 et des carrefours hérités de GEN06.4.
- E — Lisibilité et non-régression UX : Examiner les destinations, les frontières, les couches maritimes, les obstacles graphiques, les performances et la continuité visuelle lors de la navigation.
- F — Consolidation graphique : Constituer le contrat graphique final expérimental, les rendus comparatifs, les mesures et les preuves reproductibles.

## Arbitrages ultérieurs (conversation de reprise, validés)
- GEN07-A17 : Remplacer la disponibilité locale immédiate par une disponibilité vérifiée à un commit GitHub identifié.
- GEN07-A18 : Accepter les preuves documentaires et la traçabilité existantes, en conservant explicitement la limite de vérification binaire.
- GEN07-A19 : Qualifier les quatre marqueurs B04 HD au lieu des trois initialement prévus.
A17–A18 révisent la condition A16 et l'obligation de transfert immédiat d'A15; A19 étend A12. Conserver les textes historiques. Ne pas effacer les contrôles historiques déjà réalisés.

## Comptage
187 historiques + 10 P = 197 + 8 A01–A08 = 205 (confirmé dans la source). A09–A16 = 8 supplémentaires; A17–A19 = 3 supplémentaires. Total arithmétique 216 si tous distincts. Cumul 208 précédemment déclaré : omission arithmétique des huit A09–A16. Le 15 décembre 2026 à 14 h 42 (Paris), BB valide explicitement la correction du cumul à 216. Total officiel désormais 216, sans ajout ni renumérotation de décisions; 208 est une valeur historique corrigée. Aucun doublon démontré. 29 identifiants GEN07 distincts. Registre historique 187 non intégralement retrouvé.

## Réserves (toutes ouvertes, source historique)
RES01 — PNG originaux : Dépendance majeure pour la qualification graphique définitive. PNG historiquement authentifiés; qualification cartographique restante.
RES02 — Archive GEN05 originale : Maintien de la limite documentaire historique.
RES03 — Résilience exhaustive : Aucun nouveau calcul nécessaire si la topologie reste inchangée.
RES04 — Criticité X03 : Ne pas représenter le corridor mutualisé comme deux infrastructures indépendantes.
RES05 — Carrefours conditionnels : Ne pas induire visuellement de nouvelles autorisations de circulation.
RES06 — Runtime TM et C30 : Distinguer qualification graphique expérimentale et comportement applicatif.
R12 : deux corridors nécessitent qualification géographique humaine; aucune altitude/passage volcanique certifié; limite héritée hors RES01–06.

## Références immuables et preuves
Natif : 92ef748f5620209e3653b18db0e4b49ca7e12134. Racine lab/world/.
| Chemin relatif | SHA256 | Dimensions / octets |
|---|---|---|
| experiments/v3/R3/master/mask-uhd.png | e70d70eef1a15f4d358a10e85628efba5df44135808ccdd7e7dd8eca2f9b189b | 10464×7848 / 157639 |
| experiments/v3/R3/master/r3-global.png | a2824c882c58d065cf7ac20895c448cb5eeb53eed74451da9589638ce26f6311 | 10464×7848 / 92073446 |
| assets/geometry/pilot.mjs | 0561d03b71b1e15e033c6681d7b81a734366f739023a37286a6ed3bd2d0698cf | 214100 |
| assets/manifest.json | 9233feff484538945a80e13d9329358ab3dd243997dd39a87aa4bc9afece12a3 | 45092 |
| assets/markers/world-lab-run-v1/hd/marker/B04-M01-default.webp | 496b88fb32ab0d6f0195edc4ff8872d49971bab6f8885871631af11f5bdb0f19 | 132×88 / 20444 |
| assets/markers/world-lab-run-v1/hd/marker/B04-V01-default.webp | 9e10deb79b7f320084928b7b9e36935736f442338f8c7b955a3d3b9cc6536c15 | 108×76 / 15970 |
| assets/markers/world-lab-run-v1/hd/marker/B04-P01-default.webp | a3d080a8ae05cf211c65edba6342c1526896ca7d2dd1afeee122c8d52dd7f8f1 | 90×64 / 11188 |
| assets/markers/world-lab-run-v1/hd/marker/B04-L01-default.webp | 9b5f3579d92ed5424c0d1ea4276e514b3963ebb27f13b1f09c8169c9a348eb68 | 90×60 / 11776 |
Les sept premières authentifications binaires sont rapportées dans la source historique, pas rejouées ici; seules les deux PNG avaient été persistées localement. L01 ajouté documentairement par A19, non authentifié indépendamment. Aucun octet binaire transféré dans cette conversation. Références R3 : experiments/v3/R3/manifest.json et SHA256SUMS.txt. Commits de publication : 615a448c9124fc3d53b6de6a7366eb33452b1501 et ced06d970dea75be197c91214282d4f7cce56155. Comparaisons limitées à 300 fichiers, pas de preuve exhaustive de non-modification.

## Contrat R6-B
Voie marchande : RP RGB 211,177,122; RS 194,157,107; CH 173,140,94. Bord .57, mélange .16, grain 10. Largeurs RP/RS/CH : Z−1 2.8/1.9/1.2; Z0 4.2/3/1.8; Z1 6.5/4.5/2.8; Z2 10/7/4.2 px. Marqueurs M/V/P : Z−1 27/masqué/masqué; Z0 38/23/masqué; Z1 48/36/26; Z2 54/40/29 px. Ancrages M01 66,88; V01 54,76; P01 45,64; L01 45,60 (manifeste). L01 ne faisait pas partie de R6; inclusion documentaire ne définit pas sa visibilité en rendu.
11 corridors, régions R02/R04/R05/R12; 9 affinés, 2 conservés; 11 axes préservés, 3 styles, 4 zooms, 254 occurrences marqueurs, zéro alpha eau déclaré. Pas de qualification mondiale ni transition navigateur démontrée.

| Campagne | Run | Artefact | SHA256 historique |
|---|---|---|---|
| R4 | 49361664770 | 16795627371 | 0d1e8986e879318ad4b10af6b9d28faed89c8fa2d68b3bef380031a6e3dbd0b2 |
| R5 | 49365001275 | 16797760417 | 1e3be67543abc43324bd0009c3ff5dadb678cf336efe83fb4901119c52c5d4a2 |
| R6 | 49377849130 | 16803325917 | 556f923eead38eba61c923a5a848c34ad1523502822b028c503f4f536285337b |
| R3 | 49267897958 | 16740862229 | b25788339ae3e3e286581e3274233649d1e1976df70d0638bdab46a30525ce09 |
Historique R4/R5/R6 : 308 entrées ZIP, 305/305 hashes internes, 287 PNG, zéro CRC erroné, chaîne de provenance vérifiée selon source. Expiration R4/R5/R6 le 21 décembre 2026 (18:34,18:50,19:53 UTC respectivement). Copies anciennes non garanties persistantes; sauvegarde binaire distante non démontrée. Priorité conservation des archives exactes avant expiration, sans rejeu; ne pas prétendre avoir sauvegardé les ZIP en publiant les références.
Contrat et workflows : au commit 1edf3756568b757aee151086d52d395255f16b60, lab/world/experiments/v3/CT06/GFX01/README.md et .github/workflows/bb-v3-ct06-gfx01{,-r5,-r6}.yml. Protocole expérimental spécifique docs/BB-GFX-V3-CARTOGRAPHY.md; V2 reste normatif hors périmètre cartographique autorisé.

## GEN06 et dépendances
P2 référence comparative immuable; T2 référence de rendu, registre de désactivation et vue active expérimentale distincts. 674 identités historiques, 340 ancrages de destinations; quatre empreintes GEN06.5/P2/T2-registre/T2-vue conformes et 43 contrôles rapportés dans source, valeurs exactes et fichiers non disponibles ici. Les 12 critères GEN06.5 restent à récupérer textuellement. H2 : regroupement graphique adaptatif corridors R07 1 et 3 faible zoom, quatre identités et voies physiques H0 distinctes. T1 : masquage graphique cinq raccordements metro_access, distinguer P2 masquage et T2 désactivation. X1 : agrégation X14 faible zoom, RS principale et CH secours distincts si nécessaire, aucune mutualisation physique ni suppression CH.
24 arbitrages GEN06 retrouvés : consulter au commit 1edf3756568b757aee151086d52d395255f16b60 les fichiers lab/world/experiments/v3/CT06/GEN06/01-02/README.md (A01–A14) et GEN06/03/README.md (M01–M10). GEN05/README.md même commit pour preuves R3.1 et préparation R4 réseau (distincte de R4 artistique). Référence GEN05-R5.3 3cd27c6aec8fda98459989444c8b3eb5eb081a00, graphe b7d716dca057c2581623eb14b084639275f1818f74f3cdffbf660eed0a2b8af1, 649 arêtes,612 nœuds,340 destinations; ne pas confondre avec T2.

## Prochaine action autorisée
GEN07-B uniquement : vérifier les chemins/empreintes et disponibilité effective de T2, P2, archive GEN06.5 et contrat R6-B avant tout rendu. Utiliser T2 sans changer coordonnées/géométries; produire candidat mondial expérimental séparé, jamais promouvoir runtime; ne pas extrapoler les qualifications de C–F. Soumettre les décisions nouvelles à BB. Aucun rendu effectué dans ce checkpoint. Autorisation de publication documentaire de ce jour ne vaut pas autorisation de modifier le code/CI/main/Jira.

## Persistance
À chaque validation ou groupe de décisions, au plus tard dix décisions, à chaque blocage, clôture ou transmission, actualiser ce checkpoint et annexer les formulations originales et preuves; publier sur branche autorisée, vérifier commit et relire le contenu. Avant toute nouvelle conversation charger ce fichier d'abord. En cas d'interdiction d'écriture produire export local et annoncer explicitement absence de sauvegarde distante. Règle de travail proposée pour ce chantier, pas modification globale AGENTS.md. Ne jamais prétendre à une sauvegarde binaire sur la seule base de références.

## Mise à jour — archive GEN06.5 retrouvée (15 décembre 2026)
BB a fourni GEN06-5-cloture-definitive(1).zip. CRC et 43/43 SHA256 vérifiés sur les octets locaux. Voir [GEN06-5-recuperation.md](GEN06-5-recuperation.md), publié au commit 326cf123b7ab78d039a23371021b025405d4f4f9 : références exactes P2/T2, 12 critères et statuts, six réserves originales, résultats de résilience et limites. REC03 et REC04 résolus pour identification et contenu documenté; REC02 registre des 187 retrouvé dans le ZIP avec limites historiques explicites. Les mentions antérieures de références introuvables sont remplacées par cette mise à jour. P2 et T2 sont disponibles dans l'archive transmise, mais leur sauvegarde distante binaire/intégrale n'est pas encore démontrée. Le ZIP original a pour SHA256 141c57b7dd7eba450e2dac0d365459054cd7a21c2eea7b477ade1d78cccfa407. Conserver les octets originaux; ne pas reconstruire. GEN07-B reste non exécuté. Priorité : sauvegarder durablement ZIP GEN06.5 et R4/R5/R6, vérifier disponibilité effective des entrées au moment du rendu. Aucun changement main/Jira.
