# QA BB-GFX V2 — traçabilité normative
Statut : exigences de certification, aucun contrôle V2 exécuté.
Source normative : [BB-GFX-01 à 46](GRAPHICS-PRODUCTION-PROTOCOL.md). La présente matrice ne remplace ni ne réduit le protocole.

| Règle | Preuve / contrôle |
|---|---|
| 01 | original PNG réel identifié |
| 02 | aucune recréation IA du mannequin |
| 03 | manifeste d'un seul nouveau composant |
| 04 | anatomie inchangée, comparaison et inspection |
| 05 | absence d'éléments supplémentaires |
| 06 | cadrage et proportions conformes au template |
| 07 | comparaison informatique original/résultat |
| 08 | extraction du seul composant |
| 09 | PNG RGBA transparent 512x512 |
| 10 | assemblage Python reproductible |
| 11 | affichage direct des véritables assemblages |
| 12 | validation du porteur avant candidat suivant |
| 13 | provenance Python des preuves |
| 14 | rejet explicite des ressources non conformes |
| 15 | édition locale, aucune peau importée |
| 16 | aucun portrait final/présentation/export IA |
| 17 | SHA-256 original avant/après |
| 18 | masque local, zéro différence RGBA hors support |
| 19 | calque isolé, assemblage, script et contrôles présentés |
| 20 | aucune substitution procédurale simplifiée de l'art |
| 21 | textures, volumes, ombres et détails préservés |
| 22 | recalage du seul composant, original immuable |
| 23 | revue native et 512 |
| 24 | rejet des dégradations artistiques |
| 25 | compatibilité sur homologués ou BLOCKED |
| 26 | barbe/moustache/favoris séparés |
| 27 | ancrages buccaux PNG versionnés et empreinte |
| 28 | masques ouverture et essentiel de bouche |
| 29 | recouvrements locaux par bouche/slot |
| 30 | peau périphérique bouche ne masque pas pilosité |
| 31 | produit cartésien bouches/états pilosité |
| 32 | textures conservées, adaptation alpha seule pour pilosité |
| 33 | pas de déformation globale ni redimensionnement en composition |
| 34 | adaptations et assemblages Python/Pillow |
| 35 | validation artistique et compatibilité séparées |
| 36 | ancrages sourcils par paire d'yeux versionnée |
| 37 | hauteur/inclinaison indépendantes, rigides sans échelle |
| 38 | textures sourcils et sources immuables |
| 39 | protection yeux, contrôle chevauchements et raccords |
| 40 | chaque paire de sourcils avec les onze regards disponibles |
| 41 | adaptations et assemblages Python/Pillow |
| 42 | ZIP homologué fin de lot validé ou demande explicite |
| 43 | sources, calques, masques, scripts, audits, assemblages archivés |
| 44 | manifeste SHA-256 ressources validées |
| 45 | présence et empreintes distantes vérifiées |
| 46 | aucune livraison sans sauvegarde pérenne vérifiée |

Chaque règle : PASS, FAIL, NOT_RUN, NOT_APPLICABLE (motif), BLOCKED (dépendance), PENDING_HUMAN. Aucun PASS sans preuve exécutée ; contrôles artistiques humains, pas inférés de pixels. Statuts technique, artistique, compatibilité et publication indépendants.

## Scénarios
Pilosité : matrice cartésienne bouches/états. Sourcils : onze regards ; ressources manquantes bloquent l'homologation. Tatouage : quatre portraits, cinq axes distincts, carnations claires/intermédiaires/mates/foncées, occultations cheveux/pilosité/cicatrices/équipement selon compatibilité. Cicatrices et peintures : reliefs, couleurs, zones et occultations. Cheveux : ancrages, oreilles, accessoires et équipements. Ornements : profondeur et position. Armures/maillots : gabarits, deux couleurs équipe. Casques : visible/masqué, restauration et couleurs. Palettes : zones non concernées inchangées. Anatomies : cadrage, ancrages, compatibilité explicite ; cadres/fonds : clipping et lisibilité. Matrices exhaustives lorsque prescrites, ciblées sinon ; ne jamais certifier les combinaisons non testées.

Tests négatifs : fichier absent, SHA incorrect, PNG invalide, incompatibilité, masques incohérents, chemin hors dépôt, cycle, écrasement, composant invisible lorsque visibilité requise, homologation sans approbation. Régression P06-v2 et tests V1. La CI verte ne vaut ni validation artistique ni livraison. Le porteur approuve la révision exacte ; Murat certifie séparément. Toutes preuves conservées, affichage compact sans supprimer les preuves exigées.
