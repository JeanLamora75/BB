# WM-UX04 — REL02-A-R2 : validation artistique et qualification V2

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

Le porteur valide explicitement REL02-A-R2 et ses assemblages Pillow à 240 et 320 px, puis confirme la publication. Validation artistique enregistrée. Référence WM-UX04-REL02-A-R2-candidat.md (067782f5b1a025af7e32858fb572ae260c1ea81c). Quatre fichiers présents au commit 595f7ba90dcc16af32ea0900a52b3b37086bddde, CI générale 48989863382 réussie. R1 reste une référence locale historique ; aucune affirmation de publication de R1. Le workflow .github/workflows/world-rel02-a-r2.yml déclenche la qualification spécifique sur cette branche et vérifie les empreintes exactes du paquet validé, sans modifier les ressources :

- assets/world/hills/REL02-A-R2.png: d1f9993b40c70d2603fb60a3225fe46a488c3d328847d15a9b26a16f933e79e0
- scripts/world/v2/compose_rel02_a_r2.py: 73b85ca53dc5b1abcd5100061b43d4342eaaca5ee6aca336fc2a7412377061d6
- scripts/world/v2/manifests/rel02-a-r2.json: 1cd95ad89cabee8833ae5e6200ddabdc4bf2804cd8dfacce7cbbff5939a9530a
- scripts/world/v2/catalogues/rel02-a-r2.json: c19545c0ec19784e73a544cfdc954402480f7c91129f28a5965f1a464f375690

Résolution V2 au commit exact, recomposition de la chaîne REL01 au commit 6f26cc2c3831656583c7499e7e39268435938264 et contrôle de son empreinte, calques 240 et 320 px, masque et 35 réserves de destinations. Empreintes attendues des calques : cd266b3105e74ef24112a2d1e01675b46497a61b4118b1659abdae5cef4a3a74 et a6216925867dd85682603a1f491c4d8bb7f4bd0764ade637548cd52462f69543. Rendus locaux approuvés : fee6b156cd8c7701db4666bb432173139a379abdc97e671d5acf1c8b89e8c83e et 32081b695de58ae383423ae5b453d13f5787aa1de19cf05ec76d21e9b0cbba81. Qualification spécifique à contrôler avant clôture. CI du calque uniquement, fond WM-UX03 encore qualifié localement. Pas de qualification du runtime, des routes, des autres tailles ni des compositions de plusieurs collines. Aucun autre composant engagé. Aucune modification main, Jira ou géométrie. Statuts artistique APPROVED, technique PENDING_CI.
