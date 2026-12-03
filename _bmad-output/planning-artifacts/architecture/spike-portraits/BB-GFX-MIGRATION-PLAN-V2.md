# Migration BB-GFX V1 vers V2
Statut : plan approuvé ; aucune migration exécutée.
Référence : [pipeline V1 et certification](BB-GFX-PRODUCTION-PIPELINE.md).

M0 : figer les références V1 (scripts, manifestes, workflow et preuves). P06-v2 : source 81d73e67d4ff1a8a9de3ba7fcc3406c204075ad0, run 46931982113, artefact 15632973654, sauvegarde 9d6ca088291d77f66c1d25c1d02a12911e152773 ; neuf tests rapportés réussis. Vérifier les références lors de la certification, pas de nouvelle exécution prétendue ici.
M1 : socle V2 indépendant sous scripts/portraits/v2, contrats versionnés, résolution et stratégie commune.
M2 : reproduire les sorties V1 avec paramètres équivalents, comparer RGBA pixel par pixel, expliquer et approuver toute différence ; conserver protections nez/bouche et tests historiques.
M3 : premier nouveau type tatouage ; reprise T03 après vérification des octets sources et preuves. [Audit T03](T03-CANDIDATE-AUDIT.md) indique conservation locale, non-publication vérifiée et validation en attente ; ne pas déclarer livré ni produire T06 avant levée des gates.
M4 : étendre aux marques, traits faciaux, ornements, équipements, couleurs, présentation et anatomies ; certification par famille.
M5 : catalogue unifié, référencer les ressources existantes et leurs statuts, sans les redessiner. Les 91 entrées historiques SVG candidates ne sont pas les PNG homologués ; migration explicite des IDs, chemins et révisions, aucun remplacement silencieux. Ne pas supprimer les preuves, ressources historiques ou scripts de préparation. SC13 reconstruction Pillow reste à confirmer visuellement.
M6 : bascule explicite après non-régression et certification du périmètre engagé ; conserver V1 utilisable et possibilité de retour.

Les gabarits et ancrages SVG ne sont pas convertis implicitement en PNG. Préserver l'original natif et la provenance. Aucune régénération systématique du catalogue, aucune homologation rétroactive. Les nouvelles espèces nécessitent un gate géométrique et artistique propre. Pas de fusion main, ni mutation gameplay ou Jira dans ce plan.
