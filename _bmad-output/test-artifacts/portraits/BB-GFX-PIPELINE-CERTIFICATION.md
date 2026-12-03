# Rapport de certification technique BB-GFX Production Pipeline — Murat
Date : 2 décembre 2026. Décision : PASS technique V1, PIPE-09 à 12 clôturés. Revue effectuée dans ChatGPT selon les rôles BMAD, pas une revue humaine indépendante.
## Preuves
- Commit source : 81d73e67d4ff1a8a9de3ba7fcc3406c204075ad0
- CI : https://github.com/JeanLamora75/BB/actions/runs/46931982113 — completed/success.
- Job : 143642866071, toutes les étapes success, logs : Ran 9 tests in 1.663s / OK ; push 81d73e6..9d6ca08.
- Commit de sauvegarde : 9d6ca088291d77f66c1d25c1d02a12911e152773, 20 fichiers ajoutés, 19 empreintes dans SHA256SUMS.
- Artefact : 15632973654, 11785150 octets, SHA-256 275f9915fe1ffeb853d48716e9df3519d81c523374a3784395055cb26a49a3e1, téléchargé via download_workflow_artifact ; SHA identique dans Python.
- CRC des deux ZIP : OK ; archive interne 66 entrées ; 46 empreintes d'entrée et 17 empreintes PNG vérifiées ; 17 PNG décodés avec Pillow. Audit et ZIP interne concordants avec le SHA256SUMS distant (359ea79b031b4e2d200378309ecfae1c39007a3c5503e807a6567432672a1d5b et 6268b4f7e77b78bf926082dd9c477372dfc8d1713f6930d8aac7f82fb2a4c94b).
## Comparaison RGBA indépendante, après téléchargement
| Visage | Pixels modifiés | Hors support | Protégés |
|---|---:|---:|---:|
| B01 | 304 | 0 | 0 |
| B03 | 473 | 0 | 0 |
| B07 | 72 | 0 | 0 |
| B10 | 303 | 0 | 0 |
## Décisions
PIPE-09 CI distante : PASS ; PIPE-10 transport binaire et lecture : PASS ; PIPE-11 publication durable : PASS ; PIPE-12 certification technique V1 : PASS.
Les requêtes filtrées ont renvoyé zéro run à tort ; la liste générale et check-runs ont confirmé le succès, y compris les runs précédents 46930743023 et 46931404191. La CI automatique via le connecteur est donc attestée historiquement, sans nécessiter systématiquement un push utilisateur.
Limites : le pipeline accepte des calques candidats préextraits, n'effectue pas l'édition/extraction artistique ni l'homologation, et ne certifie pas la matrice exhaustive BB-GFX-31 ou les autres composants/espèces. Le faible nombre de pixels visibles B07 n'est pas une validation esthétique. P07 doit être produite et contrôlée séparément ; aucune nouvelle génération ni publication P07 dans ce mandat. Aucun uv ni mutation Jira.
