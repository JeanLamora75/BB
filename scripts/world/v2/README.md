# Extension cartographique BB-GFX V2 — TER01

Périmètre exploratoire : une source artistique A, opaque RGBA PNG 1024×1024, une mosaïque 2×2 sans redimensionnement. Pas de modification des portraits, du registre global, du runtime, de main ni de Jira. Le résolveur V2 existant (_git, _blob, _json_blob, _resource, write_resolved) est réutilisé ; le contrat terrain est isolé car le compositeur portrait impose 512×512. Ce n'est pas une homologation normative générale. La règle anatomique BB-GFX-09 (512×512 transparent) ne peut pas s'appliquer littéralement au terrain demandé : extension exploratoire explicitement distincte, validation normative à confirmer. Les preuves de provenance, intégrité, composition Pillow et revue humaine restent exigées.

## Reprise Sally

1. Depuis un clone de spike/world-map-ux, installer les dépendances V2 : `python -m pip install -r scripts/portraits/v2/requirements-contracts.txt numpy`.
2. Produire et déposer par transfert binaire autorisé la véritable source artistique `assets/world/textures/TER01-A.png`, RGBA opaque, 1024×1024. Committer cette source sur la branche dédiée. Aucun PNG Base64 dans le contexte. Le catalogue livré est volontairement pending-source : aucun SHA fictif.
3. Depuis la racine, avec le SHA complet du commit source, exécuter `python -m scripts.world.v2.ter01 prepare --commit SHA_SOURCE`. Reporter exactement le JSON stdout dans `scripts/world/v2/catalogues/ter01.json` (UTF-8), committer le catalogue. Le manifeste est `scripts/world/v2/manifests/ter01.json`. Le commit final doit contenir source, manifeste, catalogue et extension.
4. Annoncer moteur BB-GFX V2 cartographie exploratoire, SHA final exact, manifeste et catalogue, puis lancer `python -m scripts.world.v2.ter01 produce --commit SHA_FINAL --output ter01-review`. Le dossier de sortie doit être inexistant, parent existant. Aucun accès réseau, ni lecture de ressources depuis le worktree.
5. Ouvrir les vrais fichiers texture.png (source inchangée), mosaic.png (2048×2048), composition-evidence.json (SHA-256, identité des quadrants, mesures descriptives des écarts aux bords, statuts indépendants). Vérifier les raccords et répétitions à taille réelle. Les métriques ne certifient pas un raccord artistique. Présenter les vrais PNG au porteur, attendre validation. Ne pas déclencher CLEAN-06 sur main sans autorisation distincte.

## Qualification

`python -m unittest scripts.world.v2.tests.test_ter01 scripts.portraits.v2.tests.test_compositor scripts.portraits.v2.tests.test_resolution scripts.portraits.v2.tests.test_contracts -v`

Tests synthétiques uniquement, aucune texture artistique produite par Amelia. La CI de branche exécute ce périmètre et la non-régression V2. Pas de statut de succès sans résultat effectivement observé. La variante B et les autres biomes restent hors périmètre.
