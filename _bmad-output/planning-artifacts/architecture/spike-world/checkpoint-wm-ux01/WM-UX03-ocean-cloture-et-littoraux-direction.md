# WM-UX03.1 — Clôture et WM-UX03.2 — Direction artistique des littoraux

Sally — UX Designer BMAD | 12 décembre 2026 | Spike

## WM-UX03.1 — Clôture
Le porteur a explicitement validé la matière océanique R2 et demandé la clôture de WM-UX03.1 et le passage exclusif à WM-UX03.2. Validation enregistrée ici. GO exploratoire sur R2, sans homologation runtime.
Production V2 : 1fb7af5cbd134a637be6fe7a43fa2b58e3cc15d1, CI 48968561287 et non-régression 48968561281 réussies selon WM-UX03-eaux-R2-preuves.md (ee96ef30b10b67a42820713a66df6116236b2215). R1 conservée. R2 : 1860×1800, SHA-256 b1a7d6795aced7c14efa6b2d2b8b99e60134c07af5907286a3632e8d85e590df. Terres R3 et géométrie préservées. Réserves sur le zoom et la classification des eaux maintenues.

## WM-UX03.2 — Validation de la direction artistique
Après les essais locaux Pillow R1, le porteur a demandé « Valider le principe et faire une R2 plus ambitieuse ». Une image conceptuelle générée par IA lui a été présentée, puis il a répondu « Ok je valide cela a l'air chouette ». Cet accord valide la direction visuelle : plages dorées irrégulières, caps rocheux texturés, eaux turquoise peu profondes, écume blanche localisée, continuité picturale avec les sols. L'image IA n'est pas une composition V2 et n'est pas une ressource géographique conforme. Elle ne doit pas être substituée au masque ou aux textures qualifiés. Son contour et ses pixels ne constituent pas une référence géométrique.

Le prochain candidat doit être produit par Python/Pillow V2 à partir des sources immuables et de l'océan R2 qualifié ; couches de littoral séparées, modification limitée aux rives, géométrie et réseau routier inchangés, pas de classification hydrographique inventée. Présenter le rendu réel pour validation avant clôture WM-UX03.2. Les essais locaux précédents ne sont pas certifiés par CI. Pas de passage à WM-UX03.3, aucun changement main/Jira/portraits. Pas d'animation.
