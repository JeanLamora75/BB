# CLEAN-05 — Réconciliation R4/R5

Base CLEAN-04 : 97f9b0cb89e777957ddeedf45898e80dd0d8d9f6. Référence R5 : 452f503303f78ff92dd3e02fb3e81289b0627dcd. R4 : 453bd772a33c1c58c3e65970138a1539a412dea5.

- src identique à R5 : d5e66175fcdbe3bb28c066e6bd185a1393418dc9.
- Tests et scripts moteur R5 identiques avant suppression du fallback CardForge ; ressources portraits conservées.
- dist et lab restaurés à partir des arbres R5 : 269431a7cf8ea1d93955544b68eb2ce4a436de41 et c5a22ddfcaf9d45032ddd903a3f24fb20dce1812.
- Le contrôle d'empreinte couvre src, lab, dist, manifestes npm/TS et scripts serveur/cache, pas le script de démarrage modifié. L'empreinte historique est conservée ; recalcul réel non exécuté.
- Dépendances d'exécution npm : aucune ; TypeScript 5.8.3 seul pour construire le moteur. Les dépendances graphiques restent hors périmètre.
- Recette à exécuter sur clone propre : node scripts/bb-lab-check-build.mjs ; node --test tests/*.test.mjs ; Test-BB-Lab-Portable.bat --check ; lancer le laboratoire puis suivre le guide de recette Windows.
- Qualification opérationnelle ouverte : aucun test nouveau exécuté, aucun workflow activé. Les preuves historiques ne valent pas validation du nouveau commit.

## Qualification CI initiale — 47186374594
Commit 48ba79bcf581e68ea4777c35685474dbe27b2c81. Linux et navigateur réussis ; Windows : 304/304 tests précompilés, empreinte et lanceur réussis, compilation réussie ; échec du diff limité à la version du cache hors ligne (84f6f92c... -> 1785da70...), liste de 40 ressources inchangée. Les avertissements LF/CRLF indiquent une cause probable : hash brut des ressources texte après checkout Windows. Correction : imposer LF aux fichiers texte du laboratoire et aux sources/compilés TS, sans modifier le moteur ni le calcul d'empreinte. Nouvelle CI requise. Statut ouvert. Preuves : https://github.com/JeanLamora75/BB/actions/runs/47186374594 ; job Windows 144539362547.

## Qualification finale — 3 décembre 2026
Statut : CLEAN-05 techniquement clôturé, soumis à validation du porteur. Commit qualifié : 96c4076170ad568ee5adc547d4127fab37fbd178. CI 47189563221 : 3/3 jobs réussis. Linux 144550947284 et Windows 144550947871 : chacun 304/304 tests précompilés et 304/304 après compilation, zéro échec et zéro test ignoré, soit 1216 exécutions réussies de 304 tests. TypeScript, installation verrouillée, diff reproductible, reconstruction sans dist et empreinte réussis sur les deux plateformes. Lanceurs Windows portable et reconstruction --check réussis. Cache hors ligne : 40 ressources, SHA-256 84f6f92cba5214b4216d8b9f01ebde956260b1a28650e493378b66f3b41c6fc4 identique sur les deux OS après compilation et reconstruction. Empreinte build historique 207cc41a11ded17fc596de5f3ce90f1f8dc7923c9b44ae7d9d54900ac55b7a5d vérifiée. Job navigateur 144550947624 réussi ; artefact bb-clean-05-browser ID 15765693669, 4859420 octets, publication confirmée par le journal. Source : https://github.com/JeanLamora75/BB/actions/runs/47189563221 .

Réserves : recette sur PC physique du porteur non exécutée, qualification réglementaire et campagnes R5 complètes non revendiquées ; les tests CI ne prouvent pas la supériorité des IA. Les preuves sont liées aux SHA qualifiés, pas à une nouvelle exécution du commit documentaire. Prochaine étape proposée : CLEAN-06, consolidation graphique V1/V2, catalogues, ressources, dépendances et tests de reprise ; autorisation du porteur requise. Aucune autre branche ni Jira modifié.
