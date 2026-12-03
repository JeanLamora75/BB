# Protocole obligatoire de production graphique BB

Statut : validé par le porteur du projet le 1 décembre 2026.
Périmètre : tous les portraits composites, toutes les espèces et tous les genres, y compris les expérimentations.

## Règles normatives

| ID | Règle obligatoire |
|---|---|
| BB-GFX-01 | Utiliser systématiquement le PNG anatomique original comme image source. |
| BB-GFX-02 | Ne jamais demander à l'IA de recréer le mannequin. |
| BB-GFX-03 | Ajouter un seul composant graphique à la fois. |
| BB-GFX-04 | Interdire les modifications anatomiques. |
| BB-GFX-05 | Ne générer aucun élément supplémentaire. |
| BB-GFX-06 | Conserver le cadrage et les proportions. |
| BB-GFX-07 | Comparer informatiquement le résultat au gabarit original. |
| BB-GFX-08 | Extraire uniquement le composant ajouté. |
| BB-GFX-09 | Enregistrer le composant en PNG transparent 512 × 512. |
| BB-GFX-10 | Réaliser les assemblages exclusivement avec Python. |
| BB-GFX-11 | Afficher directement les véritables assemblages dans la conversation. |
| BB-GFX-12 | Obtenir la validation graphique du porteur du projet avant de poursuivre. |
| BB-GFX-13 | Ne jamais présenter une génération IA comme un assemblage. |
| BB-GFX-14 | Rejeter toute ressource non conforme. |

## Application et contrôles bloquants

1. Avant toute génération, ouvrir le véritable PNG de référence correspondant à l'espèce et au genre. Vérifier son identité et ses dimensions. Si le fichier est indisponible, arrêter et signaler le blocage. Une description textuelle ou une planche antérieure ne remplace pas l'image source.
2. Fournir cette image à l'outil d'édition graphique, en demandant exclusivement le composant cible. Pour la pilosité : mannequin chauve sans traits faciaux, torse nu, fond transparent, aucune armure, aucun autre ajout. Ne pas produire de planche de variantes à la place d'une édition individuelle.
3. Comparer les images après mise à l'échelle de contrôle ; vérifier ancrages, silhouette et différences hors zone cible. Ne pas prétendre que l'édition IA garantit une identité pixel à pixel. Rejeter une ressource non conforme.
4. Extraire uniquement le composant, conserver ses textures, créer le canal alpha et les masques de colorisation nécessaires. Le PNG original est immuable. Ne pas comprimer verticalement les coiffures pour forcer la marge ; adapter individuellement leur placement. Les cheveux passent devant les traits faciaux et les mèches longues peuvent passer devant l'armure.
5. Composer réellement les PNG par Python/Pillow, sans outil de génération d'images. Réutiliser les ressources existantes, notamment les armures. Contrôler les raccords et occultations. Pour la pilosité, tester quatre visages différents ; préserver les zones du nez et de la bouche, séparer barbe et moustache lorsque nécessaire.
6. Fournir les calques, le script reproductible et les résultats des contrôles. Afficher les véritables assemblages dans la conversation, avec liens vérifiés. Distinguer une source générée d'un résultat composé. Attendre la validation graphique avant de produire le modèle suivant. Aucun succès artistique ne peut être déduit du seul contrôle géométrique.

## Responsabilités BMAD

- Sally : production et qualité artistique.
- Winston : gabarits, ancrages et contraintes techniques.
- Amelia : extraction, détourage, masques et assemblages informatiques.
- Murat : conformité et non-régression.

Ces responsabilités sont des rôles de travail ; ne jamais prétendre qu'une revue indépendante ou un test a été exécuté si ce n'est pas le cas.

## Décisions et état de reprise

Le spike privilégie désormais les calques PNG transparents plutôt que le SVG pur pour les illustrations comics. Les anciennes règles SVG restent historiques et ne doivent pas être appliquées aux calques PNG. Le moteur de jeu définitif reste à implémenter ; aucun recours à l'IA lors de la composition des joueurs. Le gabarit humain masculin PNG original doit être retrouvé et vérifié avant chaque production. La marge de 118 pixels du mannequin a été acceptée ; les coiffures peuvent dépasser la réserve indicative sans déformation. Les deux couleurs d'équipe, l'équipement par poste et l'option d'affichage du casque restent inchangés.

Les 14 styles de pilosité (rasé inclus) restent l'objectif. Les anciens calques de pilosité non raccordés sont rejetés. La dernière référence individuelle de barbe courte a reçu une validation visuelle de son image source, pas de son extraction ni de son assemblage. La tentative de barbe de trois jours avec expressions et armures est rejetée. Reprendre par extraction et validation réelle de la barbe courte, puis produire la barbe de trois jours sur le véritable gabarit. Aucun fichier graphique n'est homologué par ce document.


## Renforcement obligatoire : édition locale et conservation des pixels

| ID | Règle obligatoire |
|---|---|
| BB-GFX-15 | Partir du véritable PNG original et limiter l’édition à la zone du seul composant cible. Extraire uniquement les pixels de ce composant, jamais une portion de mannequin redessiné. |
| BB-GFX-16 | Interdire toute génération IA du portrait final, y compris pour sa présentation ou son export. Toute preuve affichée provient directement de la composition Python. |
| BB-GFX-17 | Calculer et vérifier l’empreinte SHA-256 du gabarit original avant et après traitement. |
| BB-GFX-18 | Utiliser un masque local explicite et vérifier par comparaison RGBA que 100 % des pixels hors support alpha du composant sont identiques au gabarit de référence à résolution égale. Rejeter les différences anatomiques et les pixels de peau importés. |
| BB-GFX-19 | Présenter directement le calque isolé PNG RGBA 512 × 512 et le véritable assemblage Python, avec script reproductible et résultats des contrôles. Attendre la validation avant le composant suivant. |

L’édition graphique locale peut produire des différences imprévues : elle ne garantit pas l’identité des pixels. Le gabarit original reste immuable ; seuls les pixels du composant extrait sont composés avec Pillow. Aucun passage par l’IA graphique après assemblage. Les contrôles sur quatre visages restent obligatoires pour la pilosité.


## Qualité artistique et recalage des composants

| ID | Règle obligatoire |
|---|---|
| BB-GFX-20 | Interdire le remplacement des illustrations artistiques par des dessins procéduraux simplifiés. |
| BB-GFX-21 | Préserver les textures, volumes, ombres et détails de l’illustration source lors de l’extraction. |
| BB-GFX-22 | Autoriser le recalage géométrique du seul composant extrait, indépendamment du gabarit anatomique immuable. Une source anatomiquement non conforme reste rejetée comme portrait ; seule sa pilosité isolée peut être récupérée et contrôlée. |
| BB-GFX-23 | Contrôler la qualité artistique à résolution native et à 512 × 512 pixels. |
| BB-GFX-24 | Rejeter toute dégradation artistique significative même si les contrôles techniques sont conformes. |
| BB-GFX-25 | Utiliser exclusivement des composants homologués pour les tests de compatibilité lorsqu’ils sont disponibles ; sinon signaler le test bloqué. |


## Composition adaptative bouche et pilosité — règles approuvées

| ID | Règle obligatoire |
|---|---|
| BB-GFX-26 | Séparer barbe, moustache et favoris en calques indépendants. Les anciens calques fusionnés restent candidats tant que leur séparation n'est pas validée. |
| BB-GFX-27 | Normaliser les ancrages buccaux dans le repère du PNG original, versionné par gabarit et empreinte SHA-256 ; ne pas réutiliser les coordonnées SVG historiques. |
| BB-GFX-28 | Associer à chaque bouche un masque d'ouverture (intérieur, dents, langue) et un masque du composant essentiel (lèvres et ouverture). |
| BB-GFX-29 | Adapter localement le recouvrement par des masques propres à la bouche et au slot de pilosité, sans modifier les sources. |
| BB-GFX-30 | Interdire à la peau périphérique du calque bouche d'effacer la pilosité ; limiter son recouvrement aux zones essentielles explicitement validées. |
| BB-GFX-31 | Tester le produit cartésien des bouches et états de pilosité disponibles ; distinguer essais exploratoires et homologation ; bloquer en cas de ressources homologuées manquantes. |
| BB-GFX-32 | Préserver les textures originales des pixels conservés ; seules les valeurs alpha peuvent être adaptées à l'exécution. |
| BB-GFX-33 | Interdire toute déformation globale du visage ou redimensionnement de composant en composition. |
| BB-GFX-34 | Réaliser les adaptations et assemblages exclusivement par calcul Python/Pillow, sans IA graphique. |
| BB-GFX-35 | Séparer validation artistique individuelle et validation de compatibilité de chaque combinaison. |

Le [contrat de composition adaptative](ADAPTIVE-COMPOSITOR.md) précise les entrées, l'ordre de composition et les contrôles. B04 et les ressources fusionnées historiques restent candidates jusqu'à correction et validation.

## Composition adaptative des sourcils — règles approuvées

| ID | Règle obligatoire |
|---|---|
| BB-GFX-36 | Définir les ancrages de sourcils par paire d’yeux, versionnés par gabarit et version du calque oculaire. |
| BB-GFX-37 | Adapter indépendamment la hauteur et l’inclinaison de chaque sourcil, par transformation rigide sans redimensionnement. |
| BB-GFX-38 | Préserver les textures originales des sourcils et les sources immuables. |
| BB-GFX-39 | Empêcher les chevauchements incohérents avec les paupières ; protéger les pixels opaques des yeux et contrôler visuellement les raccords. |
| BB-GFX-40 | Tester chaque paire de sourcils avec les onze regards disponibles ; distinguer contrôles informatiques et validation artistique. |
| BB-GFX-41 | Effectuer les adaptations et assemblages exclusivement avec Python/Pillow, sans IA graphique. |

Le prototype S01 utilise onze profils manuels et des rotations rigides. L’homologation reste bloquée tant que les profils et les combinaisons n’ont pas été validés artistiquement et que les ressources sources ne sont pas homologuées. Aucun test géométrique ne vaut validation artistique.


## Sauvegarde pérenne — règles approuvées le 2 décembre 2026

| ID | Règle obligatoire |
|---|---|
| BB-GFX-42 | Produire une sauvegarde ZIP après validation artistique d'un lot complet (yeux, nez, sourcils, coiffures, etc.) ou sur demande explicite du porteur du projet. |
| BB-GFX-43 | Archiver les calques, masques, sources, scripts reproductibles, audits et assemblages. |
| BB-GFX-44 | Produire un manifeste SHA-256 des ressources validées. |
| BB-GFX-45 | Vérifier la présence effective des ressources sur GitHub après publication. |
| BB-GFX-46 | Ne considérer aucun composant comme livré tant que sa sauvegarde pérenne n'est pas vérifiée. |

La validation artistique individuelle reste obligatoire avant de passer au composant suivant ; la fréquence de production du ZIP ne modifie pas cette règle. Les ressources historiques et candidates restent séparées des ressources homologuées. Aucun fichier manquant ne doit être remplacé silencieusement par une version antérieure.

### Publication autonome
Tous les rôles BMAD sont autorisés et tenus de publier spontanément les ressources utiles, y compris les candidats explicitement identifiés. La publication individuelle ne déclenche pas automatiquement un ZIP : BB-GFX-42 reste applicable. Si une ressource ne peut être transférée ou vérifiée, signaler immédiatement le blocage, son impact et les fichiers concernés. Voir AGENTS.md et le contrat de référentiel.
