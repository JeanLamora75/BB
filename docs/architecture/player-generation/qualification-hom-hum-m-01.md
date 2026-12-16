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


## HOM-T01–04 — Preuves exactes réutilisées (16 décembre 2026)

Aucun nouvel assemblage ni rejeu. Vérification des deux ZIP originaux : SHA-256 7934badd2ceaafe88de3483f05783950768503491603827beef42b7b79f22a7f (370/370 PNG vérifiés, zéro échec) et 8fd8732aea66ed72a88ed98f5d3f728232effba0a040464f859045bd6695dbfd (432/432 PNG vérifiés, zéro échec). Le rapport R2 original versionné possède le SHA-256 exact 86c3f79b9324f0ae9301626fad5f4cd3b0f61d9c599c30f0c3bcc13f302fcc5f et 250 configurations humaines/pixels avec zéro erreur.

Comparaison des arbres Git : campagnes 901aa09a et 63bc9997, arbre humain masculin b8b29d7234b791094824999a5e627eaf0f09c54a (547 blobs) ; source assets 86860ffb, arbre e022f854169264747d2492b5b9f92b0274e2d44a (586 blobs), 547/547 identiques ; les 39 ajouts sont d'équipement. Le checkout R2 fba8ceed a exactement le second arbre. La palette hair.json a le même blob 9c28469a01db0c7faf5b7886322f82be86b99870 dans toutes ces sources. Le compositeur de couches et la dérivation de pilosité ont les blobs identiques aux sources de preuves ; l'algorithme chromatique lab_chromatic.py est identique depuis 63bc9997. Les adaptateurs Lab R2 et actuels ont des blobs identiques. Les 178 cas contextuels retenus sont les cas non colorisés et sans équipement de la première campagne, afin de ne pas réutiliser son ancien algorithme chromatique. Ces rapprochements ne prétendent pas démontrer une nouvelle égalité de pixels entre environnements.

| Source | Sélections retenues sans extrapolation |
|---|---:|
| PL07.3 R2 | 250 |
| CI 47327442596 | 130 pilosité/bouche non colorisées + 48 cicatrices = 178 |
| CI 47331347157 | 432 colorisations avec algorithme lab-hair-three-stop-v2 |
| Total | 860 sélections distinctes |

Toutes les 125 références individuelles sont présentes, ainsi que les 12 palettes pour chacun des trois rôles cheveux, sourcils, pilosité. Pour T01, les 13 pilosités ont réellement été composées avec B07-v3 dans le contexte exact de la campagne ; aucune adaptation B07-v2 n'est déclarée équivalente à B07-v3. Pour T02, les 48 cicatrices ont été composées avec E02/S02/N02/B07-v3, sans dériver de liaison F01–04 universelle. Pour T03, les masques sémantiques manquants demeurent documentés ; l'usage des sélections exactes et des protections V2 ne constitue pas une homologation de ces masques. La peau et les iris restent originaux ; fond opaque accepté, GAP12 ouvert. Le sous-ensemble exclut volontairement les anciennes colorisations de la première campagne et ses 24 aléatoires : pas de mélange entre preuves.

Nouvelle archive candidate 3-human-male-evidence-candidate : [catalogue-2d328c856824112485e7080d79acf7a38c29066fe373f3ccaacb0e822087e42f.json](../por01/bundle/catalogue-2d328c856824112485e7080d79acf7a38c29066fe373f3ccaacb0e822087e42f.json). Chaque sélection est rattachée à l'index de preuve et à son empreinte PNG ou pixel, sous le manifeste partagé inchangé. Les deux archives précédentes demeurent intactes.

T04 : le nouveau contrat de sélection exacte est vérifié dans PreparedGraphics (frontière commune générateur, Composer.prepare, write_validation). Génération candidate à partir du pool exact, déterministe par graine, sans combiner des lignes. Le mapping du compositeur explicite les palettes absentes, évitant l'héritage non désiré de hair_color vers brow_color. Le contrat ne s'applique qu'aux nouvelles archives qui le déclarent. Les politiques personnalisées non représentables par le pool sont refusées plutôt qu'ignorées. Les poids/probabilités historiques ne sont pas revendiqués pour ce nouveau mécanisme de sélection uniforme ; l'arbitrage propriétaire sur la limitation du pool demeure nécessaire avant activation. Aucun sélecteur de production modifié.

CI ciblée HOM-T01–04 : vérification des 860 sélections par le préparateur natif sans composition, couverture des 125 références, palettes et déterminisme, rejet d'une combinaison non prouvée (y compris fixture de validation production en mémoire), refus effectif du catalogue candidat aux frontières de production et d'écriture. Aucun rendu effectué. Verdict à relever sur le commit publié, aucun ancien workflow à relancer. L'activation demeure conditionnelle à la conformité et à l'arbitrage du pool fini ; CA37 R2 n'est pas clôturé dans cette phase.

### Verdict CI HOM exact compatibility — 49744348171

Commit [b8da73d107fc6ade504873c632993b2579092114](https://github.com/JeanLamora75/BB/commit/b8da73d107fc6ade504873c632993b2579092114), [CI 49744348171](https://github.com/JeanLamora75/BB/actions/runs/49744348171), job 153240281833 : SUCCESS, toutes étapes réussies. Journal vérifié : `HOM-T01-T03: 860 exact configurations, 125 references, 36 palette-role pairs, no rendering` ; `HOM-T04: deterministic evidence selection, unproven combination rejected, candidate production/write refused` ; `activation=BLOCKED; rendered=false`.

- HOM-T01 et T02 : qualifiés dans le pool des sélections exactes, sans extrapolation des donneurs ni des liaisons faciales.
- HOM-T03 : limites sémantiques conservées, usage limité aux preuves exactes sans affaiblir les protections ; pas de qualification sémantique indépendante.
- HOM-T04 : garde-fou exécutable qualifié sur référence candidate, contrôle commun validation/composition/écriture et sélection déterministe. Aucun changement de sélecteur production ; preuve positive production/persistance distincte (CA37 R2).
- Les 860 sélections ne sont pas un produit cartésien. Il reste à obtenir la décision du propriétaire sur la limitation du pool, qui modifie les probabilités de génération par rapport au tirage indépendant historique. Tant que la décision n'est pas explicite, le catalogue reste candidate ; pas de passage homologated ni de modification des règles historiques.

Une seule CI déclenchée pour ce changement ; aucun nouveau rendu, aucun rejeu historique, aucun changement main/Jira. Le périmètre historique des preuves, les 125 références individuelles et GAP12 sont préservés.


## Autorisation et activation HOM-HUM-M-01 — 16 décembre 2026

Le propriétaire valide explicitement la génération aléatoire **parmi les 860 compositions démontrées**, sans croisement non qualifié. HOM-A01–A04 restent applicables. L'autorisation porte sur l'humain masculin, non sur d'autres identités. Le contrat de sélection exacte, la couverture des 125 références individuelles et des 36 couples palette/rôle et les limites GAP12/HOM-T03 sont conservés. Le pool fini remplace le tirage indépendant pour cette seule référence ; pas de prétention à l'exhaustivité perceptuelle ni de conservation des probabilités optionnelles du générateur historique.

Nouvelle archive homologuée : [catalogue-dfe7a985371c4da6968ab6fca3e80969c91af5bb538be81507be4644850c93ab.json](../por01/bundle/catalogue-dfe7a985371c4da6968ab6fca3e80969c91af5bb538be81507be4644850c93ab.json). Version 3-human-male-evidence-homologated. Différence canonique par rapport à la candidate 2d328c856824112485e7080d79acf7a38c29066fe373f3ccaacb0e822087e42f : uniquement version catalogue et statut de la ligne unique. Manifeste cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6 inchangé. Aucun asset ni archive historique modifié.

Routage explicite en production de Data Studio par studio_generation.py : human/male vers la nouvelle archive ; les sept autres identités et le mode de qualification historique conservent le catalogue par défaut. Aucune substitution ou remontée de statut sur un autre catalogue. Préservation des palettes absentes dans le validateur d'écriture du contrat exact même si normalize=true ; le remplissage automatique n'est applicable qu'aux contrats historiques. Le validateur commun exige le mode production pour les nouvelles références exactes lors d'une validation de production. Une combinaison non démontrée reste refusée par le générateur, le préparateur de composition et le validateur d'écriture.

Qualification nouvelle ciblée HOM-ACT-P01–P05 : équivalence du pool et de ses preuves, routage exclusif et refus des sept identités non autorisées, génération déterministe de production, préparation V2 sans exécuter de composition, intégrité des données JSON et palettes absentes avec ou sans normalisation, refus de la candidate, du mode qualification en écriture et des mélanges non prouvés ; frontière Node catalogue/generate/validate/write réelle. CI à relever sur le commit publié. Aucun nouvel assemblage ni rendu artistique, aucun SQL, aucun déploiement réel. CA37 R2 et l'adaptation de la création effective au contrat « pas de portrait, pas de joueur » restent à qualifier séparément ; CA42 N/A R2.

### Verdict HOM-ACT — 16 décembre 2026

[CI 49745311738](https://github.com/JeanLamora75/BB/actions/runs/49745311738), commit [47bc80c09c2f6cfb81861907db9e99a0581e56b6](https://github.com/JeanLamora75/BB/commit/47bc80c09c2f6cfb81861907db9e99a0581e56b6), job 153243406559 : quatre preuves Python réussies (marqueurs P01–P04 vérifiés), preuve Node P05 initialement en échec. Cause exacte : le message CATALOGUE_UNAVAILABLE était correct mais la propriété code n'était pas transmise par portrait-generation.mjs. Correctif unique : propager result.code dans l'erreur Node (statut et message préservés).

[CI 49745474666](https://github.com/JeanLamora75/BB/actions/runs/49745474666), commit [aa72914880bc240f4bfde367e93a6a7ff35b93ac](https://github.com/JeanLamora75/BB/commit/aa72914880bc240f4bfde367e93a6a7ff35b93ac), job 153243946969 : SUCCESS, P05 vérifiée, une seule CI du correctif. Aucun rejeu des quatre preuves Python ni des campagnes historiques.

| Preuve | Verdict | Portée |
|---|---|---|
| HOM-ACT-P01 | PASS | Archive homologuée strictement identique hors statut/version au candidat qualifié, 860 sélections et 125 références. |
| HOM-ACT-P02 | PASS | Routage production humain masculin exclusif, sept autres identités bloquées, qualification historique inchangée. |
| HOM-ACT-P03 | PASS | Configuration de production générée, préparation de composition native acceptée, validation d'écriture exacte avec et sans normalisation. |
| HOM-ACT-P04 | PASS | Rejet candidat, mode qualification et combinaison non démontrée aux frontières vérifiées. |
| HOM-ACT-P05 | PASS | Node réel catalogue/generate/validate/write exact, disponibilité féminine refusée avec diagnostic structuré correct. |

HOM-HUM-M-01 homologué et activation technique **5/5 qualifiée sur spike/player-generation**, pour le seul pool autorisé, sans déploiement réel. La vérification native de préparation n'est pas une composition de l'image ni une insertion PostgreSQL. GEN-CA37 R2 reste ouvert ; le parcours de création du sous-lot admissible et le compte rendu R2 ne sont pas encore implémentés/qualifiés. CA42 N/A R2. GAP12 et les limites sémantiques restent documentés, les archives et toutes les preuves graphiques et techniques précédentes sont préservées. Aucun nouveau rendu artistique, aucun rejeu historique, aucune modification de main ou Jira.
