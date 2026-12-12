# WM-UX04 — REL01-C-R2 : validation artistique et qualification V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement REL01-C-R2 et son assemblage Pillow à 360 px, et confirme avoir publié le paquet. Accord artistique enregistré. Référence : WM-UX04-REL01-C-R2-candidat.md (2381404566f1794eb84194619662b0fafeeea84c). Publication des quatre fichiers confirmée au commit 1a4fe633ff7694575f829f50aa65c9d9008953bd ; sourceOriginalSha256 conforme à la provenance documentée. CI générale 48983963124 réussie, mais ne constituant pas une qualification spécifique C. Assemblage local approuvé SHA-256 0fc429fe56a04cd8d1ecf94f5defbaea20112d6d7ce5f5f851426c3ff40557dd ; calque 35a2617868b93040d524ca90a088952846134c4ab633cb37077b5570a8c71cda. 59530 pixels terrestres modifiés selon le rapport de revue, zéro pixel aquatique ou hors support alpha, 35 ancres protégées.

Workflow .github/workflows/world-rel01-c-r2.yml : déclenché par sa propre publication et par les changements des quatre fichiers sur la branche dédiée. Vérification des SHA-256 du paquet original, résolution V2 au commit exact, composition 360 px, contrôle des empreintes du calque et du masque, préservation des sources A/A-R2/B, de la géométrie et des portraits. Les empreintes attendues sont celles du rapport candidat, sans modification :

- assets/world/mountains/REL01-C-R2.png: 39fb7843d253a41e5e76e7b995f8be843ac80f2ec58b113044208f6acae97a3a
- scripts/world/v2/compose_rel01_c_r2.py: 67ca93860f71b55b801cdb70016af60516d000d37743ccd63f7619dbe75d40ea
- scripts/world/v2/manifests/rel01-c-r2.json: 0af71a2ece5cea4426057f5d4d21dc5832c5098a4def63b9516629332e814f5c
- scripts/world/v2/catalogues/rel01-c-r2.json: 95a07b032fbda4c0180e3618b73699b13acaba9cff085c4631913eb5c0b4dc78

Qualification spécifique à contrôler avant clôture. Le fond WM-UX03 eaux intérieures R2 reste local ; la CI du calque ne qualifie ni ce fond, ni la chaîne mixte, ni le runtime. Aucun autre composant engagé. Aucune modification main, Jira ou géométrie. Statuts artistique APPROVED, technique PENDING_CI, compatibilité PENDING.
