# PL07.3 — 40 critères d'acceptation validés

Tous restent à démontrer au niveau de la solution de production ; les preuves du spike ne valent pas recette applicative.

## Persistance et contrat

- CA01 — Les 44 champs existants de players sont conservés.
- CA02 — Les trois modes de portrait sont correctement distingués.
- CA03 — Le contrat JSONB est validé par un JSON Schema versionné.
- CA04 — Les états ambigus existants sont détectés avant migration.
- CA05 — L'espèce et le sexe sont contrôlés par rapport aux données métier.
- CA06 — Les identifiants et révisions graphiques sont immuables.
- CA07 — Les anciennes ressources restent accessibles sans connexion GitHub.
- CA08 — Les configurations incompatibles sont refusées.
## Génération et diversité

- CA09 — La génération de configuration est indépendante de la création des autres données du joueur.
- CA10 — Aucune image n'est obligatoirement composée à la création.
- CA11 — Les composants obligatoires et facultatifs sont respectés.
- CA12 — Les palettes sont compatibles avec les composants sélectionnés.
- CA13 — Les probabilités de génération sont configurables.
- CA14 — Une configuration existante peut être rejouée sans nouveau tirage.
- CA15 — La différenciation morphologique au sein d'une équipe est prise en compte.
- CA16 — Aucun catalogue masculin ne remplace automatiquement un catalogue féminin absent.
## Composition et reproductibilité

- CA17 — Python/Pillow V2 est l'unique moteur de composition.
- CA18 — Les quatre catalogues masculins sont compatibles avec le service.
- CA19 — Le contrat accepte les huit combinaisons espèce/sexe.
- CA20 — Deux workers sont utilisés par défaut et leur nombre est configurable.
- CA21 — Les workers peuvent être entièrement redémarrés.
- CA22 — Les pixels et PNG restent identiques sur le corpus de référence à environnement figé.
- CA23 — Les changements d'équipe ne modifient pas l'identité visuelle intrinsèque.
- CA24 — Les temps de composition et d'encodage sont mesurés séparément.
## Cache et sécurité

- CA25 — Les trois empreintes sont calculées de manière canonique.
- CA26 — Les images de cache ne sont jamais enregistrées dans GitHub.
- CA27 — Les rendus identiques sont mutualisés.
- CA28 — Les demandes simultanées identiques déclenchent un seul traitement par empreinte.
- CA29 — Aucune image partiellement écrite n'est visible.
- CA30 — Les quatre résolutions prévues sont prises en charge.
- CA31 — Les budgets mémoire et disque ainsi que l'éviction sont configurables.
- CA32 — Les chemins, fichiers, formats et accès sont sécurisés.
## Intégration et exploitation

- CA33 — Le Data Studio permet la prévisualisation et la gestion manuelle.
- CA34 — Une erreur de portrait ne bloque pas la consultation du joueur.
- CA35 — Les portraits personnalisés sont protégés du nettoyage du cache.
- CA36 — Le P95 API à chaud respecte l'objectif initial de 50 ms sous charge définie.
- CA37 — Le P95 API à froid respecte l'objectif initial de 500 ms sous charge définie.
- CA38 — La qualification native Windows et Linux est réalisée.
- CA39 — Une restauration sans aucun fichier de cache reproduit les portraits procéduraux.
- CA40 — Les métriques, preuves expérimentales et procédures d'exploitation sont documentées.