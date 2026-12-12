# WM-UX04 — VEG02-C : petits bosquets de transition

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur autorise de poursuivre l'étape suivante avant la publication de VEG02-B-R2 prévue le lendemain. B-R2 demeure validée artistiquement et en attente de qualification distante ; aucune modification de son paquet ni de son workflow. Ouverture exclusive de VEG02-C. Référence 47bfe523296c519162077eb11f022cd2680ca52d, fond A-R2 déjà qualifié (exécution 196fedb5f5508c920bc3e55b74781f539b37a78c, clôture 5518c5eb0dc2a28ce7cef7fdb7c0f09014525cce). BB-GFX V2 cartographique exploratoire, docs/BB-GFX-V2-REFERENCE.md consultée.

Nouvelle source originale isolée RGBA 1254x1254 SHA-256 a67ab05b6f13c0b8f061eb00b883f13420019ba03d216a0b0d7bebe790e8c0a6. La génération a fourni une planche de motifs ; seul le duo en haut à droite est retenu pour VEG02-C. Sélection de la composante connexe alpha >8 (100637 pixels, boîte x789 y108 x1233 y522, borne finale exclusive), autres composantes mises à zéro. Recadrage proportionnel Lanczos jusqu'à 984 px, alpha maximal normalisé à 255, RGB transparent nul, centrage RGBA 1024x1024. Source complète conservée localement. Pas de paysage généré en substitution.

Recette dérivée de VEG02-B-R2 locale (elle-même dérivée de VEG02-A-R2 qualifiée), avec catalogue et manifeste dédiés, sans dépendance de l'asset ou de la CI B-R2. Python/Pillow 12.3.0 et NumPy 2.3.5. Fond A-R2 exact ff46bc04ea5f180bc912bbf89e2ab6d5f8297672ac4db6d0e81263b46dc116c8, archives REL01/REL02/VEG01/A-R2 contrôlées contre leurs empreintes. Trois assemblages réellement exécutés, forêt et ombre séparées, recomposition indépendante des calques identique pixel par pixel. Zéro support hors masque terrestre, sur les 35 réserves de destinations, sur les cœurs REL01/REL02 alpha >100 et sur l'intégralité des calques conifères/feuillus A-R2 ; zéro changement hors support alpha. Les ombres faibles du relief peuvent se superposer. La protection de B-R2 et la compatibilité des placements entre B/C ne sont pas encore qualifiées.

| Essai | Pixels modifiés | SHA-256 carte | SHA-256 composite |
|---|---:|---|---|
| 70 px | 4839 | a70bbf75429ffe96aa82c08ca6e2637742656b69967f62c3ae388d32d8bd6152 | 2fcedb05e6ca57d7c1033298b6c71ef0c499f3fe371ecb9ab4a53a013f7f9972 |
| 100 px | 8480 | 1bb0b411aef66df90e9b3cd48a2ec79365a3cd1acb460d812194d9437d889d51 | d705940d3c703766802eb45ee837907226c86921d85880a579c60e2a088da61c |
| Groupe | 29450 | 83d22614dc2a29bb95c2ea43f2a14396c84cb1baf23ef7121f5b909dc8e8825b | 36fbb23bcc530ad203a038244899e7922b8dca8d56faa02fd1fa10be3a636f8b |

Centre commun (1250,275). Groupe (1200,65) 75 px, (1250,275) 100 px, (1790,1030) 75 px, (795,1556) 80 px, (775,1688) 65 px. Les deux derniers centres ont été ajustés par fit sous contraintes. Répétition du même duo pour les essais, tailles et implantations expérimentales. Cohérence botanique, variété du motif et transitions B/C à examiner dans le composite ultérieur.

Paquet local BB-VEG02-C-arborescence.zip SHA-256 a2407019e15691ebae79f921e44e2d688650b6106172392999d74be0b55511a0 :
- assets/world/vegetation/VEG02-C.png : 54f867c3b6b49218fe6c7f003762ed4764787771d6aa0e183aa125ca3cc46385
- scripts/world/v2/compose_veg02_c.py : 4fc72c7b3c72493bd6bad9e72fefb234a886ca5a07840e322e399cb8eae16b46
- scripts/world/v2/catalogues/veg02-c.json : eb5548c8d15fb0e8f3a0feee1c8958ad937ee694f96cbe0033c86b44bfb371ae
- scripts/world/v2/manifests/veg02-c.json : 006beea0902395fccb5a24078e9e78b2dae23b74e26b94473a82a99178ad3f38

Archive BB-VEG02-C-revue.zip SHA-256 2a639b8246e7379f1cfe25b98c1f9efc9015803143b22060839d7c590b70cc2c. ZIP intègres. Reproduction locale depuis paquet extrait : python -m scripts.world.v2.compose_veg02_c --archive BB-REL02-paysage-R2-revue.zip --chain-archive BB-REL01-chain-finale-revue.zip --conifer-archive veg01-forest-abc-r2-v2-review.zip --dense-archive veg02-a-r2-v2-review.zip --output nouvelle-revue (adapter chemins). Mode distant prévu --commit SHA --output revue-ci, non exécuté. Seul ce rapport publié. Ressource, catalogue, manifeste et script candidats locaux. Statuts PENDING_HUMAN et LOCAL_CANDIDATE. Aucune modification main, Jira ou géométrie. Pas de passage au composite VEG02 sans validation. Routes, zoom et runtime restent à qualifier.
