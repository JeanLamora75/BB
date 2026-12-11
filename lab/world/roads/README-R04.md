# WL08 — Extension R04 Grandes Plaines
Statut : candidat de spike ; qualification algorithmique, validation navigateur et maritime graphique non réalisées.
Source géométrique : a8efb747d7aa7751bfdcca2298045280b4a53a1a. Point de reprise R03 : 75a3e288a7ed1d7a6df0ca77a460ae37675e80cc.
## Réseau interne
40 destinations (5 M, 27 V, 8 P) ; ND 8, SD 7, NE 9, KS 8, OK 8. 49 nœuds, 62 segments (RP 5, RS 47, CH 9, LM-L 1). 2 ports et 3 carrefours. 50 liaisons terrestres et 2 accès portuaires, traversée Pittsburg–Enid (30,2152 BB). Sinuosités maximales RP 1, RS 1,1520, CH 1 ; 6 coins conservés, aucune coupe admissible. Ardmore degré 1, cible 2–4 : écart conservé.
## Désenclavement
Aucun candidat terrestre direct R01/R04, R02/R04 ou R03/R04, y compris lors des diagnostics avec rayon accru ou suppression des contraintes de croisement/degré. Aucun tracé terrestre indirect exhaustif n'a été recherché. Le rapport des frontières partagées R04 n'indique que des régions ultérieures.
Candidat LM-M Sterling–Goodland (R02/R04), deux ports techniques (533,328 et 546,334), deux CH d'accès (13,3417 et 9,4868 BB), traversée 14,3178 BB, total 37,1463 BB. Sélection déterministe parmi ports sur sommets de polygones avec accès direct depuis une destination, rayon d'accès expérimental 85 BB, respect des plafonds de degré et absence d'intersection terrestre non consolidée. Priorité au désenclavement WL08-D37–42. Le vide des surfaces vectorielles est traité comme eau pour le calcul, mais ne certifie pas la nature du fond graphique. À valider impérativement sur texture ; le candidat ne constitue pas un arbitrage fonctionnel définitif. La traversée LM-M unique est visible monde et dans les deux régions, sans duplication dans le graphe.
## Bilan
121 destinations, 183 nœuds, 225 segments (RP 23, RS 147, CH 46, LM-L 8, LM-M 1), graphe candidat connexe ; 115/121 degrés conformes (39/40 R04). R01–R03 et raccordements antérieurs inchangés. Référentiels vides des trois paires terrestres R04 conservés pour tracer l'absence de candidat. Pas de génération R05.
## Qualification
31/31 contrôles ciblés (9+8+7+7), exécutés en V8 avec assertions équivalentes et DOM simulé ; pas d'exécution node:test réelle. Audit indépendant des segments et intersections, connexité, reproductibilité, visibilité, degrés. CLI R04 explicite, précontrôle corrections protégées, aucune transaction multi-fichiers ; exécution sur système de fichiers à vérifier. Pas de changement géométrie/destinations/textures, main ou Jira. Validation navigateur, texture, relief, fluidité et suite globale en attente. 
```powershell
node --test tests/world-roads-r01.test.mjs tests/world-roads-r02.test.mjs tests/world-roads-r03.test.mjs tests/world-roads-r04.test.mjs
node lab/world/roads/cli-r04.mjs --check
```
