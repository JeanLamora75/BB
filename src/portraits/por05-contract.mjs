import {createHash} from 'node:crypto';
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export const failure=(code,status)=>Object.assign(new Error(code),{code,status});
export function profile(params){
 const allowed=new Set(['size','format','lossless','quality']);
 for(const k of params.keys())if(!allowed.has(k)||params.getAll(k).length!==1)throw failure('INVALID_REQUEST',400);
 const size=params.get('size')??'128',format=params.get('format')??'png',lossless=params.get('lossless')??'true',quality=params.get('quality');
 if(!['64','128','256','512'].includes(size)||!['png','webp'].includes(format)||!['true','false'].includes(lossless)||
 (format==='png'&&(params.has('lossless')||quality!==null))||
 (lossless==='true'&&quality!==null)||(quality!==null&&!['85','75'].includes(quality)))throw failure('INVALID_PROFILE',400);
 return {size:Number(size),format,lossless:lossless==='true',quality:lossless==='false'?Number(quality??85):null};
}
export function mode(player){
 const c=player.portrait_config!=null,p=player.portrait_path!=null;
 return c?(p?'ambiguous':'procedural'):(p?'custom':'none');
}
export const profiles=()=>[64,128,256,512].flatMap(size=>[
 {size,format:'png',lossless:true,quality:null},{size,format:'webp',lossless:true,quality:null},
 ...[85,75].map(quality=>({size,format:'webp',lossless:false,quality}))]);
export const profileKey=p=>[p.size,p.format,p.lossless?'lossless':p.quality].join(':');
export function logical(playerId,sourceMode,p,fields={}){
 return {contractVersion:1,playerId,sourceMode,resolvedMode:null,status:'not_materialized',code:null,profile:p,renderId:null,fallback:false,retryable:false,...fields};
}
export function route(path){
 const m=/^\/api\/v1\/players\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/portrait(?:\/(metadata|renders\/([a-f0-9]{64})))?$/i.exec(path);
 if(!m)return null;return {playerId:m[1].toLowerCase(),kind:m[2]==='metadata'?'metadata':m[3]?'render':'current',renderId:m[3]?.toLowerCase()};
}
