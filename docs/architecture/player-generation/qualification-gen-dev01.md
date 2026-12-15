# GEN-DEV01 — Moteur de génération

Statut : implémentation publiée, qualification distante à vérifier. Référentiel fonctionnel inchangé (38 décisions, 50 critères, 44 champs, 8 stories, 3 lots, 4 campagnes).

## Contrat interne
- loadGenerationSnapshot(db, raceId) : lecture des référentiels partagés validés, noms natifs et destinations PostgreSQL (SELECT seul), validation des profils et limites SQL, empreinte SHA-256 de l'instantané figé.
- planRatio : effectifs entiers les plus proches, confirmation explicite si ratio non représentable ; quantité initiale 1–1000 configurable par appel interne.
- generatePlayerBatch : tirages, mélange H/F, UUID stables, 42 valeurs hors horodatages SQL, lot figé, diagnostics par joueur, empreinte de révision. Aucun INSERT, aucune route et aucune interface.
- refreshGeneratedPortrait : prépare une configuration sur une fiche sans portrait, sans mutation ni persistance. L'association individuelle/par lot reste à intégrer ; aucun remplacement silencieux.

Morphologie : inverse de la CDF triangulaire, mode mean, interpolation par morceaux à partir de la taille entière, variation uniforme ±10 %, arrondi et bornage. Cas dégénérés pris en charge. Tirages reproductibles en tests via source aléatoire injectée ; UUID natifs indépendants. Ratio entier en pourcentage, arrondi à l'entier supérieur en cas de demi-entier (règle technique de départage, à documenter dans l'interface future).

## Qualification ciblée
qualification/player-generation-dev01.test.mjs : ratio et refus, 1000 joueurs en mémoire, champs et profils, échantillon statistique reproductible, morphologie dégénérée, restrictions graphiques natives et échec contrôlé. La CI nouvelle ne rejoue pas POR01–06.

## Limites
- CA09–36 : tests moteur, destinations de test fournies par adaptateur SELECT ; pas de PostgreSQL réel ni horodatages vérifiés à ce stade.
- CA37 : branche positive présente via service natif et validation production, non démontrable sur les catalogues actuels (aucun homologué). CA38–41 : campagne native ciblée et échec injecté. CA42 : préparation non mutante uniquement ; association réelle différée.
- Aucun profil nain. Pas de persistance de candidat. Le service existant est appelé une fois par sexe pour le catalogue et, si homologué, par joueur pour la génération/validation ; débit de cette branche non qualifié.
- GEN-DEV02 : interface, persistance atomique, contrôle de révision au commit, idempotence durable et autorisations de route non commencés. Les UUID et l'empreinte préparés ne constituent pas une preuve d'idempotence.
- GEN-DEV03, POR07/POR08 non engagés. Aucun changement de schéma, main ou Jira.
