# CLEAN-06 — Consolidation graphique

Statut : qualification ouverte. Base CLEAN-05 d9dc04f427d6947d61b590a28dfa59795e26610e ; référence graphique 41e5d89d67a091d599f5b05fdc5e7394120630c3.

- Arbre assets identique : bb17ee15d0f5103ee9820297614b40750cdce9c8. Aucun asset supprimé.
- Tous les scripts graphiques communs ont des empreintes Git identiques ; les scripts historiques exclus ne sont pas réimportés sans preuve de nécessité. V1 conservé pour compatibilité, V2 cible de production.
- Dépendances déclarées : jsonschema 4.25.1 et Pillow 11.3.0. Python 3.12 en CI. Ne pas supprimer de dépendance sans test.
- CI de qualification dérivée de BB21 acceptance, restreinte à chore/bb-clean, lecture seule. Suite V2, V1, géométrie, régression P06, SC01 quatre variantes, matrices, archive et restauration de migration. Artefacts hors arbre Git.
- Les workflows historiques de publication contiennent des références explicites à la branche historique et ne sont pas réactivés tels quels. La reprise et la publication nominale sur BB-CLEAN restent à qualifier séparément.
- Aucun résultat de test nouveau revendiqué avant achèvement CI. Validation artistique humaine et certification exhaustive des anciennes expérimentations hors périmètre.

## Corrections A01–A03
- Première CI 47193688084 : V1 9/9, V2 244/246 ; SC01-B01 et régression P06 réussis. Échecs : catégorie hair absente du registre, presets P12/P13 manquants, références recovery exclues.
- A01 : presets exacts restaurés dans d348e0372208dcce77082d3bba06f14abe09fc8e.
- A02 : hair reste un axe logique, liaison explicite de hair-front et hair-back (identifiants, révisions, ressources distinctes, position arrière sous le gabarit), tests positifs et négatifs. Aucun ajout de catégorie fictive. Les matrices historiques non liées ne deviennent pas certifiées.
- A03 : 105 correspondances historiques vérifiées par Git (sources et destinations, SHA Git et tailles), 80 destinations actives exactes, 25 archivées hors dépôt actif (1 657 374 octets). Témoin compact de 47 arbres Git ; leurs 47 SHA-1 ont été recomputés avant publication et correspondent au root 71fcae84342b1e9d96181af1cc498bab557bf4d7 du commit historique 41e5d89d67a091d599f5b05fdc5e7394120630c3. Le contrôle autonome valide le témoin et recalcule les octets actifs ; les 25 entrées archivées ne sont pas déclarées restaurées ni qualifiées, et ne disposent pas d'un nouveau SHA-256 calculé. Aucun ancien fichier du dossier recovery réimporté.
- CI moteur limitée aux chemins pertinents ; CI graphique élargie aux scripts V1/presets nécessaires.
- Nouveau workflow nominal BB8 limité à chore/bb-clean, publication d'un candidat SC01-B01 et reprise depuis un runner neuf à partir du resume.json Git. Aucune homologation artistique. Les anciennes branches ne sont pas modifiées. Résultats à contrôler ; la reprise technique n'est pas une nouvelle conversation ChatGPT.

## Qualification du 3 décembre 2026
CI 47195162185 : V2 253/253, V1 9/9, 11 regards et 10 bouches mesurés, quatre variantes SC01 et régression P06 réussies. Provenance 105/105 ; migration de quatre catalogues et restauration de 133 sources, quatre PNG recomposés sans différence de pixels. Artefact 15768323611. Le seul échec est le diagnostic brut de pilosité (38 PASS, 54 FAIL, 48 BLOCKED), imputé aux cinq bouches B03/B04/B07/B08/B10 ; les matrices corrigées donnent 92 PASS, 48 BLOCKED puis 140 PASS, 0 FAIL, 0 BLOCKED avec dérivation exploratoire. Les originaux ne sont pas modifiés. Le contrôle CI distingue désormais la reproduction stricte du défaut historique (comptages et classes d'erreurs attendus) de la qualification corrigée, qui exige 140/140. Pas de continue-on-error. Nouvelle CI requise.
CI 47195162160 : 5/5 jobs réussis, publication nominale et reprise indépendante confirmées. Source dff7a0a432b1fe418bd3500bf0865e0fbe606447, preuve b392db26a913348021471246e0ae16d755744fc0, état publié 399ca5904618e76b75472fcf2af247f865a409c7. Reprise depuis _bmad-output/test-artifacts/portraits/v2/production/runs/dff7a0a432b1fe418bd3500bf0865e0fbe606447/SC01-B01-v2-replay/resume.json ; huit empreintes SHA-256 vérifiées et recomposition par runner indépendant, artefact 15770597122. Statut artistique PENDING_HUMAN, compatibilité PENDING. Ce test n'est pas une nouvelle conversation ChatGPT. Qualification finale en attente du nouveau contrôle CI.
