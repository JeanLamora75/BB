# POR04 — Qualification technique intermédiaire (non clôturée)
Date : 2026-12-14. Source testée : c15ac1fbfdb37ee97b67699a593e4570835eb949. Base POR03 : 72dad122578e58fe79f07b2128a33d131f312c30.
CI : https://github.com/JeanLamora75/BB/actions/runs/49364990486 — Linux 151922116949 et Windows 151922116426 : succès.
## Preuves
| Campagne | Preuve exécutée sur les deux OS | Limite |
|---|---|---|
| C1 | 48 vecteurs synthétiques Node/Python | Projection native et équivalence des contextes non exhaustives |
| C2 | 16 configurations, 16 profils chacune ; comparaison sans perte et métriques Q85/Q75 | Pas d'homologation artistique |
| C3 | 100 demandes threads, quatre processus, arrêt du détenteur du verrou | Diversité de clés et saturation à approfondir |
| C4 | 24 injections de corruption/absence L2/L3 | Erreurs système, reprise de publication et sécurité à approfondir |
| C5 | 20 cas paramétrés | Répétitions de deux politiques par niveau ; pas 20 comportements distincts |
| C6 | 16 reconstructions natives, SHA-256 identique dans chaque OS | Pas de garantie inter-OS ni restauration complète des données |
## Mesures extraites des logs
| Mesure | Linux | Windows |
|---|---:|---:|
| Empreintes (s) | 0.034 | 0.078 |
| Tests cache (s) | 1.591 | 4.463 |
| Campagne native, durée interne (s) | 25.108 | 44.066 |
| Hits | 272 | 272 |
| Misses | 304 | 304 |
| Écritures | 304 | 304 |
Durées des tests, pas durée totale de CI. CI 49362742754 : défaut Windows utime corrigé. CI 49363494982 : défaut de checkout Windows corrigé par core.autocrlf false. Aucune modification des assets ou des contrôles de manifeste.
## Verdict par écart
| GAP | Preuve | Verdict |
|---|---|---|
| 18 | C1 et C2 | PARTIEL : contexte effectif, projection interlangages |
| 21 | C2/C4/C6 | PARTIEL : intégration au service et protection de la racine |
| 22 | C2 | PARTIEL : intégration au service |
| 23 | C3 | PARTIEL : contention multi-clés et saturation |
| 24 | C3/C4 | PARTIEL : protection des chemins, échecs de publication |
| 27 | C5 | PARTIEL : diversité réelle de scénarios, coût du scan et budget global |
## Référentiel fonctionnel
Le propriétaire a validé 60 décisions, 50 critères, 12 stories et six campagnes le 14/12/2026. Le texte intégral de John n'a pas été retrouvé : recherche GitHub POR04 sans résultat, branche dédiée sans document original, fichiers accessibles vides, livrables BMAD consultés sans qualification POR04 identifiée. Aucun identifiant ou libellé original n'est inventé. Voir registre-attente.md.
## Verdict
POR04 OUVERT. Les six campagnes sont vertes dans leur couverture actuelle, non équivalentes à 50 critères conformes. Les dérogations POR03 CA24/CA39 demeurent limitées à leur périmètre initial. Aucun passage à POR05, aucune homologation artistique ni production. Main et Jira non modifiés.

## Actualisation — CI 49378996787
Commit testé d38a8efa4ddb22433444e98dda466143daf2fd71. Les deux jobs sont verts. Tests empreintes 0.039/0.099 s, cache 2.147/7.786 s, natifs 32.164/75.298 s (Linux/Windows). Reconstruction intégrale : 16 régénérations, 32 écritures, zéro erreur par OS. Les neuf CA partiels sont levés dans le périmètre des tests et entrées régénérables ; CA50 reste ouvert. D09/D13/D16/D18 restent à consolider : mutations ciblées, équivalence graphique effective et coexistence. Le seuil disque concerne les entrées L2/L3 et non les métadonnées/verrous ; les fichiers actifs peuvent différer le nettoyage. Pas de garantie face à un acteur local hostile modifiant les chemins simultanément. Aucune homologation production ou artistique.

## Actualisation — CI 49381436160
Commit testé 80fbc43e5ef31aa54d8bab5fd52492a29e83514a. Windows et Linux verts. D09, D16, D18 PASS sur les preuves test_invariants et test_projection_context et la validation historique POR01/POR03. D13 : une représentation différente de couleurs peut être sans effet pixel ; le correctif de projection utilise les empreintes exactes des calques d'équipement visibles, sans recomposer le portrait. Mémo borné à 256 entrées et lié au manifeste immuable. Le test causal synthétique vérifie les couleurs sans effet sur pixels noirs, et les candidats natifs vérifient les défauts, la casse et les couleurs actives. Validation CI requise. Cette équivalence est conservatrice au niveau calque, pas une déduplication globale des portraits finaux. GAP18 et CA50 restent ouverts tant que ce test n'est pas confirmé. 59/60 décisions, 49/50 CA.