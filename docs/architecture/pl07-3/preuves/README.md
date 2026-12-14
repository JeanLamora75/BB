# Preuves expérimentales PL07.3
Sources immuables et archives vérifiées localement le 14 décembre 2026. SHA-256 des ZIP correspond aux digests GitHub ; test ZIP sans erreur. Les artefacts Actions expirent : conserver les rapports et corpus en Git, pas les images de cache. Les rapports log-report JSON sont des retranscriptions parsées des journaux, pas les octets originaux des fichiers report.json.
| Campagne | Run | Commit workflow | Artefact | SHA-256 ZIP |
|---|---|---|---|---|
| R1 | [49220405919](https://github.com/JeanLamora75/BB/actions/runs/49220405919) | 75f20f1d171f05a2f7d1abac595cf4cb719b2aba | 16720762995 | 75524c16788c644331dc5e68190ac22a181a0e15bd70680646d728db28c2928c |
| R2 | [49221441769](https://github.com/JeanLamora75/BB/actions/runs/49221441769) | 13bf8bfa4c965cb996f15c415b953d19fa73b290 | 16721346768 | 391f2858e7303e0e38bdf8a0beffc4cb4bbec1d924f8bcdf7eff9d4fe7755b2f |
| R3 | [49222383418](https://github.com/JeanLamora75/BB/actions/runs/49222383418) | 220fb47e9f34f3b01817c80f2e16c3479af7ce1f | 16721736112 | 9d7993020b5b8932003e783cd38f24518ab50a6f9938fcf829cd47075d7c66d6 |
- [R1 journal](r1-log-report.json), [R2 journal et configurations](r2-log-report.json), [R3 synthèse des journaux](r3-log-report.json).
- Fichiers originaux attendus dans original/ : r1-report.json SHA-256 48f20a57975a6bed557c8c8d3edcd2c088f80be5ea626996fb30fedf1705b3c5 ; r2-report.json 86c3f79b9324f0ae9301626fad5f4cd3b0f61d9c599c30f0c3bcc13f302fcc5f ; r3-report.json 9bc4ef61d5bfd0ed32d6cd45a5479876fc57d591e292de22f61e0598bac94c49 ; r3-corpus.json 61405feec7db7052de38142bac8cbece6f04712a042cf7a1b111796cff2126fc.
- R1 ne contient pas les configurations individuelles (limite historique), R2 les conserve, R3 conserve le corpus et 1800 mesures/empreintes. R1/R2 contiennent chacun 16 PNG témoins dans les ZIP ; R3 ne conserve pas les PNG eux-mêmes. La publication durable des JSON originaux est contrôlée séparément par le workflow d'archivage ; ne pas considérer original/ présent avant vérification distante.
- Les artefacts R1/R2 expirent le 14 mars 2027, R3 également. L'homologation reste distincte.
