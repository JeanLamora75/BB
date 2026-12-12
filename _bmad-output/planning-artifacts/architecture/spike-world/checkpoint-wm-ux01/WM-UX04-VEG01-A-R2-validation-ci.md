# WM-UX04 — VEG01-A-R2 : validation artistique et préparation qualification V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement l'illustration R2 puis demande le démarrage de sa qualification V2. La précédente génération ne comportait pas de véritables assemblages R2 : l'accord porte sur l'illustration, non sur des compositions qui n'existaient pas encore. Trois compositions locales sont produites dans la présente étape et présentées au porteur. Référence R1 : WM-UX04-REL02-cloture-et-VEG01-A-candidat.md (daa88d011a73fbe2550e74fbb7f033d5a4b0d521). R1 conservée localement.

## Production locale
BB-GFX V2 cartographique exploratoire, référence daa88d011a73fbe2550e74fbb7f033d5a4b0d521, recette VEG01-A adaptée aux chemins R2 uniquement. Illustration R2 originale RGBA 1254x1254 SHA-256 852f9a9e90881826431fa6bc65a1182f166948e6fcefcdf6bca2b5c90e248f08. Normalisation alpha seuil 8, recadrage proportionnel, Lanczos max 984 px, centrage RGBA 1024x1024, extrema alpha 0/255. RGB de l'illustration approuvée conservé hors normalisation. TER02-A vérifiée SHA-256 486bc15207b48f3a3f18367e28280cadfd5366c52d9b6a8486c891d8ed344cd0, référence visuelle uniquement ; aucune injection de texture ni correction chromatique supplémentaire. Pillow 12.3.0/NumPy 2.3.5. Fond B exact ff981fc6cdaee6da9a77a0eb28d3f953b505e6e80c0a82d3cf5c813dba680e83 ; masque 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755 ; calques REL01 5f152ee62b04e881ebd214b6aa30da3407c36808d5de7755bb5262e101b20c33 et REL02 df2168c7b5f347bcc00697cd2393aed1382b8c7aa3ca335464f9b5fe00aaf7b4. Empreintes contrôlées avant composition. Centre commun (350,866), décalage 4 px depuis R1, imposé par la recherche sous contraintes. Groupe : (557,354) 180 px, (305,770) 140 px, (350,866) 200 px. Positions expérimentales. Deux calques forêt/ombre recomposés indépendamment, identité RGBA pixel par pixel du calque composite. Zéro support alpha sur eau, 35 réserves de destination, cœurs REL01/REL02 alpha >100. Zéro modification hors support alpha. Les ombres faibles des reliefs peuvent se superposer.
Rendus :
- 140 px : 11914 pixels terrestres modifiés, SHA-256 d440eca5f89cc6be0b904f8462b113c54ee032697a09a6c80802f0ab200ce327
- 200 px : 22759 pixels terrestres modifiés, SHA-256 3814162780dda948a194d4560e50f8381620a9b982a121785939254c64f0af55
- groupe : 53399 pixels terrestres modifiés, SHA-256 4e08012e3247b713f954b66d403df13b91a1c8797f6210e25af2f8f356730459

## Publication et CI
Au HEAD daa88d011a73fbe2550e74fbb7f033d5a4b0d521, assets/world/vegetation et le manifeste R2 ne sont pas présents. Paquet local BB-VEG01-A-R2-arborescence.zip SHA-256 cab4b2554d99ae5eb8abde4db1a7ebbd0c7bff1cc4c2ae91ec8eb1586ece0568 ; archive BB-VEG01-A-R2-revue.zip SHA-256 913383377de73caefe71f6540053c37bd3b1fafa14e46653e71f4526a6849855 ; ZIP contrôlés. Quatre fichiers attendus :
- assets/world/vegetation/VEG01-A-R2.png : f332bc1ecba05f7c771d8c86b883745794447dc802e454a1dc2dc131b280b360
- scripts/world/v2/catalogues/veg01-a-r2.json : 6d705977c5fb12a8600ce3726cca2dc2a76c2e570919bf18f4674081cddec07d
- scripts/world/v2/compose_veg01_a_r2.py : b514099e1604bece61856f21c13be96a3a1885c962e22654245223a85268dfc7
- scripts/world/v2/manifests/veg01-a-r2.json : afaaee732284b76033d63988d6abec0dc96faaf6f67d33d1f694b6632389da56

Workflow .github/workflows/world-veg01-a-r2.yml préparé ; déclenchement automatique sur publication des quatre fichiers, pas sur création du workflow seul (évite échec en absence des fichiers). Vérifie les empreintes exactes, résolution V2, recomposition REL01 et REL02, masque et les dix PNG suivants :
- land-mask.png : 9988e9c680e5fbaef16a1032a1b2fafa15d451f7e1a903b64a5f362189143755
- overlay-140.png : c4d9d684abfec6b3fd3bb9ab7e7ad69408befc3b8dbee17d831cfe215aa91913
- overlay-200.png : 21687b04b353b18daa220129d64abc0a1bea07ab63a056c3adf7a3f30d084547
- overlay-groupe.png : f09bea7435a014117e6f57880117a007e6a932a7100af947301627f80148d28d
- forest-140.png : b3e8df060bddbb84c213f71ce0b39385b01ef20d78c386a0051f6ebece5f5d33
- forest-200.png : 52cd7e5ff379aab68865a033fe48cd561c1ac9fa840c525840d666dfa6c2d933
- forest-groupe.png : 981bfaffaa72f64e01c00b344f57cf6e5c09d1374e0dcd6bcb027e635f7458d7
- shadow-140.png : 25c55a552ca920d496986495a738246f00b276e76ccefde0f4dad33f5ec9029e
- shadow-200.png : 6583670fed7844b6288b7b162a20c9a3e7707d198c30932903a75d957bf38ce0
- shadow-groupe.png : de648e84f5d16c5714eddf693d58f981819fa6ca4f3c8275a8526acfa5774628

Statuts : illustration APPROVED, assemblages PENDING_HUMAN_REVIEW, technique PENDING_PUBLICATION_AND_CI. Aucune CI distante VEG01-A-R2 exécutée. Le fond WM-UX03 reste local ; la composition intégrale devra être vérifiée localement à partir des calques CI. Routes, runtime, zoom et performances non qualifiés. Aucun changement de main, Jira ou géométrie, aucun passage à VEG01-B ou VEG02.
