# WM-UX04 — REL01-A-R2 : validation de l'assemblage et préparation CI

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement le véritable assemblage REL01-A-R2 à 360 pixels et indique avoir publié les fichiers. Validation artistique de l'illustration et de l'assemblage local enregistrée. Référence : WM-UX04-REL01-A-R2-validation.md (f524e1f9509c956b1aa65e87c7db622a0309238b). Le PNG assemblé approuvé conserve son SHA-256 14e73028e49b316f6bee2919768b44cae1c92c83be1d91dd01df8bbe6d51e79a.

Contrôle distant : au HEAD f524e1f9509c956b1aa65e87c7db622a0309238b de spike/world-map-ux, les quatre fichiers R2 sont absents ; seule la version A est présente. Le PNG R2 n'est pas non plus visible sur main lors du contrôle. Impossible de lancer une qualification conforme sur les fichiers R2 absents. Aucune présomption de publication ni de réussite de CI. Archive locale BB-REL01-A-R2-arborescence.zip vérifiée (ZIP intègre, SHA-256 deee28b5c9328a671209e0e71e1a4e51729b448ceee20c5e3393b918cbc902d8). Empreintes attendues :

- assets/world/mountains/REL01-A-R2.png: ddf104fc0f5887a9a158b7a1f29e9ce65b36e2a5e594d522f9a8d5967b72f167
- scripts/world/v2/compose_rel01_r2.py: a6021764e0368342521db7a267267a51876d0ac01fd9af07aa8545514017cbfc
- scripts/world/v2/manifests/rel01-a-r2.json: db46a0e7192755a534178dd9dc766568cd11c0cf97e3901fe1e16e1f8adf5c66
- scripts/world/v2/catalogues/rel01-a-r2.json: fb3dacbdca626f6167b0d31ecdb2d80eacff20cdad4e1dbd6ddf1580963b201c

Workflow .github/workflows/world-rel01-a-r2.yml préparé : déclenchement push de ces fichiers sur la branche dédiée, ou dispatch autorisé limité à cette branche ; contrôle des quatre SHA-256 avant la composition avec le résolveur V2 au commit exact. Aucun déclenchement de production tant que les fichiers ne sont pas publiés. Le résultat distant concerne le calque de 360 px ; le fond approuvé eaux intérieures R2 reste local et sa qualification distante est réservée. Aucune modification du PNG A, de main, Jira, routes ni géométrie. REL01 reste ouvert, statut artistique APPROVED, technique PENDING_PUBLICATION_AND_CI, compatibilité PENDING.
