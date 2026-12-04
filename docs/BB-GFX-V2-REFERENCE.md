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
