// WM-DA05 optional art. Native controls remain usable if any asset is missing.
export const cameraIcons = Object.freeze({out:'zoom-moins',in:'zoom-plus',fit:'recentrer',left:'gauche',right:'droite',up:'haut',down:'bas'});
export const atlasGroups = Object.freeze({
  buttons: ['BTN03-bouton-cartographique.png', ...['survole','presse','selectionne','desactive','focus-overlay'].map(x=>'BTN03-bouton-cartographique-'+x+'.png'), ...Object.values(cameraIcons).map(x=>'ICO01-'+x+'.png'),'ICO01-aide.png'],
  access: ['ICO02-accessible.png','ICO02-verrouille.png'],
  frame: ['FRM01-cadre-carte.png'],
  register: ['LST01-ligne-registre.png'],
  separator: ['SEP01-separateur-ornemental.png']
});
export const ornamentUrl = name => new URL('../../../assets/world/ornaments/'+name, import.meta.url).href;

// A conservative screen-space label reservation; codes are the fallback, not new IDs.
// Keep badge anchors unchanged. Prefer names on wide screens; omit colliding text.
export function worldLabel(region,p,viewport,occupied) {
  const candidates = viewport.width >= 680 ? [region.name, region.regionId] : [region.regionId];
  for (const text of candidates) {
    if (!text) continue;
    const half = Math.max(12, Array.from(text).length*4.8+6);
    const rect={left:p.x-half,right:p.x+half,top:p.y+4,bottom:p.y+22};
    if (rect.left<0||rect.right>viewport.width||rect.top<0||rect.bottom>viewport.height) continue;
    if (occupied.some(r=>rect.left<r.right&&rect.right>r.left&&rect.top<r.bottom&&rect.bottom>r.top)) continue;
    occupied.push(rect); return {text,rect};
  }
  return null;
}
function preload(name) {
  return new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>resolve(true); img.onerror=()=>resolve(false);
    img.src=ornamentUrl(name);
  });
}
function attachIcon(node,name) {
  if(!node) return;
  const text=document.createElement('span'); text.className='wm-control-label';
  text.textContent=node.textContent.trim();
  const img=document.createElement('img'); img.className='wm-control-icon'; img.alt='';
  img.width=26;img.height=26;img.src=ornamentUrl('ICO01-'+name+'.png');
  node.replaceChildren(img,text);
}
export function initAtlasArt() {
  for(const [group,files] of Object.entries(atlasGroups)){
    Promise.all(files.map(preload)).then(results=>{
      if(!results.every(Boolean)) return; // Keep existing CSS and text.
      if(group==='buttons'){
        for(const [key,name] of Object.entries(cameraIcons)) attachIcon(document.querySelector('[data-camera="'+key+'"]'),name);
        attachIcon(document.querySelector('.map-help summary'),'aide');
      }
      document.body.dataset['wmArt'+group[0].toUpperCase()+group.slice(1)]='ready';
    });
  }
}
if(typeof document!=='undefined') initAtlasArt();
