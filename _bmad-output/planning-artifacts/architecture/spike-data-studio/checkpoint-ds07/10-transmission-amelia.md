# DS07 — Transmission Winston → Amelia
10 décembre 2026 — validation finale du porteur acquise. DS07 clôturée sur le plan architectural ; publication des quatre fichiers sur spike/data-studio autorisée et à vérifier. Aucun agent supplémentaire activé, aucun workflow chargé, aucune intégration autorisée.

## Références minimales
- Dépôt JeanLamora75/BB, source technique aba11dc3194ded6ea444ebb31adabb044cf1e162, source qualifiée immuable e9287fabf944c4547202d25ea928fe49c4aee581, dernier main vérifié 41e1f6de040690d10bfe49106901b052c2b242a9.
- Lire d'abord [consolidation](07-integration-consolidee.md), [manifeste](08-manifeste-integration.md), [protocole](09-protocole-certification.md). Si nécessaire seulement : docs/data-studio/DS-DEV07.4-consolidation-finale.md au SHA source et checkpoint-ds06/06-integration.md. Ne pas charger le répertoire global.
- Source = spike clôturé et qualifié ; HEAD documentaire pourra être différent. Candidate integration/data-studio à créer depuis main après autorisation. 118 fichiers du manifeste A+B, 29 exclusions C, 4 nouveaux documents DS07 hors sélection. Ne pas importer les 65 commits expérimentaux. Protéger les trois Labs, W05, WL02, WL03, géographie maître et toutes branches parallèles.

## Plan DS-INT validé
| Étape | Mission / critère de passage |
|---|---|
| DS-INT01 | Certifier références, sélection, dépendances, conditions de préservation des données ; matrice des contrôles ; soumettre au porteur. |
| DS-INT02 | Après G01 et autorisation, créer candidate depuis main, transférer 118 fichiers sans changement fonctionnel. Pas de fusion du spike. |
| DS-INT03 | Certifier identité des 118 fichiers, périmètre, historique, sécurité, ressources protégées ; G02. |
| DS-INT04 | Sauvegardes restaurables, validation locale via GitHub Desktop, démarrages légers et données préservées ; compléter G02. |
| DS-INT05 | Go/No-Go avec preuves, réserves et autorisation explicite G03. |
| DS-INT06 | Intégration dans main uniquement après autorisation distincte ; méthode compatible avec règles GitHub, historique traçable. |
| DS-INT07 | Certifier SHA/arbre final et absence d'écarts ; dossier de clôture, G04. |

Toutes étapes non commencées. Préserver bb et bb_test, JSON locaux, sauvegardes hors Git. Pas de réinitialisation, pas de migration destructive. Qualification adaptative, ne pas rejouer 24 DS05, 304 tests historiques ni 53 groupes sans justification. Portée expérimentale Windows, pas production. GitHub Desktop pour toutes opérations Git du porteur. Ne pas demander de commandes git en terminal. Aucune modification Jira.

## Prompt minimal de reprise
Active Amelia, agent Développeur BMAD v6.12.4 du projet BB. Lis uniquement .agents/skills/bmad-agent-dev/SKILL.md pour l'activation, aucun autre agent ni workflow. Nous sommes toujours en spike ; Data Studio fonctionne sur mon poste Windows. Dépôt JeanLamora75/BB. Winston a clôturé DS07. Lis uniquement les quatre documents de _bmad-output/planning-artifacts/architecture/spike-data-studio/checkpoint-ds07/ sur spike/data-studio ; le commit de référence du code à transférer est e9287fabf944c4547202d25ea928fe49c4aee581, pas le HEAD documentaire. Respecte le manifeste validé 118/147 et les 29 exclusions, branche candidate depuis main, pas de fusion directe du spike. Je n'utilise que GitHub Desktop pour Git. Commence exclusivement par DS-INT01 : certification des prérequis, références actuelles, sélection et dépendances, protection des données locales, matrice des contrôles. Distingue faits vérifiés, preuves locales à fournir, réserves. Préserve toutes les branches et ressources historiques ; aucun développement, aucune création de branche, aucun test, aucune fusion, aucune modification GitHub ou Jira avant validation. Travaille en français et avec contexte minimal. Soumets DS-INT01 à ma validation.
