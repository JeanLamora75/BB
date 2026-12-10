# PostgreSQL BB — emplacement unique

Décision utilisateur : BB/pgsql/ est l'unique emplacement local. bin/, lib/, share/, pgdata/, archives/, config/, logs/ et staging/ y résident directement. Le répertoire est ignoré par Git, ainsi que l'ancien emplacement pendant la migration. Ce document remplace les chemins historiques des documents du spike. Les scripts restent dans scripts/data-studio/ pour ce lot ; aucun déplacement de code métier.

Le lanceur refuse de préparer une nouvelle installation tant que .bb-data-studio-runtime existe (BB-PG-MIGRATE). Arrêter l'instance historique après identification, vérifier l'absence de postmaster.pid et de processus propriétaire, puis déplacer le répertoire sur le même volume et remonter le contenu de postgresql/ dans pgsql/. Ne pas écraser de fichiers ni supprimer les données, les secrets ou le ZIP. Conserver les ACL. Aucune réinitialisation. Vérifier le diagnostic et démarrer seulement si le cluster est présent. Les documents de conception antérieurs restent historiques.

83 tests locaux Node 22.16.0 passent. La migration Windows effective et le redémarrage restent à effectuer. Le verrou résiduel doit être traité uniquement après arrêt de l'ancien lanceur et du serveur.
