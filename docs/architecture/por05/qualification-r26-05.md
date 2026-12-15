# POR05 — R26-05 / CA91

Statut : preuve d'intégration HTTP Linux/Windows acquise ; clôture intégrale réservée.

CI 49398001638 (lecture L3), 49399600919 (redémarrage), 49470772488 (configuration), 49470772509 Linux et 49471130352 Windows (HTTP natif, octets/ETag identiques, 0 appel au pont pendant panne injectée).

- Linux : job 152290267200, 26 671 octets, renderId `6a4bbd0dbbeb89e3251c54b7261e7f3f4bbf0b78e90f77528d4d3db5d668cced`.
- Windows : job 152291502126, 26 866 octets, renderId `91a7f0cfac9a1c6c139c4e51cfe20b4491ed0f167e5641ad4929c821bc232d9f`.
- Les comparaisons d'octets et ETag sont effectuées avant/après redémarrage sur chaque plateforme, pas entre plateformes.
- Windows préalimente L3 par le moteur natif ; Linux compose via HTTP. Mode qualification, sans homologation graphique de production.
- L'intégration utilise un adaptateur DB en lecture seule et injecte l'indisponibilité de NativeBridge.call. La sonde runtime au redémarrage reste exécutable. Le chemin de repli sur attestation persistée lors d'un échec réel de cette sonde n'est donc pas couvert de bout en bout.
- CA91 et R26-05 restent ouverts sur cette distinction ; D116 couvre également les autres composants et ne peut pas être clôturée sur CA91 seule.

Aucun rejeu ni changement de main ou Jira.
