# BB-GFX Production Pipeline V2 — architecture
Statut : architecture approuvée par le porteur le 3 décembre 2026 ; implémentation et certification non réalisées.
Auteur : Winston, BMAD v6.12.4. Branche : docs/spike-portraits-architecture.

## Référentiel
Les contrats [Architecture Spine](ARCHITECTURE-SPINE.md), [ancrages](ANCHOR-CONTRACT.md), [équipements](EQUIPMENT-CONTRACT.md), [compositeur adaptatif](ADAPTIVE-COMPOSITOR.md), [pipeline V1](BB-GFX-PRODUCTION-PIPELINE.md) et [BB-GFX-01 à 46](GRAPHICS-PRODUCTION-PROTOCOL.md) restent en vigueur. Aucun document historique n'est remplacé. En cas de conflit, bloquer et soumettre une décision explicite ; le protocole PNG prévaut sur les anciens guides SVG dans le spike.

## Invariants V2-ARCH-01 à 15
1. Point d'entrée unique de production.
2. Toutes les familles du registre couvertes à terme.
3. Extensibilité par catégorie, espèce, genre et gabarit versionné.
4. V1 et preuves certifiées intactes.
5. Traçabilité de BB-GFX-01 à 46.
6. Assemblages exclusivement Python/Pillow.
7. Calculs volumineux dans GitHub Actions.
8. Reproductibilité par commit, manifeste résolu, versions et empreintes.
9. Sauvegarde durable vérifiée.
10. Reprise sans historique intégral du chat.
11. Statuts technique, artistique, compatibilité et publication indépendants.
12. Données transmises au modèle limitées au nécessaire.
13. Identité visuelle et ressources existantes préservées.
14. Dépendances légères figées ; aucun uv.
15. Aucun portrait final ni preuve générée par IA.

## Architecture et frontières
Sally produit un candidat artistique ; le dépôt conserve sources, calques, masques et manifestes ; la CI résout, compose, contrôle, archive et publie ; le porteur valide artistiquement ; Murat certifie séparément. Un seul agent principal par conversation. La V2 est un outil de production, pas le moteur runtime ni un mécanisme de gameplay. Les palettes, équipements et préférences de rendu ne modifient pas silencieusement l'ADN. Les ressources candidates ne sont pas assimilées à des homologuées.

Socle commun : catalogue, registre, contrats, résolution, intégrité, géométrie, masques, palettes, composition, scénarios, validation, rapports et archives. Stratégies spécialisées réutilisables ; ne pas multiplier les scripts par candidat. Configuration déclarative, aucun code arbitraire. Python 3, Pillow, JSON, JSON Schema, SHA-256, zipfile, unittest et GitHub Actions ; versions exactes à verrouiller, Pillow 11.3.0 conservé pour la régression CI V1.

## Index documentaire
- [Registre](BB-GFX-COMPONENT-REGISTRY-V2.md)
- [Contrats de données](BB-GFX-DATA-CONTRACTS-V2.md)
- [Composition](BB-GFX-COMPOSITION-CONTRACT-V2.md)
- [QA et BB-GFX](BB-GFX-QA-CONTRACT-V2.md)
- [Migration](BB-GFX-MIGRATION-PLAN-V2.md)
- [Contexte et reprise](BB-GFX-CONTEXT-OPTIMIZATION.md)
- [Implémentation et acceptation](BB-GFX-IMPLEMENTATION-PLAN-V2.md)

Décisions ouvertes : priorité cicatrice/encre, peintures personnelles/sportives, mapping poste/profil, occultation fine des casques, migration SVG/PNG, ancrages des nouvelles espèces, format runtime. Aucun roster final ni règle de gameplay déduits. Aucun code ni test exécuté par cette spécification.
