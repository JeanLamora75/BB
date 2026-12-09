# BB World Lab — interface de diagnostic WL05.4

Première tranche de WL05.4, 9 décembre 2026. Branche spike/world-lab-w05. Socle logique WL05.3 validé par le porteur. Aucun moteur sportif, éditeur du monde ou mécanisme de progression réelle.

## Démarrage

Depuis un clone complet de la branche, avec Node >=22, pnpm 10.11.0 et TypeScript 5.8.3 installés conformément au dépôt :

```sh
pnpm run build:world
pnpm run lab
```

Ouvrir http://127.0.0.1:3007/lab/world/index.html (ou le port affiché). Le générateur vérifie les cinq blobs des sources W05/WL02/WL03, normalise sans modifier les coordonnées et valide le référentiel avant d'écrire lab/world/assets/geometry/pilot.mjs, fichier généré et ignoré par Git. Ne pas utiliser un corpus généré antérieurement si le build échoue. Le générateur ne requiert pas de téléchargement de cartes ni de dépendance supplémentaire. Le serveur existant est inchangé ; les répertoires lab/world et dist/world sont exclus du précache Simulation Lab. Aucun service worker World Lab à ce stade.

## Périmètre

Rendu SVG des surfaces de diagnostic, HTML pour marqueurs et listes, navigation monde → région → destination/équipes → défi simulé ; mode joueur S01 par défaut, mode Lab pour choisir S01/S03/S05/S07/S09 ; boutons de déplacement/zoom/recentrage ; résolution de groupes par zoom ou liste. La palette, les marqueurs et les cadrages de diagnostic ne constituent pas les ressources artistiques validées de Sally. Les coordonnées maître restent inchangées.

## Contrôles et réserves

- Compilation stricte locale (Node 22.16.0, TypeScript 5.8.3) ; 51/51 tests unitaires ciblés (48 du socle, deux du rendu, un de l'isolation du précache).
- Syntaxe des modules navigateur et générateur vérifiée avec node --check.
- Test HTTP local du serveur existant : dix ressources servies en 200 avec MIME correct ; chemin du gabarit maître sous _bmad-output refusé en 404. Le module pilote utilisé pour ce test HTTP était une fixture locale issue des tests de référentiel ; elle n'est pas livrée. L'échec du générateur en l'absence de W05 a été vérifié sans production de module.
- Le navigateur Chromium local a refusé la navigation vers le serveur avec ERR_BLOCKED_BY_ADMINISTRATOR. Aucun parcours navigateur, test de rendu visuel ou qualification tactile revendiqué.
- Le build complet avec les cinq fichiers sources présents sur disque, les tests d'intégration Node sur clone complet, CI et non-régression globale restent à rejouer. Les sources réelles avaient été contrôlées dans WL05.3 ; les tests unitaires de rendu ne remplacent pas cette intégration.
- Restent à réaliser : Pointer Events/pan/pinch/annulation, libellés de territoires et destinations avec gestion des collisions, focus et accessibilité complète, mise à jour ciblée des couches, manifestes runtime et art, gestion des chargements, diagnostics et mesures. Aucun GATE global clôturé.

## WL05.4 — Tranche MapInteraction

Pointer Events : sélection au relâchement sur la même cible, seuils 5 px CSS souris/stylet et 10 px tactile ; pan, pincement à deux pointeurs (distance et translation du milieu), zoom molette ancré au pointeur. Annulation sur pointercancel, perte de capture, perte de focus fenêtre, changement de vue/scénario/mode ou redimensionnement. Après pinch ou trois pointeurs, le geste restant est bloqué jusqu'au relâchement complet. Aucun clic natif de pointeur ne doit doubler la sélection ; activation clavier conservée. Le panneau indépendant est hors surface de gestes. Sensibilité molette et seuil stylet expérimentaux. Pas de rotation ni inertie.

Node 22.16.0 / TypeScript 5.8.3 : compilation stricte, syntaxe app et interaction, 60/60 tests ciblés (51 antérieurs + 9 nouveaux), tests de gestes purs et adaptateur simulé. Test-first : import initial en échec avant création du module. Pas de preuve Pointer Events réelle sur navigateur : la restriction Chromium de la tranche précédente demeure non levée. Q19/Q20/Q21 restent ouverts ; rendu SVG complet à chaque déplacement encore à optimiser et mesurer. Aucun changement de référentiel ni de moteur logique.

## WL05.4 — Tranche libellés et accessibilité

Libellés régionaux : positions de texte dérivées des surfaces, noms du catalogue ou identifiants IND-01 à IND-04 lorsque le nom est absent. Noms américains WL02 conservés. Seuils de diagnostic choisis pour l'expérimentation : M dès ×1, V dès ×1,5, P/L dès ×2,5 ; priorité à la sélection, au focus ou au survol, sous réserve d'espace. Mesure getBBox dans le SVG avec marge de 3 px pour le contour, résolution par MapDensity ; noms de territoires après les destinations. Les marqueurs et listes ne sont pas supprimés à cause des libellés. Groupe mixte : nombre accessible/total visible et état textuel ; groupe verrouillé : compteur et cadenas. Focus mémorisé par identifiant, repli vers une destination de la liste si marqueur absent ou tronqué, restauration du déclencheur au retour. Aucune modification du corpus ni des moteurs TypeScript.

Qualification : Node 22.16.0 / TypeScript 5.8.3, compilation et 67/67 tests ciblés (60 antérieurs + 7 nouveaux). Test-first : import initial en échec avant création de labels.mjs. Contrôle Chromium headless en mémoire avec Playwright : HTML/CSS locaux injectés, imports ES modules embarqués par URL data, fixture préexistante de world-repository.test.mjs (55 entités, 222 surfaces, 50 destinations artificielles de test ; aucune donnée nouvelle livrée). À 360×640 et 1280×720 : 12 boutons régionaux, 5 destinations R01, textes SVG mesurables, marqueur sélectionné, parcours clavier Entrée jusqu'au défi simulé et focus restauré sur adversaire/destination/région aux trois retours, aucune erreur page. Pas d'accès HTTP pour ce contrôle : ne prouve ni le build du corpus réel ni la distribution sur serveur. Pas de certification visuelle de l'atlas, audit lecteur d'écran, tactile physique, mesures de performance, CI ou non-régression globale. Q19–Q26 et portes globales restent ouverts. Le rendu intégral des couches au déplacement reste à optimiser.

## WL05.4 — Qualification du parcours interactif

71 tests unitaires ciblés réussis ; 10 configurations Chromium sur fixture existante, 180 consultations et 178 défis. Réutilisation des surfaces et marqueurs, masquage des cibles tronquées, retour aux groupes. Le rapport détaille les preuves, y compris les limites : le corpus réel n'a pas été exécuté dans Chromium. Rejeu sur clone complet par scripts/world/runtime/check-browser.py, avec Python Playwright et Chromium local ; mode réel par défaut, --fixture pour le seul corpus de test. WL05.4 reste ouvert sur la qualification réelle.

## WL05.6 — Intégration RUN candidate

Le démarrage normal exige le paquet RUN archivé sur la branche. `pnpm run build:world` compile, génère la géométrie et extrait les WebP vérifiés (Python 3 standard library). `pnpm run lab` sert la vue à /lab/world/index.html. Profil Auto, Économique, Standard ou HD explicite ; cadre facultatif. En cas d'échec de chargement, repli Eco puis géométrie de diagnostic explicitement signalée. Les archives restent séparées du répertoire généré. Le script check-browser.py conserve le mode diagnostic explicite pour les tests historiques ; check-run-browser.py utilise le vrai serveur et corpus. Les limites de mémoire, performance, cache persistant, transitions de version et QA restent ouvertes.

## Correction de distribution D93

Les ressources générées se trouvent sous lab/world/assets/maps et markers, le manifeste sous lab/world/assets/manifest.json et le chargeur sous lab/world/asset-loader.mjs. Le ZIP PC est une surcouche relative à la racine BB, sans package.json ni serveur partagé. Test-BB-World-Lab-Portable.bat utilise scripts/world/runtime/serve-pc.mjs sur 127.0.0.1:3008. Les assets certifiés et le catalogue archivé sont inchangés ; seuls les chemins de projection changent. Les anciennes distributions ne doivent pas être extraites dans main.

## WL05.6 — Cadrage décoratif

Le cadre facultatif utilise son emprise raster inverse dans W05 pour étendre le seul cadrage de présentation. À zoom 1, fond, cadre, SVG et marqueurs partagent la caméra recentrée ; à zoom supérieur, zoom relatif et centre sont conservés dans les limites du cadrage. Les coordonnées certifiées restent inchangées. Si le cadre est refusé pour mémoire ou indisponible, retour au cadrage logique du fond. Les tests de navigateur vérifient les 39 paires et trois profils sur deux tailles d'écran ; les tests ne sont pas un contrôle photométrique exhaustif.
