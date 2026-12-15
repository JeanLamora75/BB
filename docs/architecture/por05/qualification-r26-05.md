# POR05 — R26-05 / CA91

Statut : CA91 et R26-05 clôturés dans le périmètre de la panne Python avec fichiers runtime intacts, par preuves complémentaires.

CI 49398001638 (lecture L3), 49399600919 (redémarrage), 49470772488 (configuration), 49470772509 Linux et 49471130352 Windows (HTTP natif, octets/ETag identiques, 0 appel au pont pendant panne injectée).

- Linux : job 152290267200, 26 671 octets, renderId `6a4bbd0dbbeb89e3251c54b7261e7f3f4bbf0b78e90f77528d4d3db5d668cced`.
- Windows : job 152291502126, 26 866 octets, renderId `91a7f0cfac9a1c6c139c4e51cfe20b4491ed0f167e5641ad4929c821bc232d9f`.
- Les comparaisons d'octets et ETag sont effectuées avant/après redémarrage sur chaque plateforme, pas entre plateformes.
- Windows préalimente L3 par le moteur natif ; Linux compose via HTTP. Mode qualification, sans homologation graphique de production.
- L'intégration utilise un adaptateur DB en lecture seule et injecte l'indisponibilité de NativeBridge.call. La sonde runtime au redémarrage reste exécutable. Le repli sur attestation persistée est qualifié séparément par la CI complémentaire ci-dessous.
- La distinction est levée par la qualification complémentaire 49471486688 : échec réel de la sonde au démarrage (PYTHONHOME invalide), repli authentifié, identité identique, attestation inchangée, rejet des attestations absentes ou falsifiées. D116 reste partielle pour les autres composants.

Aucun rejeu ni changement de main ou Jira.

## Clôture complémentaire — 15 décembre 2026

- CI 49471486688, commit 463fa3084adecfc8ae6eeb2ee8f1e55386b7eb23 : SUCCESS.
- Linux 152292705864 : 1/1, exitCode 1, authenticatedFallback=true, tamperedRejected=true, missingRejected=true ; identité aacb2350a4212fd4a5611d47919648f3beb5ccd5df3a2baeebd88926d6ae46fe.
- Windows 152292705281 : 1/1, exitCode 1, authenticatedFallback=true, tamperedRejected=true, missingRejected=true ; identité 32182e172345b17a09a598fbb3d7fd3b0256055d08ced712dea809a5db3eb388.
- Preuves complémentaires : intégration HTTP avec panne injectée du pont et test autonome de la sonde réellement défaillante. Pas de test HTTP combinant simultanément les deux pannes ; pas de garantie si les fichiers runtime ont disparu ou changé, car l'identité ne serait plus vérifiable. Aucun contournement de sécurité.
- CA91 : VALIDÉ ; R26-05 : CLOTURÉ dans ce périmètre. GAP26 et POR05 non clôturés par cette opération.
