// Only static, non-sensitive diagnostic codes cross the authenticated API.
const messages=Object.freeze({
  PORTRAIT_PYTHON_MISSING:'Le moteur Python portable de Roughby est absent. Vérifiez le dossier python puis relancez le jeu.',
  PORTRAIT_DEPENDENCY_UNAVAILABLE:'Une dépendance du moteur de portraits est indisponible.',
  PORTRAIT_CACHE_UNAVAILABLE:'Le cache privé des portraits est indisponible ou ses permissions ne sont pas conformes.',
  CACHE_UNAVAILABLE:'Le cache privé des portraits est indisponible.',
  PORTRAIT_GENERATOR_UNAVAILABLE:'Le moteur de portraits ne répond pas. Vérifiez son installation et relancez Roughby.',
  PORTRAIT_VALIDATOR_UNAVAILABLE:'Le validateur de portraits est indisponible.',
  NOT_HOMOLOGATED:'Le catalogue graphique de cette race ne dispose pas de l’homologation requise.',
  CATALOGUE_UNAVAILABLE:'Le catalogue graphique de cette race est indisponible.',
  NO_COMPATIBLE_CONFIGURATION:'Aucune configuration graphique compatible n’a été trouvée.',
  HISTORICAL_REFERENCE_UNAVAILABLE:'Une référence graphique nécessaire est indisponible.',
  RESOURCE_DIGEST_MISMATCH:'L’intégrité d’une ressource graphique ne correspond pas au manifeste.',
  UNPROVEN_GRAPHIC_COMBINATION:'La combinaison graphique n’est pas homologuée.',
  PRODUCTION_MODE_REQUIRED:'Le mode graphique de production est obligatoire.',
  INVALID_GRAPHIC_IDENTITY:'L’identité graphique ne correspond pas au joueur.',
  GRAPHIC_REFERENCE_CHANGED:'Les références graphiques ont changé. La reprise ne peut pas modifier le portrait enregistré.',
  REFERENCES_CHANGED:'Les référentiels sportifs ont changé depuis le tirage initial.',
  INVALID_MASTER:'Le portrait composé ne satisfait pas aux contrôles de conformité.',
  COMPOSITION_FAILED:'La composition ou la vérification d’un portrait a échoué.',
  ROSTER_PREPARATION_FAILED:'La préparation de l’effectif a échoué.',
  PORTRAIT_OPEN_FAILED:'La préparation du moteur de portraits a échoué.',
  PORTRAIT_GENERATION_FAILED:'Le tirage graphique du joueur a échoué.',
  CLUB_PERSISTENCE_FAILED:'La sauvegarde de la fondation a échoué.',
  CLUB_DB_ACCESS:'Les droits PostgreSQL ne permettent pas cette opération.',
  CLUB_DB_SCHEMA:'Le schéma PostgreSQL ne correspond pas aux attentes.',
  CLUB_DB_CONSTRAINT:'Une contrainte PostgreSQL empêche la finalisation.',
  GENERATION_FAILED:'La génération a été interrompue. Réessayez ou communiquez ce code au support.'
});
const has=code=>typeof code==='string'&&Object.hasOwn(messages,code);
export function diagnosticCode(error,fallback='GENERATION_FAILED'){
  for(const code of [error?.code,error?.message])if(has(code))return code;
  if(error?.code==='ERR_MODULE_NOT_FOUND'||error?.code==='MODULE_NOT_FOUND')return 'PORTRAIT_DEPENDENCY_UNAVAILABLE';
  if(error?.code==='42501')return 'CLUB_DB_ACCESS';
  if(['42P01','42703','42883'].includes(error?.code))return 'CLUB_DB_SCHEMA';
  if(['23502','23503','23505','23514'].includes(error?.code))return 'CLUB_DB_CONSTRAINT';
  return has(fallback)?fallback:'GENERATION_FAILED';
}
export function publicDiagnostic(stored){
  const code=has(stored)?stored:'GENERATION_FAILED';
  return {code,message:messages[code]};
}
export function diagnosticError(code){return Object.assign(Error(code),{code});}
