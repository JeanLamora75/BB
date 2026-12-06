# NAIN-03D — Qualification exploratoire globale

Source de référence : ae40223fb957160e14e7b44a3d27ada592b00509.

Reproduction depuis une copie des ressources : `python scripts/portraits/v2/dwarf/nain-03d/verify.py . output/nain-03d` (Pillow et NumPy). Les deux fichiers selection-source sont les sélections historiques ; rules.json consolide les 12 C, 18 D et 21 N explicitement approuvées par le porteur. Les règles faciales sont lues dans face-v1.json.

11 880 portraits RGBA calculés et hachés ; seuls 33 comparatifs représentatifs sont archivés en PNG. Le CSV contient les SHA-256 des pixels RGBA, non des fichiers PNG. Les contrôles portent sur les supports des adaptations, la préservation des zones protégées et de l’alpha, et la reproduction des 1 080 visages historiques. Ils ne constituent pas une homologation du moteur officiel V2 ni une revue visuelle exhaustive. Les coiffures, carnations et recolorations ne font pas partie de cette étape.

Exception connue : entrée autoréférente du registre NAIN-02H ignorée ; aucune correction silencieuse du registre. Aucune modification du dépôt distant.
