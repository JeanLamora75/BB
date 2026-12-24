import {state} from '/static/roughby-module-ui.mjs';
const unavailable=()=>import('/static/roughby-unavailable.mjs');
const registry=new Map([
  ['/game/onboarding',()=>import('/static/roughby-onboarding.mjs')],
  ['/game/office',()=>import('/static/roughby-office.mjs')],
  ['/game/composition',()=>import('/static/roughby-lineup.mjs')],
  ['/game/team',()=>import('/static/roughby-team.mjs')],
  ['/game/staff',()=>import('/static/roughby-staff.mjs')],
  ['/game/finances',()=>import('/static/roughby-finances.mjs')],
  ['/game/facilities',()=>import('/static/roughby-facilities.mjs')],
  ['/game/world',()=>import('/static/roughby-world.mjs')],
  ['/game/recruitment',()=>import('/static/roughby-recruitment.mjs')],
  ...['inbox','competitions','match','settings'].map(name=>['/game/'+name,unavailable])
]);
const host=document.querySelector('#game-content');
let generation=0, controller, active, queue=Promise.resolve();
function selection(route) {
  document.querySelectorAll('[data-route]').forEach(a=>{
    if(a.getAttribute('href')===(route==='/game/recruitment'?'/game/team':route)) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  document.querySelectorAll('.nav-group').forEach(group=>group.open=false);
}
async function request(path,init={},signal) {
  if(!path.startsWith('/api/')) throw Error('API hors périmètre');
  const response=await fetch(path,{...init,credentials:'same-origin',signal});
  if(response.status===401){location.replace('/login');throw Error('Session expirée');}
  // Training commands need the authoritative refusal payload, not a generic network error.
  if(!response.ok&&!(path==='/api/club/training'&&init.method==='POST')) throw Error('Service indisponible');
  return response;
}
let treasuryRevision=0;
async function refreshTreasury(session,signal){
 const revision=++treasuryRevision;
 const target=document.querySelector('.global-status span:nth-child(2)');
 if(!target||!session.clubInitialized||!session.clubId)return;
 try{
  const club=await (await request('/api/clubs/'+encodeURIComponent(session.clubId),{cache:'no-store'},signal)).json();
  if(!signal.aborted&&revision===treasuryRevision&&Number.isSafeInteger(club.treasury))target.textContent='Trésorerie : '+club.treasury.toLocaleString('fr-FR')+' PO';
 }catch{}
}
let currentSession=null;
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.data?.type!=='roughby:travel-settled'||document.body.dataset.route!=='/game/world')return;
 const frame=active?.root.querySelector('iframe.world-frame');
 if(!frame||event.source!==frame.contentWindow||!currentSession||!controller)return;
 void refreshTreasury(currentSession,controller.signal);
});
function navigate(target,{push=true,focus=true,teamTab}={}) {
  if(!registry.has(target)) return;
  if(active?.module.canLeave && !active.module.canLeave()){if(!push)history.replaceState({},'',document.body.dataset.route);return;}
  const id=++generation;
  controller?.abort();
  const nextController=new AbortController(); controller=nextController;
  const signal=nextController.signal;
  queue=queue.catch(()=>{}).then(async()=>{
    if(id!==generation) return;
    if(active) {
      const previous=active; active=null;
      try{await previous.module.unmount();}catch{}finally{previous.root.remove();}
    }
    if(id!==generation) return;
    state(host,'Chargement','Chargement du module…');
    try {
      const session=await (await request('/api/session',{},signal)).json();
      if(signal.aborted||id!==generation) return;
      currentSession=session;void refreshTreasury(session,signal);
      const route=session.clubInitialized?(target==='/game/onboarding'?'/game/office':target):'/game/onboarding';
      if(location.pathname!==route) history[push&&route===target?'pushState':'replaceState']({},'',route);
      document.body.dataset.route=route;
      selection(route);
      const module=await registry.get(route)();
      if(signal.aborted||id!==generation) return;
      const root=document.createElement('div'); root.className='module-root';
      host.replaceChildren(root); active={module,root};
      await module.mount(Object.freeze({root,signal,navigate,teamTab,request:(path,init)=>request(path,init,signal)}));
      if(signal.aborted||id!==generation) return;
      if(focus) host.focus({preventScroll:true});
    } catch(error) {
      if(signal.aborted||id!==generation) return;
      if(active){const previous=active;active=null;try{await previous.module.unmount();}catch{}previous.root.remove();}
      const panel=state(host,'Impossible de charger le module','Réessayez ou reconnectez-vous.','alert');
      const retry=document.createElement('button');retry.textContent='Réessayer';retry.addEventListener('click',()=>navigate(target,{push:false,teamTab}),{once:true});panel.append(retry);
    }
  });
}
document.querySelectorAll('.nav-group').forEach(group=>group.addEventListener('toggle',()=>{
  if(group.open) document.querySelectorAll('.nav-group[open]').forEach(other=>{if(other!==group) other.open=false;});
}));
document.addEventListener('click',event=>{
  if(!event.target.closest('.nav-group')) document.querySelectorAll('.nav-group[open]').forEach(group=>group.open=false);
  const a=event.target.closest('a[data-route]');
  if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
  const url=new URL(a.href); if(url.origin!==location.origin||!registry.has(url.pathname)) return;
  event.preventDefault(); navigate(url.pathname);
});
window.addEventListener('popstate',()=>navigate(location.pathname,{push:false}));
document.addEventListener('keydown',event=>{if(event.key==='Escape')document.querySelectorAll('.nav-group[open]').forEach(group=>{group.open=false;group.querySelector('summary').focus();});});
navigate(document.body.dataset.route,{push:false,focus:false});
