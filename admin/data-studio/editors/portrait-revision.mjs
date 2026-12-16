// Appearance revision follows the saved configuration, not the number of draft edits.
function equalJSON(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equalJSON(a[k],b[k]));
}
export function appearanceRevision(config,saved){
 if(!config||typeof config!=='object'||Array.isArray(config)||!config.identity||typeof config.identity!=='object'||Array.isArray(config.identity))return config;
 if(!Number.isInteger(config.identity.appearanceRevision)||config.identity.appearanceRevision<1)return config;
 // Do not fabricate a baseline for a malformed historical configuration.
 if(saved!=null&&(!Number.isInteger(saved?.identity?.appearanceRevision)||saved.identity.appearanceRevision<1))return config;
 const next=structuredClone(config);
 next.identity.appearanceRevision=saved==null?1:saved.identity.appearanceRevision+Number(['template','components','palettes','markings'].some(k=>!equalJSON(saved[k],next[k])));
 return next;
}
