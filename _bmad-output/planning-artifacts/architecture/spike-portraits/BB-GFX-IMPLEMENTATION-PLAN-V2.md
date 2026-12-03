# Plan d'implémentation BB-GFX V2
Statut : plan approuvé dans son orientation ; pas de code, Jira ni certification dans cette publication.

## Organisation proposée
scripts/portraits/v2 : cli, registry, catalog, contracts, resolver, compositor, geometry, masks, palettes, scenarios, validation, reporting, archive, strategies, tests. Modules logiques, pas obligation de créer un fichier par responsabilité. V1 inchangée. CLI cible : python -m scripts.portraits.v2.cli produce --manifest <manifest> --output <sortie> ; validate, compatibility, verify, archive, resume. Aucun écrasement. Dépendances figées, aucun uv.

## Phases et chantiers
1. Fondations P0 : V2-01 registre, 02 schémas, 07 géométrie/ancrages.
2. Moteur P0 : 03 composition PNG, 04 compatibilité V1, 06 occultations, 20 non-régression/certification.
3. Industrialisation P0 : 05 CI unitaire, 16 publication/reprise, 17 contexte.
4. Marques et visage P1 : 08 marques/peintures, 09 traits/sourcils, 15 matrices.
5. Ornements et équipement P1 : 10 cheveux/pilosité, 11 ornements, 12 armures/casques/maillots, 13 palettes, 14 identité sportive et présentation, 19 migration catalogue.
6. Extensions P2 : 18 anatomies fantastiques, autres espèces/genres et certification finale.
Priorités techniques indicatives, pas tickets Jira. Winston spécifie, Amelia implémente, Murat certifie, Sally reprend les candidats, chacun séparément. Reprise T03 après certification des fondations, CI et stratégie tatouage, non après toutes les espèces.

## CI, cycle et archives
Demande unique : commit exact, manifeste candidat, productionId, révision, version moteur, profil. Push ciblé principal ; workflow_dispatch optionnel si disponible (connecteur actuel ne l'expose pas). Refuser demande ambiguë ou multi-candidat ; contrairement à la V1, ne pas boucler sur tous les manifestes. Checkout exact, installation figée, tests/régression, résolution et contrôles, composition, preuves et audit, artefact, publication durable, vérification distante. Empêcher récursion sur commit de preuves. Concurrence : pas de force push, échec explicite en cas de conflit, idempotence ou tentative tracée. Aucun écrasement.
Cycle : planifié -> candidat artistique -> sources publiées vérifiées -> production technique -> validation artistique -> compatibilité -> publication définitive -> homologué. Statuts indépendants, approbation humaine liée à la révision ; échec bloque transition. Sources candidates publiables sans homologation.
Sorties proposées production/runs/<commit>/<production-id>/ : manifest.resolved.json, audit.json, audit-summary.json, SHA256SUMS, layers/, masks/, previews/component.png et assemblages.png, portraits/, references/, compatibility/. Artefact CI temporaire distinct de la preuve individuelle pérenne et du ZIP homologué fin de lot/demande BB-GFX-42. ZIP autonome avec sources, scripts, calques, masques, audits, assemblages et empreintes ; CRC et vérification distante. Référencer sources canoniques sans duplication superflue.

## Critères d'acceptation
| ID | Critère |
|---|---|
| AC-01 | un manifeste, un candidat |
| AC-02 | SHA gabarit incorrect bloqué |
| AC-03 | ressource absente bloquée |
| AC-04 | incompatibilité rejetée |
| AC-05 | format/dimensions invalides rejetés |
| AC-06 | zéro différence hors support autorisé |
| AC-07 | zones protégées intactes selon profil |
| AC-08 | sources immuables |
| AC-09 | ancrages obligatoires contrôlés |
| AC-10 | contradictions/cycles rejetés |
| AC-11 | quatre vrais assemblages lorsque requis |
| AC-12 | cinq axes distincts lorsque requis |
| AC-13 | planche exclusivement Pillow |
| AC-14 | matrices obligatoires indépendantes |
| AC-15 | couleurs limitées aux masques/rôles |
| AC-16 | retrait casque restaure composants compatibles |
| AC-17 | régression V1 reproductible |
| AC-18 | ZIP intègre et empreintes vérifiables |
| AC-19 | publication distante vérifiée avant livraison |
| AC-20 | reprise dans un nouveau chat |
| AC-21 | aucun transfert manuel Base64 au nominal |
| AC-22 | aucun catalogue intégral chargé dans ChatGPT |
| AC-23 | PASS technique ne vaut pas homologation |
| AC-24 | catégorie ajoutable par configuration si stratégie existante |
| AC-25 | statut traçable des 46 règles |

Les tests négatifs et matrices du [contrat QA](BB-GFX-QA-CONTRACT-V2.md) sont obligatoires. Les décisions ouvertes listées dans [architecture](BB-GFX-PIPELINE-V2-ARCHITECTURE.md) doivent être levées selon les phases ; aucune certification globale avant preuves. Risques : transfert source, saturation résiduelle, croissance stockage, conflits de publication, SVG/PNG, régression, explosion combinatoire, qualité artistique. Mesurer CTX-A à F après socle et tatouages.
