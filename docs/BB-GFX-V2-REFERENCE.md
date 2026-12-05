# BB-GFX V2 — moteur graphique de référence du spike BB

Décision du porteur du projet, 3 décembre 2026. Branche de travail : main. Responsable de la formalisation : Winston, BMAD v6.12.4.

## Décision et périmètre
V2 est la référence pour toute nouvelle production graphique du spike. V1 reste disponible, inchangée, pour les contrôles de non-régression et la reproduction historique. Cette décision ne constitue ni une homologation artistique générale, ni une bascule du moteur runtime du jeu, ni une certification de toutes les familles. Aucun changement de règle métier ou de backlog.

Les 46 règles BB-GFX du [protocole de production](../_bmad-output/planning-artifacts/architecture/spike-portraits/GRAPHICS-PRODUCTION-PROTOCOL.md) restent normatives. Voir [architecture V2](../_bmad-output/planning-artifacts/architecture/spike-portraits/BB-GFX-PIPELINE-V2-ARCHITECTURE.md), [registre](../scripts/portraits/v2/registry.json), [contrats QA](../_bmad-output/planning-artifacts/architecture/spike-portraits/BB-GFX-QA-CONTRACT-V2.md) et [ressources](../assets/portraits/). Les documents historiques décrivent leur état à leur date de rédaction ; le présent document fixe le choix opérationnel actuel sans effacer ces preuves.

## État vérifié
- Commit technique qualifié : `e1d9696abc5fff4a3766ec863442186a3503ffc7`.
- [CI CLEAN-08-F 47200755707](https://github.com/JeanLamora75/BB/actions/runs/47200755707) : completed/success sur ce commit ; rapport historique : 304 tests match, 9 V1, 253 V2 réussis ; migration/restauration ciblée et clone neuf qualifiés.
- V2 : code, registre, schémas, catalogues candidats, résolution de ressources immuables, composition Pillow, contrôles et preuves présents dans main.
- Catalogue graphique historique préservé lors de BB-CLEAN. La validation artistique individuelle et la compatibilité des combinaisons restent indépendantes.
- La CI permanente sur main contrôle le catalogue protégé, la provenance compacte (80 contenus actifs et 25 preuves d'appartenance historique), les liens, les deux moteurs, la restauration ciblée et l'intégrité de reprise. La restauration des 25 ressources historiques et la couverture intégrale de l'ancien backup ne sont plus certifiées en CI ; la disponibilité d'une archive externe reste inconnue. La publication nominale avec écriture est déclenchée par commande autorisée sur main ou manuellement.

## Environnement et contrôles
Depuis la racine d'un clone de main, utiliser Python 3.12 (version CI), Git et un environnement virtuel. Aucun uv.

```bash
python -m venv .venv
# Linux/macOS :
source .venv/bin/activate
# Windows PowerShell, à la place de source :
# .\.venv\Scripts\Activate.ps1
python -m pip install -r scripts/portraits/v2/requirements-contracts.txt
python -m pip check
python -m unittest discover -s scripts/portraits -p 'test_*.py' -v
python -m unittest discover -s scripts/portraits/v2/tests -v
```

Dépendances verrouillées : Pillow 11.3.0 et jsonschema 4.25.1. Les commandes ci-dessus reprennent la recette CI ; elles ne sont pas déclarées réexécutées lors de la publication documentaire.

## Aiguillage et exécution depuis ChatGPT
Lire ce document avant tout ancien protocole technique. Le workflow nominal [CLEAN-06 publication](../.github/workflows/bb-clean-06-publication.yml) accepte une commande JSON sur main ou un déclenchement manuel ; fournir `source_commit`, `manifest`, `catalogue` en mode manuel et obtenir l'autorisation d'écriture des preuves. La qualification CLEAN-06 ne constitue pas un déclencheur de production libre. Ne jamais transférer de PNG en Base64 dans le contexte ; utiliser le ZIP d'artefact et un environnement Python. Si l'interface ne permet pas de lancer le workflow ou de matérialiser son artefact, arrêter et signaler précisément le blocage. Voir [test de reprise tatouage](BB-GFX-V2-TATTOO-REPRISE.md).

## Production nominale V2
1. Partir du PNG anatomique original immuable ; vérifier son SHA-256, le gabarit et les versions des composants. Produire un seul composant, conserver la source, le calque et les masques nécessaires.
2. Préparer un manifeste et un catalogue conformes aux schémas V2, les publier sur main avant résolution ; utiliser un SHA de commit complet et les ressources de ce commit. Ne pas substituer de version ou de source silencieusement.
3. Composer exclusivement via Python/Pillow. Exemple reproductible de candidat existant SC01-B01, depuis un clone contenant le commit qualifié :

```bash
python -m scripts.portraits.v2.cli produce --root . --commit e1d9696abc5fff4a3766ec863442186a3503ffc7 --manifest scripts/portraits/v2/manifests/sc01-b01.json --catalogue scripts/portraits/v2/catalogues/sc01-b01.json --output output/sc01-b01-reference
```

Le manifeste local doit correspondre à celui du commit choisi. Le répertoire de sortie doit être inexistant ; ne jamais écraser une preuve. Pour une nouvelle production, utiliser le SHA et les deux fichiers correspondant au nouveau candidat. La CLI accepte les modes candidate et exploratory, pas une homologation automatique.

4. Examiner component.png, assemblages.png, témoins/candidats, manifest.resolved.json, composition-evidence.json, technical-rule-evidence.json et audit-summary.json. Le contrôle `scripts.portraits.v2.verify_evidence.verify` vérifie les empreintes et recompose depuis le catalogue immuable ; passer le manifeste et le catalogue attendus pour lier la preuve à la demande. Les 46 règles doivent être renseignées sans transformer un contrôle bloqué en succès.
5. Présenter les vrais assemblages Pillow au porteur, obtenir la validation humaine, contrôler les compatibilités séparément, archiver et publier les preuves selon BB-GFX-42 à 46. La CLI produce ne publie pas à elle seule sur GitHub. Vérifier la présence distante et les empreintes avant de déclarer la livraison.

## Reprise minimale
Utiliser [le protocole CLEAN-08-F](BB-CLEAN-08-F-REPRISE.md) et le [resume.json SC01-B01](../_bmad-output/test-artifacts/portraits/v2/production/runs/dff7a0a432b1fe418bd3500bf0865e0fbe606447/SC01-B01-v2-replay/resume.json). Ne charger ni l'historique complet du chat ni un autre agent/workflow sans autorisation.
Le fichier de reprise fixe le commit source, le commit de preuve, huit empreintes SHA-256, les quatre statuts indépendants et la prochaine action. Depuis un clone contenant les commits nécessaires, utiliser `scripts.portraits.v2.resume.verify_state(root, state, remote_ref)` pour vérifier l'ascendance et les empreintes au commit de preuve et à la référence distante (main). Un clone superficiel peut nécessiter un approfondissement de l'historique. Arrêter si les preuves ou commits manquent ; ne pas recréer une preuve historique silencieusement.

État déclaré par resume.json : technique CANDIDATE_COMPOSED, artistique PENDING_HUMAN, compatibilité PENDING, publication VERIFIED ; prochaine action QA review. Ce document ne revalide pas ces huit empreintes ni ne modifie ces statuts.

## Limites et prochaine action
- Poursuivre la revue QA et la validation artistique réelle de SC01-B01 avant homologation. SC13 nécessite toujours la validation visuelle de sa reconstruction ; pas de certification générale des tatouages ou autres familles.
- Les matrices réelles de compatibilité, les ancrages sémantiques et les profils de certaines familles restent à compléter ; les tests automatisés ne remplacent pas la validation humaine.
- Les sauvegardes historiques supprimées ne sont pas présumées récupérables ; l'existence d'une archive externe n'est pas certifiée.
- V1 conservée pour régression ; aucune suppression, modification moteur, ressource ou Jira dans cette publication.

## Orchestration depuis ChatGPT

Depuis ChatGPT, ne pas tenter une connexion réseau GitHub dans Python. Après autorisation, publier sur main les ressources et contrats nécessaires puis modifier via le connecteur `scripts/portraits/v2/certification/bb8-clean-request.json` avec exactement `manifest` et `catalogue` (chemins V2 distincts, identifiant de production inédit). Relever le SHA du commit de commande, chercher son run push nominal, vérifier la conclusion, récupérer uniquement `bb8-candidate-<run_id>` via le téléchargement binaire du connecteur et ouvrir le ZIP matérialisé avec Pillow. En cas d'échec ou de commande déjà publiée, inspecter le run et les preuves ; ne pas relancer aveuglément. Aucun Base64 dans le contexte.

Une seule commande à la fois : vérifier la fin du run nominal précédent avant tout nouveau dépôt. GitHub Actions sérialise les productions mais peut annuler une exécution en attente si une troisième commande arrive ; inspecter les runs annulés. Les deux commits de preuve et de reprise sont publiés ensemble en une seule mise à jour distante, sans force-push. En cas d'échec, vérifier l'état distant avant toute relance.


## Orc Male — lot de référence artistique (4 décembre 2026)

Le [catalogue Orc Male V1](../scripts/portraits/v2/catalogues/orc-male-face-v1.json) de BB-GFX V2 référence les 19 assets présents sur main : E01–E06 (yeux), N01–N06 (nez), B01–B06 (bouches), T01 (paire de défenses). Le porteur du projet a confirmé définitivement leur validation artistique individuelle et celle des assemblages présentés par Sally. Ne pas redemander cette validation pour des rendus inchangés.

Le statut technique candidate du catalogue reste distinct de l'approbation artistique. Les 18 manifestes existants permettent la production exploratoire officielle V2. Les contrôles de la branche de qualification ont établi 432 rendus identiques après adaptation, 216 assemblages T01 via la primitive officielle compose_ornaments et 283 tests V2 réussis ([CI 47378122860](https://github.com/JeanLamora75/BB/actions/runs/47378122860)). Ces résultats ne signifient pas que les adaptations de la branche sont déjà intégrées au moteur sur main.

Ordre de composition des ressources Orc Male actuellement qualifiées en exploration : E,N,B ; pour N03+B01, E,B,N ; pour E05, N,E,B (prioritaire sur N03+B01) ; T01 facultatif en dernier. Ne pas changer les PNG ni le gabarit pour obtenir ces assemblages. Le manifeste officiel T01 et l'intégration catalogue des masques essentiels et d'ouverture restent à finaliser ; la bouche B05 ne satisfait pas encore le contrat strict d'opacité pour la future pilosité. Ne pas annoncer une homologation normative complète, ni transformer le statut candidate en approved sans résoudre les réserves applicables. Les 46 règles restent inchangées.

Prochaine production artistique : oreilles Orc Male, avec Sally, sur le gabarit original et les 19 assets artistiquement validés. Un seul nouveau composant à la fois, véritables assemblages Pillow, validation artistique avant poursuite. Les futures compatibilités de pilosité et de sourcils restent distinctes du lot actuel. Aucune modification humaine ou Jira.


## Elf Male — référentiel opérationnel (5 décembre 2026)

Le lot elfique masculin est artistiquement validé par le porteur du projet, sans remarque, dans le périmètre des ressources, adaptations et assemblages présentés. La publication sur main ne transforme pas le statut technique `candidate` en homologation normative générale. Les 46 règles BB-GFX restent inchangées.

### Inventaire et sources immuables

- [Ressources originales](../assets/portraits/species/elf/male/) : 154 PNG, arbre Git `732357d350fc6381457081e688f678e762dfa9eb`. Gabarit RGB 1254 × 1254, normalisé RGBA 512 × 512 par LANCZOS.
- 67 calques : E01–E14, S01–S14, N01–N10, B01–B09, H01–H19 et H22. L'option NONE représente l'absence de cheveux, pas un PNG supplémentaire.
- 86 masques initiaux : 14 iris, 14 sourcils, 20 recolorations capillaires, 20 protections capillaires, 9 masques essentiels de bouche et 9 ouvertures.
- [43 masques chromatiques dérivés](../assets/portraits/species/elf/male-skin-v1/) : un masque général, 14 yeux, 10 nez, 9 périphéries de bouche et 9 masques labiaux. Total : 197 PNG, sans modification des 154 originaux.
- [Catalogue facial](../scripts/portraits/v2/catalogues/elf-male-face-v1.json), [profil cutané](../scripts/portraits/v2/catalogues/elf-male-skin-v1.json), [adaptateur elfique](../scripts/portraits/v2/elf_male.py), [adaptation chromatique](../scripts/portraits/v2/elf_skin.py). Utiliser ces références exactes et leurs SHA-256, non les anciens dossiers de reconstruction.

### Composition et couleurs

Les 179 adaptations anatomiques validées comprennent 55 règles yeux/sourcils (déplacements verticaux par demi-image, masque de recoloration déplacé identiquement) et 124 règles yeux/nez (nez placé avant les yeux). Ordre nominal : yeux, sourcils, nez, bouche, cheveux. Si une règle yeux/nez acceptée existe : nez, yeux, sourcils, bouche, cheveux. Les coiffures originales sont conservées sans détourage supplémentaire des oreilles. Aucun changement de gabarit ni ajout de tatouage, de cicatrice ou de pilosité non qualifiés.

| Carnation | Identifiant | Teinte de recoloration |
|---|---|---|
| Originale | C00 | Aucune |
| Ivoire | C01 | #FFF4E8 |
| Rosée | C02 | #FFDBDA |
| Dorée | C03 | #FFD39A |
| Cuivrée | C04 | #E09D6F |
| Brune | C05 | #AD6F50 |

Les teintes sont des paramètres de recoloration, non des couleurs uniformes du portrait. C00 est le chemin historique par défaut. Les masques locaux préservent iris, ouvertures et alpha ; les lèvres sont adaptées uniquement en RGB dans leur masque dédié. Traitement périphérique B pour les neuf bouches ; traitement labial D (55 %) pour C01–C04 et pour B02/B05 sur C05 ; traitement E (100 %) pour B01/B03/B04/B06/B07/B08/B09 sur C05. Total : 38 D, 7 E. Les palettes existantes proposent huit couleurs d'iris et douze palettes capillaires utilisables indépendamment pour les cheveux et sourcils. Les protections capillaires sont respectées.

### Exécution reproductible

Depuis un clone Git contenant le commit de publication des carnations `f21651ba4bf53d10f15872c17cb59a6ea1742e72`, avec les dépendances V2 installées :

```bash
python -m scripts.portraits.v2.cli produce-elf --root . --commit f21651ba4bf53d10f15872c17cb59a6ea1742e72 --selection '{"eyes":"E01","eyebrows":"S01","noses":"N01","mouths":"B01","hair":"H01"}' --skin C05 --output elf-example.png
```

La sortie doit être inexistante. Le paramètre facultatif `--colors` accepte les valeurs RGB explicites du moteur : eyes (RGB), eyebrows et hair (trois triplets RGB ombre/base/lumière). Ne pas fournir une couleur de cheveux avec NONE. Ce CLI compose un portrait complet candidat ; il ne remplace ni le protocole nominal de création d'un composant ni la certification des 46 règles.

### Portrait Lab — ELF-11

Publié par [PR 12](https://github.com/JeanLamora75/BB/pull/12), commit `f0e76bbd6dcbfb85d3e018709781522f875fa509`. Depuis un clone à jour :

```bash
python -m scripts.portraits.v2.portrait_lab --open
```

Interface humaine à http://127.0.0.1:3017/ et interface elfique à http://127.0.0.1:3017/elf ; serveur local uniquement. Assemblage manuel, génération de 1 à 50 sélections distinctes, carnation fixe ou variable, palettes indépendantes ou synchronisées pour cheveux/sourcils, export PNG 512 × 512. Les routes /api/elf/ utilisent le moteur officiel et les ressources au HEAD Git du clone, pas les modifications d'assets non commitées. L'interface humaine reste indépendante. Le contrôle interactif dans un navigateur n'a pas été effectué lors de cette qualification.

### Qualification et validations acquises

| Étape | Résultat et preuve |
|---|---|
| ELF-REC-03 | 154 empreintes : 121 conformes aux références historiques, 33 reconstructions différentes ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47540225352) |
| ELF-REC-04 | 33 ressources reconstruites contrôlées, transparences acceptées par le porteur ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47562487224) |
| Recolorations | 520 rendus contextuels validés ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47543384113) |
| ELF-07B.5 / B.6 | Coiffures originales sans protection supplémentaire, 940 assemblages de compatibilité acceptés ; [CI B.6](https://github.com/JeanLamora75/BB/actions/runs/47545663262) |
| ELF-07E | 370 440 assemblages anatomiques à couleurs originales, qualification technique et validation du porteur ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47547382201) |
| ELF-07F | 672 comparatifs, 179 adaptations retenues et validées ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47549301318) |
| ELF-08 | Catalogue facial et CLI publiés ; [PR 10](https://github.com/JeanLamora75/BB/pull/10) |
| ELF-REC-05.4 | 2 964 portraits, 247 contextes, 179 règles et 67 composants couverts ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47565064738) |
| ELF-REC-05.5 | 372 portraits représentatifs, six carnations validées sans remarque ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47565920857) |
| ELF-REC-05.6 | 372 correspondances pixel à pixel avec la reproduction de référence et 283 tests V2 ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47566427941), [PR 11](https://github.com/JeanLamora75/BB/pull/11) |
| ELF-11 | 57 rendus HTTP identiques au CLI, 283 tests V2 et syntaxe JS vérifiée ; [CI](https://github.com/JeanLamora75/BB/actions/runs/47567402883) |

La qualification chromatique est représentative, non exhaustive du produit cartésien de toutes les couleurs et tous les composants. Les validations artistiques acquises ne doivent pas être redemandées pour les ressources et traitements inchangés. Pour tout nouveau composant ou changement de traitement, appliquer les règles BB-GFX et obtenir une validation artistique spécifique. Ne pas confondre publication Git, qualification technique, validation artistique et homologation normative. Les archives volumineuses peuvent dépasser la limite de transfert du connecteur : produire alors un lot de revue ciblé et documenter la reproduction, sans prétendre avoir comparé une archive non récupérée. Jira reste inchangé.
