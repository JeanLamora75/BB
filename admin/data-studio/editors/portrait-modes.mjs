export const modes=Object.freeze(['none','procedural','custom']);
export const modeLabels=Object.freeze({none:'Sans portrait',procedural:'Procédural',custom:'Personnalisé',ambiguous:'Ambigu historique'});
export function storedMode(p){const c=p?.portrait_config!=null,k=p?.portrait_path!=null;return c?(k?'ambiguous':'procedural'):(k?'custom':'none');}
export function transition(draft,from,to){
 if(!modes.includes(to)||![...modes,'ambiguous'].includes(from))throw Error('Mode inconnu');
 if(from===to)return null;
 const removeConfig=to!=='procedural'&&draft.portrait_config!=null,removePath=to!=='custom'&&draft.portrait_path!=null;
 return {to,confirm:from==='ambiguous'||removeConfig||removePath,removeConfig,removePath,fields:{portrait_config:to==='procedural'?structuredClone(draft.portrait_config??null):null,portrait_path:to==='custom'?draft.portrait_path??null:null}};
}
export function incomplete(draft,intent){
 if(intent==='procedural')return draft.portrait_config==null||typeof draft.portrait_config==='string'&&!draft.portrait_config.trim()||draft.portrait_path!=null;
 if(intent==='custom')return typeof draft.portrait_path!=='string'||!draft.portrait_path.trim()||draft.portrait_config!=null;
 return intent==='none'&&(draft.portrait_config!=null||draft.portrait_path!=null);
}
