# Lot orc masculin v1 — candidat V2, 4 décembre 2026

## Import
Extraire le ZIP à la racine d'un clone de `feat/orc-male-eyes-v1`. Ne pas écraser les ressources existantes. Les PNG sont copiés octet pour octet depuis les versions utilisées dans le dernier lot validé, N06 corrigé inclus. Les noms de fichiers suivent la convention humaine (`E01-layer.png`, etc.) dans l'espèce orc ; `parts/tusks` et les masques de support sont de nouveaux dossiers. Le gabarit et le registre existants ne sont pas inclus ni modifiés.

- 19 composants `candidate`, 19 masques de support L dérivés de l'alpha, 18 manifestes exploratoires et 18 scénarios ciblés. T01 a une fiche composant mais pas de manifeste exécutable : son calque double ne satisfait pas le contrat d'ancrage par calque, et les deux racines validées (222,275 et 290,275) sont hors support alpha. Ne pas modifier le PNG ou les ancrages sans revue.
- 4 schémas reconstruits localement avec identité exacte des blobs Git, tous les objets validés. Ce contrôle n'est pas une exécution du résolveur officiel.
- Préflight local Pillow : 432 combinaisons distinctes, 0 différence hors union des supports, 79 témoins précédemment validés reproduits à l'identique. La source locale était l'original RGB dont le SHA-256 est contrôlé, converti RGBA en mémoire ; la copie officielle RGBA distante doit encore être vérifiée par le résolveur au commit d'import.
- L'ordre exploratoire N03/B01 et E05 est conservé dans les scénarios ciblés et le script local. Ce n'est pas une politique générale validée du moteur.

## Après import et commit
Installer les dépendances verrouillées du dépôt ; vérifier SHA256SUMS.txt et exécuter verify_import.py depuis la racine. Exécuter les suites V2 et les contrôles de non-régression. Utiliser le SHA complet du commit d'import et la CLI V2, par exemple :

```bash
python -m scripts.portraits.v2.cli produce --root . --commit <SHA_COMPLET_IMPORT> --manifest scripts/portraits/v2/manifests/orc-e01-face-v1.json --catalogue scripts/portraits/v2/catalogues/orc-male-face-v1.json --output output/orc-e01-face-v1
```

Ne pas lancer la commande de publication nominale sur main sans autorisation. Les 18 manifestes sont des candidats de test ciblé et non une matrice homologuée. En cas d'échec, conserver les preuves et corriger sur la branche dédiée.

## Blocages et travaux restants
1. Vérifier les 46 règles, notamment les écarts historiques des générations multi-composants, des recalages de visage et des pixels cutanés importés (03,15,18,22). Décider avec le porteur/architecte de la conformité ou d'une reprise ; aucune dérogation implicite.
2. Qualifier les ancrages réels des composants, notamment les orbites, les lèvres et les deux défenses. N01 présente possiblement des fragments d'ivoire à ses bords : contrôle visuel ciblé nécessaire. Ne pas modifier silencieusement les fichiers validés.
3. Créer et valider les masques anatomiques indépendants (notamment ouverture et essentiel des six bouches selon BB-GFX-28, protection des yeux/nez, ancrages par regard si sourcils additionnels). Les masques de support dérivés de l'alpha ne sont pas une preuve indépendante d'autorisation anatomique.
4. Qualifier T01 : séparation en deux calques sans perte de pixels, ou adaptation explicite du contrat pour un calque double, et validation des racines en accord avec le support réel. Tester sans peau résiduelle et sans trous.
5. Qualifier les ordres d'occultation et la matrice réelle de 216 visages sans défenses et 216 avec T01. Les 432 montages locaux ne remplacent pas la revue artistique ni les preuves V2. Vérifier les carnations et les masques iris/peau avant toute recoloration.
6. Archiver les preuves, valider humainement les corrections et compatibilités, enregistrer les quatre statuts indépendants, vérifier GitHub et SHA-256 au commit. Homologuer uniquement les éléments dont les preuves sont complètes. Ne pas modifier main ou Jira sans autorisation.
