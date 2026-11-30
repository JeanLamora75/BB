# BB-SPIKE-001 — L06-A Statistiques individuelles (incrément expérimental)

Date : 30/11/2026. Branche exclusive `study/bb-spike-001`, aucune fusion main ni modification Jira.

## Responsabilités BMAD
- **John** : étude de faisabilité, pas de PRD/MVP/backlog approuvé.
- **Mary** : LRB6 anglais fait foi ; la traduction FR est un contrôle terminologique. L'attribution des points d'expérience, blessures infligées et complétions exige une traçabilité réglementaire dédiée.
- **Winston** : projection pure des événements du `Journal` v1, sans mutation du moteur, sans lecture du futur RNG.
- **Amelia** : `src/stats/individual.ts` ; `tests/individual-stats.test.mjs`.
- **Murat** : exiger CI sur SHA exact ; ne pas interpréter G3/G4 comme acquis.
- **Camille** : documentation des compteurs sûrs et des champs volontairement indéterminés.

## Périmètre livré et contrat
`individualStats(events, teams)` expose une projection sans hasard à `schema=bb-individual-stats-v1`.
Identité stable : ID numérique 0–15 pour équipe 0 et 16–31 pour équipe 1, et `rosterId` préfixé par équipe (ne pas confondre avec le numéro joueur). Tous les joueurs des deux rosters figurent au rapport, y compris sans action.

Comptabilisés lorsque le journal porte un auteur exact : déclarations d'actions avec ventilation, touchdowns, ramassages, réceptions toutes origines, jets de passe tentés, passes classées exactes (distinctes des passes complétées), jets de blocage, agressions, mises à terre subies, relances D6 par compétence ou équipe.
Les `block-reroll` sans auteur et les événements de blessure sans cause responsable vont dans `unassigned`, avec justification.

**Champs indéterminés et NON comptés** : `completedPasses`, `interceptions`, `injuriesCaused`, `starPlayerPoints` valent `null` (pas zéro). Le journal v1 ne garantit pas les liaisons causales pour les calculer sans risque. Aucun XP réglementaire n'est implicitement distribué à partir des jets `injury` ; ni simple `catch` assimilé à une passe complétée.

## Test et non-régression
Trois nouveaux tests de projection : actions et TD sans doublons, identités miroir et plusieurs drives, absence d'attribution et séquences de journal strictement contiguës.
Gates G0/G1/G2 restent partiels ou REWORK ; G3/G4 NON QUALIFIÉS. Aucun benchmark, navigateur ou campagne.

## Travaux complémentaires nécessaires avant clôture L06-A
1. Enrichir le journal par événements causaux de passe complétée et interception réussie, sans casser v1 ni altérer le moteur réglementaire.
2. Tracer la source et l'attribution réglementaire des sorties (agression, public, ballon, blocage), puis faire valider la convention de statistiques/XP par Mary.
3. Distinguer relances de blocage par acteur et les usages de compétences réellement déclenchés.
4. Revoir les règles de points d'expérience LRB6 pp. 25–26, sans MVP ni progression persistante.
5. Vérifier les résultats effectifs de CI au SHA final de cet incrément et compléter ici la preuve.
