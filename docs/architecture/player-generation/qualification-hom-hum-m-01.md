# HOM-HUM-M-01 — Intégration technique et qualification R2

Amelia — 16 décembre 2026. Base : 884b151e9fdbda81e2bcfb1c354ac4f0a0f4e321. Validation artistique et autorisation d'homologation du propriétaire du 15 décembre 2026 acquises dans le périmètre HOM-A01–A04. Aucun nouvel arbitrage artistique requis pour les ressources inchangées.

## Contrat et préservation

Voir [référentiel R2](referentiel-fonctionnel.md), §11. « Pas de portrait, pas de joueur » ; création du seul sous-lot admissible, confirmation habituelle, composition effective préalable, compte rendu, abandon de la génération différée. CA42 retiré du périmètre R2 (N/A), jamais déclaré PASS. Le [dossier GEN-DEV03](qualification-gen-dev03.md) reste identique : historique 48/50, CA42 partiel et CA37 ouvert. 49 critères applicables pour R2 ; réqualification ciblée des critères et invariants modifiés définie au §11. Toutes les preuves antérieures, clôtures techniques, WIN01–05, GAP12, 44 champs et archives historiques préservés.

## Référence candidate isolée

- Catalogue R1 : 2880c4bd8b7d5d1b4037b839682f882cd72cad9ada6a84f66e3059d6f8b524f2 (inchangé).
- Nouvelle référence : [catalogue-7d86c38838ff7de085a5aacc36b1f7956ca8a11abb6472423d860b920bc9302d.json](../por01/bundle/catalogue-7d86c38838ff7de085a5aacc36b1f7956ca8a11abb6472423d860b920bc9302d.json), version 2-human-male-candidate, statut candidate, unique ligne human/male.
- Manifeste partagé inchangé : [manifest-cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6.json](../por01/bundle/manifest-cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6.json). Réutilisation volontaire de la fermeture des ressources et de l'identité moteur V2 existantes ; ce manifeste contient aussi les ressources historiques des autres identités, sans les activer. Commit assets 86860ffb82f7638aaeba1424a31b153bf7373a92.
- Aucun pointeur de production ou de qualification historique modifié ; aucune ressource modifiée. Ne pas traiter la référence candidate comme homologuée.

| Famille | Références cibles |
|---|---:|
| Yeux | 11 |
| Sourcils | 10 |
| Nez | 10 |
| Bouches | 10 |
| Cheveux | 13 |
| Pilosités | 13 |
| Cicatrices | 48 |
| Tatouages | 10 |
| Total | 125 |

Contrôles structurels locaux PASS : archives sources SHA-256 exacts et JSON canonique, dérivation déterministe du catalogue, 125 références artistiquement validées dans R1, B07/B07-v2 absents de la référence candidate, B07-v3 présent, 12 palettes, carnation et iris originaux, 93 entrées contextuelles (couches et masques dans le manifeste), inventaire contextuel identique à son SHA-256 archivé, rejet d'une archive candidate modifiée. **Aucun contrôle local des octets des PNG ni de la composition effective** : checkout graphique non disponible dans l'environnement local.

## Qualification ciblée nouvelle (HOM-R2-P01)

`qualification/player-generation-hom-human-male.py` : contrôle des trois archives, vérification native par Generator des 1660 ressources du manifeste inchangé, rapprochement exact des références avec les validations natives de Portrait Lab, refus production du candidat et refus de substitution féminine. Le workflow dédié ne déclenche pas de rendu et ne clôture pas à lui seul la compatibilité. Le mode --metadata-only est exclusivement un test structurel local et ne vaut pas qualification native. Verdict CI à relever sur le commit publié, sans rejeu historique.

## Réserves de compatibilité toujours ouvertes

| ID | Fait constaté dans l'inventaire V2 / code | Condition avant activation |
|---|---|---|
| HOM-T01 | P06-v2, P07-v2, P08-v2, P09-v1, P10-v6, P11-v1, P12-v1, P13-v1 possèdent une adaptation B07-v2 et aucune entrée spécifique B07-v3. Le chemin de rendu Lab prévoit un donneur B01 exploratoire lorsque la bouche exacte manque. | Ne pas transformer le donneur exploratoire en approbation implicite ; établir les compatibilités exactes à partir des preuves acquises, ou refuser les couples non qualifiés avec une règle opposable au générateur et au validateur d'écriture. |
| HOM-T02 | Quatre cicatrices SC01–SC04 avec suffixe B07 ; 32 variantes F01–F04 sans association faciale établie. | Ne pas assimiler B07 à B07-v3 ni inventer d'association F01–F04 ; qualifier les usages exacts ou exclure les combinaisons non démontrées du chemin actif. |
| HOM-T03 | Ouverture/clearance sémantique B07-v3 non disponible ; masque sémantique de peau non disponible. La protection de bouche exploratoire ne constitue pas un masque sémantique indépendant. | Respecter les protections existantes, conserver carnation/iris originaux et dérogation POR03 fond natif opaque ; aucune nouvelle affirmation de couverture sémantique. |
| HOM-T04 | Le validateur POR01 contrôle références/palettes et provenance, pas la compatibilité inter-composants ; le générateur choisit indépendamment les slots et marqueurs. | Bloquer les combinaisons non autorisées aux frontières de génération, composition et écriture de production, sans rendre illisibles les archives historiques. |

Preuves réutilisées : validation B07-v3 ; inventaire facial propriétaire 20261204 ; 370 compositions ciblées pilosité/cicatrices CI 47327442596 et 432 chromatiques CI 47331347157 ; POR02/POR03/POR04/POR05/POR06 dans leurs limites. Aucun nouveau rendu artistique et aucune revendication de couverture exhaustive. GAP12 reste ouvert.

## Étapes résiduelles et critères

1. Vérifier le résultat HOM-R2-P01 et clore uniquement l'intégrité et l'éligibilité des références si la CI le démontre.
2. Lever HOM-T01–04 (compatibilités démontrées et règles exécutables). Nouvelle référence homologuée seulement lorsque le périmètre effectif est qualifié ; aucun changement rétroactif des archives. Si une réserve ne peut être levée sans nouvel asset ni validation artistique, la signaler et maintenir le blocage.
3. Adapter moteur et service de création au contrat R2 : composition V2 et contrôle technique avant insertion, sous-lot admissible exact, revue des empreintes de référentiels graphiques, exclusions diagnostiquées et copie immuable du rapport dans le reçu ; aucun rattrapage différé du générateur.
4. Recette ciblée : cas positif humain masculin en PostgreSQL isolé, identité/provenance/JSON exacts et composition effective ; cas candidat/absent/erreur, H/F sans substitution, zéro admissible, sous-lot mixte, rollback du sous-lot, validation des invariants aperçu, reçu, révision, droits et protection des joueurs existants.
5. Conserver la liste des 50 identifiants ; conclure exclusivement sur les 49 critères applicables, CA42 N/A. Aucune clôture CA37 ni qualification globale à cette étape.

Aucune modification de main ou Jira, aucun déploiement réel, aucun nouveau rendu artistique, aucun rejeu historique. POR07/POR08 restent suspendus.

## Verdict HOM-R2-P01 — 16 décembre 2026

[CI 49742346835](https://github.com/JeanLamora75/BB/actions/runs/49742346835), commit [dff8cb585cea00270b0fdb433ebbe3a4d170b351](https://github.com/JeanLamora75/BB/commit/dff8cb585cea00270b0fdb433ebbe3a4d170b351), job 153233756629 : SUCCESS, toutes étapes vertes. Journal contrôlé : `total: 125`, `contextEntries: 93`, `resourceCount: 1660`, `nativeBytesAndEligibilityVerified: true`, empreintes exactes du catalogue et du manifeste. Refus de la génération production du candidat et de l'identité féminine hors périmètre démontrés par assertions natives. `rendered: false`, `compatibilityQualification: OPEN`, `activation: BLOCKED`.

HOM-R2-P01 acquis : intégrité binaire native et éligibilité artistique attestée des 125 références individuelles ; aucune prétention de compatibilité inter-composants exhaustive. Une seule CI de ce commit, aucun rejeu historique. HOM-T01–04 ouverts ; aucun passage homologated, aucune modification du moteur de génération/de persistance, CA37 R2 reste ouvert. Suite : vérification ciblée de compatibilité et protections exécutables avant activation ; CA42 N/A R2, preuves historiques inchangées.
