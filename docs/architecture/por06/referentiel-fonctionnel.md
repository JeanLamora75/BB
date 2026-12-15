# POR06 — Référentiel fonctionnel original intégral validé

John — Product Manager BMAD Method v6.12.4 — Projet BB — 15 décembre 2026.

**État :** qualification fonctionnelle validée ; qualification UX et technique non prononcées.
**Branche :** `spike/por06-data-studio`. **Base :** `75e8943c359aaa38c4aabccb4b270c739af8c7db`.
**Périmètre original :** GAP28 — Intégration dans le Data Studio (P1, responsable technique Amelia).

60 décisions, 70 critères, 48 arbitrages, 16 écarts et besoins, 18 risques, 12 stories, 7 campagnes (118 scénarios indicatifs), 8 besoins UX. Les formulations des tableaux normatifs sont reprises des validations successives du propriétaire dans la conversation POR06. Les regroupements et liens de traçabilité sont documentaires, sans nouvelle exigence. Les observations statiques ne constituent pas une recette technique.

## Références architecturales

- PL07.3-CA33 — Le Data Studio permet la prévisualisation et la gestion manuelle.
- PL07.3-CA34 — Une erreur de portrait ne bloque pas la consultation du joueur.
- PL07.3-CA35 — Les portraits personnalisés sont protégés du nettoyage du cache.

POR01–04 clôturés dans leurs périmètres qualifiés. POR05 partiellement suspendu. Réutiliser le contrat commun de consultation en lecture seule et la session administrative native ; génération et prévisualisation administratives distinctes de la consultation POR05, sans mutation métier. Aucun contexte métier fictif. Préserver les 44 champs players, Python/Pillow V2 et les originaux. Hors périmètre : import, remplacement physique et suppression des originaux, refonte générale Data Studio, générateur complet de joueurs, moteur graphique navigateur, domaines manager/équipe/gacha, réserves POR05 suspendues, POR07/POR08 et homologation artistique complète.

## 1. Décisions fonctionnelles

### A — Intégration générale

| ID | Formulation originale |
| --- | --- |
| POR06-D01 | Intégrer la gestion des portraits dans le registre sportif existant de Data Studio. |
| POR06-D02 | Réutiliser les fonctionnalités déjà présentes et ne corriger que les écarts identifiés. |
| POR06-D03 | Utiliser POR05 pour la consultation des portraits enregistrés. |
| POR06-D04 | Conserver Python/Pillow V2 comme moteur graphique unique. |
| POR06-D05 | Préserver les 44 champs existants de `players`. |
| POR06-D06 | Maintenir POR06 indépendant des fournisseurs métier suspendus du futur jeu BB. |

### B — Registre et miniatures

| ID | Formulation originale |
| --- | --- |
| POR06-D07 | Conserver la recherche, le tri, la pagination et les filtres existants. |
| POR06-D08 | Reconnaître la présence d'un portrait procédural ou personnalisé. |
| POR06-D09 | Distinguer présence d'une configuration et disponibilité effective d'un rendu. |
| POR06-D10 | Utiliser un profil de miniature compatible avec POR05. |
| POR06-D11 | Différer réellement les requêtes graphiques des joueurs non visibles. |
| POR06-D12 | Ne jamais bloquer la consultation du registre en raison d'une erreur graphique. |

### C — Fiche individuelle

| ID | Formulation originale |
| --- | --- |
| POR06-D13 | Afficher le portrait courant du joueur enregistré. |
| POR06-D14 | Conserver la possibilité d'agrandir le portrait. |
| POR06-D15 | Isoler les erreurs d'agrandissement des images déjà disponibles. |
| POR06-D16 | Utiliser N01 comme substitut neutre métier selon le contrat POR05. |
| POR06-D17 | Identifier explicitement les portraits indisponibles ou substitués. |
| POR06-D18 | Conserver toutes les autres informations de la fiche consultables indépendamment du portrait. |

### D — Modes de portrait

| ID | Formulation originale |
| --- | --- |
| POR06-D19 | Présenter les trois modes : sans portrait, procédural et personnalisé. |
| POR06-D20 | Identifier séparément les états historiques ambigus. |
| POR06-D21 | Ne jamais résoudre automatiquement un état ambigu par suppression d'une source. |
| POR06-D22 | Exiger un changement de mode explicite de l'administrateur. |
| POR06-D23 | Empêcher l'enregistrement simultané d'une configuration et d'un portrait personnalisé. |
| POR06-D24 | Permettre l'abandon d'un changement de mode avant enregistrement. |

### E — Génération de configurations

| ID | Formulation originale |
| --- | --- |
| POR06-D25 | Réutiliser exclusivement le générateur POR02. |
| POR06-D26 | Déterminer le catalogue depuis la race et le genre du brouillon. |
| POR06-D27 | Permettre la génération d'une configuration sans créer immédiatement le joueur. |
| POR06-D28 | Autoriser une nouvelle génération sur demande explicite. |
| POR06-D29 | Ne pas remplacer automatiquement une configuration existante. |
| POR06-D30 | Ne jamais substituer un catalogue masculin à un catalogue féminin indisponible. |

### F — Personnalisation manuelle

| ID | Formulation originale |
| --- | --- |
| POR06-D31 | Proposer les composants depuis les catalogues natifs compatibles. |
| POR06-D32 | Distinguer les composants obligatoires, facultatifs et non applicables. |
| POR06-D33 | Respecter les palettes, cardinalités et règles de compatibilité POR01. |
| POR06-D34 | Identifier les ressources candidates et homologuées sans les confondre. |
| POR06-D35 | Préserver les références historiques exactes des configurations existantes. |
| POR06-D36 | Conserver l'édition JSON dans un espace technique avancé, sous validation serveur. |

### G — Prévisualisation

| ID | Formulation originale |
| --- | --- |
| POR06-D37 | Distinguer visuellement le portrait enregistré du portrait en cours d'édition. |
| POR06-D38 | Prévisualiser une configuration compatible avant enregistrement. |
| POR06-D39 | Permettre la prévisualisation d'un nouveau joueur sans identifiant persistant. |
| POR06-D40 | Réutiliser le service de composition POR03 sans nouveau moteur. |
| POR06-D41 | Empêcher une réponse graphique obsolète de remplacer l'aperçu du brouillon courant. |
| POR06-D42 | Ne produire aucune mutation métier lors d'une prévisualisation. |

### H — Portraits personnalisés

| ID | Formulation originale |
| --- | --- |
| POR06-D43 | Permettre la sélection guidée d'une ressource permanente autorisée. |
| POR06-D44 | Appliquer les limites et formats du contrat POR05 validé. |
| POR06-D45 | Préserver les octets du portrait original. |
| POR06-D46 | Ne jamais persister un chemin de cache dans `portrait_path`. |
| POR06-D47 | Ne pas supprimer physiquement un original lors d'un changement de mode. |
| POR06-D48 | Ne pas permettre la sélection de fichiers arbitraires hors des emplacements autorisés. |

### I — Persistance

| ID | Formulation originale |
| --- | --- |
| POR06-D49 | Persister les modifications uniquement lors d'un enregistrement explicite. |
| POR06-D50 | Réutiliser la validation serveur POR01 avant toute écriture graphique. |
| POR06-D51 | Conserver le contrôle de révision et les transactions existantes. |
| POR06-D52 | Préserver le brouillon lors d'un échec d'enregistrement. |
| POR06-D53 | Refuser l'écrasement silencieux d'une modification concurrente. |
| POR06-D54 | Actualiser le portrait courant à partir des données effectivement enregistrées. |

### J — Erreurs et sécurité

| ID | Formulation originale |
| --- | --- |
| POR06-D55 | Réutiliser la session administrative native de Data Studio. |
| POR06-D56 | Exiger une session valide pour les opérations de gestion graphique. |
| POR06-D57 | Ne pas divulguer les ressources graphiques lors d'un refus d'autorisation. |
| POR06-D58 | Respecter les quotas, temporisations et protections POR05 applicables. |
| POR06-D59 | Ne pas inventer de contexte d'équipe ou d'identité manager. |
| POR06-D60 | Conditionner la clôture de POR06 aux preuves d'intégration GAP28, sans clôturer implicitement POR05. |

## 2. Critères d'acceptation

Les identifiants CA01–70 ci-dessous sont propres à POR06.

### Registre et fiche joueur

| ID | Formulation originale |
| --- | --- |
| CA01 | Les miniatures des joueurs enregistrés utilisent le contrat commun POR05. |
| CA02 | Le filtre Présent inclut les portraits procéduraux et personnalisés. |
| CA03 | Le filtre Absent sélectionne les joueurs sans configuration ni référence personnalisée. |
| CA04 | Le mode ambigu est identifiable sans suppression automatique. |
| CA05 | Les requêtes graphiques des lignes non visibles sont réellement différées. |
| CA06 | La navigation entre les pages reste fonctionnelle malgré des erreurs graphiques. |
| CA07 | Le portrait courant de la fiche correspond aux données persistées. |
| CA08 | L'agrandissement utilise un profil supporté par POR05. |
| CA09 | Un échec d'agrandissement ne détruit pas un aperçu disponible. |
| CA10 | Le substitut neutre et un véritable rendu sont distinguables par l'administrateur. |

### Modes et génération

| ID | Formulation originale |
| --- | --- |
| CA11 | Les trois modes de portrait sont accessibles explicitement. |
| CA12 | Un état ambigu historique est signalé sans mutation automatique. |
| CA13 | Une configuration procédurale et une référence personnalisée ne peuvent être enregistrées simultanément. |
| CA14 | L'annulation d'un changement de mode préserve la source enregistrée. |
| CA15 | Une génération utilise le catalogue correspondant exactement à la race et au genre. |
| CA16 | La génération réutilise le moteur POR02. |
| CA17 | Un nouveau joueur peut disposer d'un brouillon avant sa création en base. |
| CA18 | Une régénération ne remplace la configuration persistée qu'après enregistrement. |
| CA19 | Un catalogue indisponible produit un état contrôlé. |
| CA20 | Aucun catalogue masculin ne remplace un catalogue féminin absent. |

### Personnalisation et prévisualisation

| ID | Formulation originale |
| --- | --- |
| CA21 | Les choix de composants proviennent des catalogues natifs. |
| CA22 | Les composants obligatoires et facultatifs sont correctement distingués. |
| CA23 | Les palettes incompatibles ne peuvent être validées. |
| CA24 | Les références historiques ne sont pas silencieusement mises à jour. |
| CA25 | Une configuration JSON invalide ne peut être enregistrée. |
| CA26 | Le portrait enregistré et le brouillon sont clairement distingués. |
| CA27 | Une configuration modifiée peut être prévisualisée avant sauvegarde. |
| CA28 | La prévisualisation fonctionne sans identifiant joueur persistant. |
| CA29 | La prévisualisation utilise le compositeur Pillow existant. |
| CA30 | Une réponse tardive correspondant à un ancien brouillon ne remplace pas l'aperçu courant. |

### Portraits personnalisés et persistance

| ID | Formulation originale |
| --- | --- |
| CA31 | La sélection des portraits personnalisés est limitée aux ressources permanentes autorisées. |
| CA32 | Les formats et limites POR05 sont cohérents entre sélection, validation et résolution. |
| CA33 | Un fichier personnalisé rejeté ne modifie pas l'original. |
| CA34 | Un changement de mode ne supprime pas automatiquement les fichiers originaux. |
| CA35 | Un chemin de cache ne peut être enregistré comme portrait permanent. |
| CA36 | La génération et la prévisualisation ne modifient pas `players`. |
| CA37 | Un enregistrement valide applique uniquement les modifications explicitement demandées. |
| CA38 | Un enregistrement invalide ne modifie pas la fiche persistée. |
| CA39 | Un conflit de révision empêche l'écrasement silencieux. |
| CA40 | Un échec d'enregistrement préserve le brouillon et fournit un diagnostic exploitable. |

### Sécurité, résilience et consolidation

| ID | Formulation originale |
| --- | --- |
| CA41 | Une session administrative valide est exigée pour les opérations graphiques protégées. |
| CA42 | Une session invalide n'autorise ni consultation graphique protégée ni modification. |
| CA43 | Les chemins arbitraires et ressources non autorisées sont refusés. |
| CA44 | Une erreur de prévisualisation ne bloque pas l'édition des autres données du joueur. |
| CA45 | Les quotas et temporisations applicables sont respectés sans boucle de tentatives. |
| CA46 | Une erreur graphique ne rend pas les fiches et le registre inutilisables. |
| CA47 | Les originaux personnalisés restent protégés du nettoyage du cache. |
| CA48 | Aucun contexte métier fictif n'est utilisé pour les portraits Data Studio. |
| CA49 | Les preuves POR01 à POR05 sont réutilisées sans rejeu historique injustifié. |
| CA50 | Les décisions, critères, stories et preuves de GAP28 sont consolidés avant clôture. |

### Prévisualisation — compléments

| ID | Formulation originale |
| --- | --- |
| CA51 | Une modification graphique identifie immédiatement l'aperçu précédent comme obsolète. |
| CA52 | Une prévisualisation correspond à la version exacte du brouillon demandé. |
| CA53 | Une réponse tardive ne remplace pas un aperçu plus récent. |
| CA54 | Aucun joueur temporaire n'est créé pour prévisualiser un nouveau joueur. |
| CA55 | Aucun rendu de brouillon ne crée une association métier permanente. |
| CA56 | L'échec du compositeur n'empêche pas l'enregistrement d'une configuration par ailleurs valide. |

### Persistance — compléments

| ID | Formulation originale |
| --- | --- |
| CA57 | Un changement de mode est persisté atomiquement. |
| CA58 | Une modification sans incidence graphique reste possible malgré un portrait historique invalide, sous réserve des validations applicables. |
| CA59 | Un changement de race ou de genre déclenche la validation de compatibilité nécessaire. |
| CA60 | Un conflit de révision préserve le brouillon sans écraser la modification distante. |
| CA61 | Aucune fusion automatique de configurations concurrentes n'est effectuée. |
| CA62 | Le portrait courant après enregistrement correspond à la configuration réellement persistée. |
| CA63 | Toute normalisation affectant l'apparence est identifiable par l'administrateur. |
| CA64 | Un échec de changement de mode laisse intact l'état précédemment enregistré. |

### Portraits personnalisés et sécurité — compléments

| ID | Formulation originale |
| --- | --- |
| CA65 | Le sélecteur ne présente comme sélectionnables que des ressources permanentes autorisées et compatibles. |
| CA66 | Les formats et limites validés dans POR05 sont respectés dans la sélection et la validation à l'écriture. |
| CA67 | Une modification de la ressource entre sélection et enregistrement empêche sa validation silencieuse. |
| CA68 | Une dissociation du portrait personnalisé laisse l'original intact. |
| CA69 | Une session invalide entraîne le refus des nouvelles opérations graphiques protégées. |
| CA70 | Les prévisualisations successives restent bornées et les diagnostics ne divulguent pas d'informations techniques sensibles. |

## 3. Arbitrages fonctionnels validés

| ID | Sujet | Formulation originale |
| --- | --- | --- |
| A01 | Organisation générale | Conserver le registre sportif existant. |
| A02 | Emplacement de l'éditeur | Enrichir l'onglet Portrait existant. |
| A03 | Miniatures | Conserver initialement PNG 128 pixels. |
| A04 | Fiche individuelle | Conserver le profil 256 pixels. |
| A05 | Agrandissement | Conserver le profil 512 pixels. |
| A06 | Filtre de présence | Inclure les portraits procéduraux et personnalisés, sans assimiler présence et validité. |
| A07 | Modes | Trois modes explicites et un état ambigu historique à résoudre. |
| A08 | Joueur sans portrait | Utiliser N01 dans les consultations métier autorisées. |
| A09 | Erreur d'accès | Ne pas retourner d'image protégée ; conserver seulement un emplacement UI neutre non lié à la ressource. |
| A10 | Génération | Déclenchement manuel, sans régénération automatique à chaque modification. |
| A11 | Prévisualisation | Déclenchement explicite, sans écriture métier. |
| A12 | Comparaison | Présenter portrait enregistré et brouillon distinctement. |
| A13 | Personnalisation | Utiliser des contrôles guidés par les catalogues compatibles. |
| A14 | JSON avancé | Maintenir un mode technique facultatif avec validation obligatoire. |
| A15 | Portrait personnalisé | Sélectionner une ressource permanente existante ; ne pas introduire immédiatement un système complet d'import de fichiers. |
| A16 | Formats personnalisés | Aligner les opérations sur les formats et limites POR05 validés. |
| A17 | Changement de mode | Exiger une confirmation avant de remplacer la source active. |
| A18 | Ancien original | Conserver le fichier permanent, même après dissociation du joueur. |
| A19 | Contexte graphique Studio | Préserver le contexte intrinsèque administratif existant, sans inventer de couleurs officielles. |
| A20 | Séparation des droits | Réutiliser la session Studio, sans identité fictive de manager. |

### Prévisualisation et isolation des brouillons

| ID | Formulation originale |
| --- | --- |
| A21 | Chaque prévisualisation correspond à une version identifiable du brouillon. |
| A22 | Toute modification affectant le rendu rend l'aperçu précédent obsolète. |
| A23 | Un aperçu obsolète peut rester visible à condition d'être clairement identifié comme tel. |
| A24 | Les réponses graphiques anciennes ne remplacent jamais l'aperçu courant. |
| A25 | La prévisualisation d'un nouveau joueur ne nécessite aucune création temporaire en base. |
| A26 | Un rendu de brouillon ne crée aucune association métier de portrait courant ou immuable. |
| A27 | Les prévisualisations utilisent les mécanismes graphiques existants dans les limites de concurrence et de ressources applicables. |
| A28 | L'absence de prévisualisation réussie n'interdit pas l'enregistrement d'une configuration si celle-ci est validée par le serveur. |

### Persistance et concurrence

| ID | Formulation originale |
| --- | --- |
| A29 | Un changement de mode mettant à jour les deux champs graphiques est enregistré atomiquement. |
| A30 | Une modification sans incidence graphique ne nécessite pas de réparer automatiquement un portrait historique invalide. |
| A31 | Toute modification des données déterminant la compatibilité impose une nouvelle validation applicable. |
| A32 | Un conflit de révision conserve le brouillon local et interdit l'écrasement silencieux. |
| A33 | Aucune fusion automatique des configurations graphiques concurrentes n'est réalisée. |
| A34 | La configuration effectivement retournée par le serveur après enregistrement devient la nouvelle référence de consultation. |
| A35 | Une normalisation modifiant effectivement l'apparence ne doit pas être présentée comme une simple opération transparente. |
| A36 | Un échec de validation ou de persistance ne laisse aucun changement partiel de mode de portrait. |

### Portraits personnalisés

| ID | Formulation originale |
| --- | --- |
| A37 | La sélection des portraits personnalisés repose exclusivement sur des ressources permanentes autorisées par le serveur. |
| A38 | Le sélecteur ne constitue pas un explorateur général du système de fichiers. |
| A39 | Les informations de format, taille et dimensions proviennent de la validation réelle de la ressource. |
| A40 | Les règles de sélection, de validation à l'écriture et de résolution utilisent un contrat graphique cohérent avec POR05. |
| A41 | La validité et l'identité de la ressource sélectionnée sont revérifiées lors de l'enregistrement. |
| A42 | Une ressource modifiée depuis sa sélection nécessite une nouvelle validation et une décision explicite de l'administrateur. |
| A43 | La dissociation d'un portrait personnalisé ne déclenche jamais la suppression de son fichier original. |
| A44 | L'import, le remplacement physique et la suppression administrative des fichiers permanents restent hors périmètre de POR06. |

### Sécurité des nouvelles opérations

| ID | Formulation originale |
| --- | --- |
| A45 | Toute demande administrative de génération, prévisualisation ou sélection protégée exige une session Studio valide. |
| A46 | Un brouillon ou une prévisualisation ne crée aucun droit de consultation dans le futur jeu BB. |
| A47 | Les nouvelles opérations graphiques disposent de limites explicites empêchant les demandes illimitées ou les boucles automatiques. |
| A48 | Les diagnostics présentés à l'administrateur ne divulguent ni secrets, ni chemins physiques arbitraires, ni traces techniques sensibles. |

## 4. Écarts et besoins d'intégration

Observations directes du code (sans exécution) :

| ID | Écart identifié | Conséquence | Priorité proposée |
| --- | --- | --- | --- |
| G06-01 | Le filtre Portrait vérifie uniquement `portrait_path`. | Les portraits procéduraux sont considérés à tort comme absents. | P0 |
| G06-02 | Les joueurs sans portrait ne sollicitent pas POR05. | Le substitut universel N01 n'est pas utilisé systématiquement. | P1 |
| G06-03 | `loading="lazy"` est appliqué aux images, mais la requête HTTP est déclenchée immédiatement. | Le chargement réseau n'est pas réellement différé. | P1 |
| G06-04 | L'affichage en édition utilise l'identifiant du joueur enregistré. | Le portrait présenté ne correspond pas nécessairement aux modifications du brouillon. | P0 |
| G06-05 | Les réponses graphiques sont consommées comme de simples blobs. | Le Studio ne distingue pas visuellement un véritable rendu d'un substitut retourné par POR05. | P1 |
| G06-06 | La configuration du portrait est éditée en JSON brut. | Administration difficile et risque d'erreurs de saisie. | P0 |
| G06-07 | Le portrait personnalisé est renseigné par un chemin technique. | Absence de sélection graphique guidée dans l'éditeur. | P1 |
| G06-08 | Le validateur historique des portraits personnalisés accepte uniquement PNG/WebP, avec une limite de 5 Mio et 4 194 304 pixels. | Incohérence avec le contrat POR05 autorisant PNG/JPEG/WebP, 20 Mio et jusqu'à 4096 × 4096 pixels. | P0 |
| G06-09 | Les erreurs d'agrandissement remplacent également le portrait affiché dans la fiche. | Une erreur ponctuelle du grand format peut dégrader un aperçu précédemment disponible. | P1 |

Fonctionnalités complémentaires non identifiées dans l'éditeur :

| ID | Fonctionnalité | Priorité proposée |
| --- | --- | --- |
| G06-10 | Génération d'une configuration depuis POR02 | P0 |
| G06-11 | Prévisualisation d'un joueur non encore enregistré | P0 |
| G06-12 | Prévisualisation des modifications avant enregistrement | P0 |
| G06-13 | Personnalisation guidée depuis les catalogues compatibles | P0 |
| G06-14 | Gestion explicite des changements de mode de portrait | P0 |
| G06-15 | Diagnostic graphique compréhensible par l'administrateur | P1 |
| G06-16 | Gestion de la concurrence entre prévisualisations successives | P1 |

## 5. Risques résiduels

Situations à prévenir, non défauts tous démontrés.

| ID | Risque résiduel | Criticité |
| --- | --- | --- |
| R06-01 | Confusion entre portrait enregistré et brouillon | Critique |
| R06-02 | Prévisualisation d'une configuration incompatible | Critique |
| R06-03 | Mutation involontaire lors d'une prévisualisation | Critique |
| R06-04 | Réponse graphique obsolète | Élevée |
| R06-05 | Saturation par les demandes successives | Élevée |
| R06-06 | Pollution des associations de rendus par les brouillons | Critique |
| R06-07 | Enregistrement différent du portrait prévisualisé | Critique |
| R06-08 | Écrasement d'une modification concurrente | Critique |
| R06-09 | Perte du brouillon après un échec | Élevée |
| R06-10 | Changement involontaire de mode de portrait | Critique |
| R06-11 | Modification silencieuse de l'identité permanente | Critique |
| R06-12 | Impossibilité de modifier une fiche comportant un portrait historique invalide | Élevée |
| R06-13 | Incohérence des formats et limites des fichiers personnalisés | Critique |
| R06-14 | Sélection d'une ressource graphique interdite | Critique |
| R06-15 | Suppression accidentelle d'un original personnalisé | Critique |
| R06-16 | Modification d'un fichier entre sélection et enregistrement | Critique |
| R06-17 | Accès aux brouillons après invalidation de session | Critique |
| R06-18 | Divergence entre le comportement de la prévisualisation et celui de POR05 | Élevée |

| Domaine | Risques | Arbitrages | Critères complémentaires |
|---|---|---|---|
| Prévisualisation | R06-01 à R06-06 | A21–A28 | CA51–CA56 |
| Persistance | R06-07 à R06-12 | A29–A36 | CA57–CA64 |
| Portraits personnalisés | R06-13 à R06-16 | A37–A44 | CA65–CA68 |
| Sécurité transversale | R06-05, R06-17, R06-18 | A45–A48 | CA69–CA70 |

## 6. Backlog — 12 stories

Intitulés et priorités originaux conservés.

| ID | Objet | Critères principaux originaux | Priorité |
| --- | --- | --- | --- |
| POR06-S01 | Intégration du registre existant | CA01–06 | P0 |
| POR06-S02 | Portrait courant et agrandissement | CA07–10 | P0 |
| POR06-S03 | Gestion des modes et états ambigus | CA11–14 | P0 |
| POR06-S04 | Génération de configurations | CA15–20 | P0 |
| POR06-S05 | Personnalisation guidée | CA21–25 | P0 |
| POR06-S06 | Prévisualisation des brouillons | CA26–30, CA36 | P0 |
| POR06-S07 | Sélection des portraits personnalisés | CA31–35 | P0 |
| POR06-S08 | Enregistrement et concurrence | CA37–40 | P0 |
| POR06-S09 | Sécurité administrative | CA41–43 | P0 |
| POR06-S10 | Résilience et continuité | CA44–48 | P0 |
| POR06-S11 | Qualification UX ciblée | CA05, CA10, CA26, CA44 | P1 |
| POR06-S12 | Consolidation GAP28 | CA49–50 | P0 |

Traçabilité consolidée (sans modification des stories) :

| Story | Critères associés |
|---|---|
| S01 | CA01–06 |
| S02 | CA07–10 |
| S03 | CA11–14, CA57, CA64 |
| S04 | CA15–20 |
| S05 | CA21–25, CA59 |
| S06 | CA26–30, CA36, CA51–56 |
| S07 | CA31–35, CA65–68 |
| S08 | CA37–40, CA57–64 |
| S09 | CA41–43, CA69–70 |
| S10 | CA44–48, CA56, CA58, CA70 |
| S11 | Critères d'interaction transversaux |
| S12 | CA49–50 |

## 7. Campagnes

| Campagne | Périmètre original | Scénarios initiaux | Estimation actualisée validée |
| --- | --- | --- | --- |
| C1 | Registre, filtres, miniatures et navigation | 12 | 12 |
| C2 | Fiche, modes et agrandissement | 10 | 10 |
| C3 | Génération et personnalisation | 16 | 16 |
| C4 | Prévisualisation et concurrence des brouillons | 14 | 22 |
| C5 | Portraits personnalisés et persistance | 16 | 30 |
| C6 | Sécurité administrative et résilience | 12 | 18 |
| C7 | Intégration navigateur et consolidation GAP28 | 10 | 10 |
| **Total indicatif** |  | **90** | **118** |

Les 118 scénarios constituent une estimation de couverture, pas une obligation de créer 118 tests distincts. Réutiliser les preuves existantes lorsqu'elles couvrent les exigences.

## 8. Besoins UX

| ID | Mission UX originale | Précision complémentaire |
| --- | --- | --- |
| UX06-01 | Organisation de l'onglet Portrait dans la fiche joueur. | Distinguer consultation et édition |
| UX06-02 | Présentation des trois modes et des états ambigus. | Confirmer les changements de mode destructifs pour la référence active |
| UX06-03 | Navigation parmi les composants graphiques compatibles. | Identifier les composants incompatibles et indisponibles |
| UX06-04 | Comparaison du portrait enregistré et du brouillon. | Identifier les aperçus obsolètes |
| UX06-05 | États de chargement, erreur, substitut et catalogue indisponible. | Préserver le brouillon et les autres informations après une erreur |
| UX06-06 | Sélection des portraits personnalisés. | Présenter les ressources permanentes autorisées et leurs caractéristiques |
| UX06-07 | Accessibilité clavier, dialogues et messages. | Rendre accessibles les confirmations, conflits et diagnostics |
| UX06-08 | Cohérence avec la refonte UX existante de Data Studio. | Conserver les conventions de la refonte UX Data Studio |

Parcours : consultation du registre et de la fiche ; création d'un joueur avec portrait procédural ; modification manuelle ; prévisualisation avant enregistrement ; sélection d'un portrait personnalisé permanent ; changement de mode ; résolution volontaire d'un état ambigu ; erreurs, conflits et invalidations de session.

États visuels : portrait disponible, sans portrait, chargement, substitut N01, erreur graphique, accès refusé, catalogue indisponible, configuration incompatible, brouillon modifié, aperçu obsolète, enregistrement en cours, conflit de révision, session invalide, état ambigu. Ne pas reposer uniquement sur la couleur. Sally propose les arbitrages ergonomiques sans modifier les règles métier. Toute contradiction réelle est soumise à validation. Les maquettes schématiques sont identifiées ; la qualification visuelle utilise de véritables compositions Pillow.

## 9. Traçabilité PL07.3

| Critère | Critères POR06 | Preuve recherchée |
|---|---|---|
| PL07.3-CA33 | CA11–32, CA36–40 | Gestion complète des brouillons et configurations |
| PL07.3-CA34 | CA06, CA09–10, CA44–46 | Continuité réelle de l'interface |
| PL07.3-CA35 | CA33–35, CA47 | Préservation de l'original avec réutilisation des preuves POR04/POR05 |

Les critères complémentaires CA51–70 enrichissent les preuves des trois objectifs sans modifier les libellés PL07.3.

## 10. Préservation des preuves et réserves

- PL07.3 : R1/R2/R3.
- POR01 : contrats graphiques, référentiels et validation.
- POR02 : génération compatible et validation des configurations.
- POR03 : composition Pillow et reproductibilité.
- POR04 : empreintes, cache, concurrence, éviction et atomicité.
- POR05 : API commune, sécurité administrative, profils et résilience.

| CI historique | Objet |
|---|---|
| [49390433706](https://github.com/JeanLamora75/BB/actions/runs/49390433706) | Contrat initial du résolveur |
| [49475634350](https://github.com/JeanLamora75/BB/actions/runs/49475634350) | Confidentialité HTTP et ETag |
| [49476323533](https://github.com/JeanLamora75/BB/actions/runs/49476323533) | Qualification native acquise |
| [49477416508](https://github.com/JeanLamora75/BB/actions/runs/49477416508) | Contexte graphique et projection |
| [49477887825](https://github.com/JeanLamora75/BB/actions/runs/49477887825) | Portraits personnalisés et associations |
| [49488802836](https://github.com/JeanLamora75/BB/actions/runs/49488802836) | Authentification réelle Data Studio |
| [49490608811](https://github.com/JeanLamora75/BB/actions/runs/49490608811) | Quotas HTTP |
| [49493065000](https://github.com/JeanLamora75/BB/actions/runs/49493065000) | Permissions Windows du secret |
| [49496732911](https://github.com/JeanLamora75/BB/actions/runs/49496732911) | Protection des fichiers runtime |

Les registres historiques complets restent incorporés par référence. Aucun rejeu historique injustifié. R25-04 et R25-08-M restent suspendues ; MET-E01 différé ; MET-D01–08 inchangées ; R25-08-D-DEP et R25-09 ouvertes et hors périmètre. POR06 ne clôture pas POR05.

## 11. Conditions de transmission

T01 : validation fonctionnelle acquise. T02 : qualification UX des huit besoins par Sally. T03 : validation des maquettes, interactions et arbitrages UX. T04 : publication versionnée du référentiel fonctionnel et du dossier UX. T05 : identification des éventuels écarts architecturaux réellement bloquants. T06 : autorisation explicite de réalisation sur une branche dédiée.

Plan proposé : DEV06-01 filtres, miniatures et consultation ; DEV06-02 modes et états historiques ; DEV06-03 raccordement POR02 et personnalisation ; DEV06-04 prévisualisation administrative isolée ; DEV06-05 sélection et validation des portraits personnalisés ; DEV06-06 persistance, transitions atomiques et conflits ; DEV06-07 sécurité et résilience ; DEV06-08 intégration UX, qualification navigateur et clôture GAP28.

## 12. Sources immuables

- [docs/architecture/pl07-3/README.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/pl07-3/README.md)
- [docs/architecture/pl07-3/decisions.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/pl07-3/decisions.md)
- [docs/architecture/pl07-3/ecarts.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/pl07-3/ecarts.md)
- [docs/architecture/pl07-3/acceptation.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/pl07-3/acceptation.md)
- [docs/architecture/por05/referentiel-fonctionnel.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/por05/referentiel-fonctionnel.md)
- [docs/architecture/por05/suspension-reprise.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/por05/suspension-reprise.md)
- [docs/architecture/por05/qualification-gap25.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/por05/qualification-gap25.md)
- [docs/architecture/por05/qualification-gap26.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/por05/qualification-gap26.md)
- [docs/architecture/por05/matrice-decisions.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/por05/matrice-decisions.md)
- [docs/architecture/por05/matrice-acceptation.md](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/docs/architecture/por05/matrice-acceptation.md)
- [admin/data-studio/editors/players.mjs](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/admin/data-studio/editors/players.mjs)
- [src/data-studio/services/players.mjs](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/src/data-studio/services/players.mjs)
- [src/data-studio/services/portrait-write-contract.mjs](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/src/data-studio/services/portrait-write-contract.mjs)
- [src/data-studio/services/player-portraits.mjs](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/src/data-studio/services/player-portraits.mjs)
- [scripts/data-studio/server.mjs](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/scripts/data-studio/server.mjs)
- [src/portraits/por05-studio.mjs](https://github.com/JeanLamora75/BB/blob/75e8943c359aaa38c4aabccb4b270c739af8c7db/src/portraits/por05-studio.mjs)

Publication documentaire uniquement ; aucune nouvelle preuve technique revendiquée.
