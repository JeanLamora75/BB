# WL08 — Extension R12 Hawaï
Statut : candidat de spike ; qualification algorithmique ciblée ; validation navigateur non réalisée.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R11 : 04232583f0809abbe241358542484abbffcdc153.

## Réseau interne
5 destinations (1 M, 2 V, 2 P), toutes HI. 14 nœuds, 13 segments (RP 0, RS 4, CH 5, LM-L 4), 8 ports, aucun carrefour technique. Aucun raccordement terrestre entre destinations sur les surfaces distinctes ; 8 accès portuaires.
Traversées candidates : Honolulu–Molokai (15,2971 BB), Honolulu–Kapaa (32,7567 BB), Hilo–Hana (25,8070 BB), Molokai–Hana (17,0880 BB). Sinuosités maximales RS 1, CH 1,00351.

## Désenclavement
Aucune frontière terrestre interrégionale. Choix expérimental : R08 plutôt qu'une recherche exhaustive des ancrages continentaux ; proximité sur la carte fictive BB. Le calcul réutilise le générateur maritime R04, toutes les surfaces pour le contrôle maritime, les neuf paires continentales impliquant R08 et les réseaux internes R05/R07/R09 nécessaires aux intersections et degrés d'ancrage.
Miami–Kapaa : ports (1141,777) et (1132,848), accès RS 16,6004 BB et 6,0828 BB ; LM-M 71,5681 BB ; total 94,2513 BB. Ce n'est pas une route maritime réelle. Kapaa atteint son degré cible ; Honolulu (2, cible 3–6) et Hilo (1, cible 2–4) restent sous la cible souple. Ne pas ajouter de détour uniquement pour un quota.

## Bilan attendu
Sur la base du bilan R11, 340 destinations, 556 nœuds, 707 segments (RP 69, RS 482, CH 121, LM-L 32, LM-M 3). Les réseaux R01–R11 sont conservés sans changement. Connexité cumulée attendue, à confirmer avec le test global utilisant la couche réelle complète. Le corpus R12 est connecté et relié à Miami.

## Qualification
Six tests R12 ciblés exécutés dans V8 avec assertions équivalentes ; les tests de visibilité ont utilisé les référentiels R08/R12 et les ancrages pertinents, pas la totalité des anciens réseaux. Reproductibilité exacte des deux nouveaux référentiels ; audit indépendant des 16 segments et des intersections terrestres du périmètre d'ancrage. Le septième test (graphe global) et la suite node:test n'ont pas été exécutés. Onze anciens tests d'exclusion R12 sont adaptés à une région inconnue ; le compteur de LM-M attendu passe à trois.
Le CLI protège les corrections des deux fichiers ; son écriture multi-fichiers n'est pas transactionnelle et n'a pas été exécutée sur système de fichiers. Validation navigateur, texture, relief, fluidité et suite globale en attente. Le vide entre surfaces vectorielles n'est pas une preuve d'eau. Aucun changement géométrie/destinations/textures, main ou Jira.

```powershell
$tests = Get-ChildItem tests/world-roads-r*.test.mjs | ForEach-Object FullName
node --test $tests
node lab/world/roads/cli-r12.mjs --check
```
