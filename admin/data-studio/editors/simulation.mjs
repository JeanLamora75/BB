export function attachSimulation({panel,api,payload,forced,active,status}){
 const root=panel.querySelector('[data-simulation]'),trace=root.querySelector('[data-trace]'),summary=root.querySelector('[data-summary]');
 const keys=['health','base_strength','reputation','treasury'];
 const labels={health:'Santé',base_strength:'Force de base',strength:'Force effective',reputation:'Réputation',treasury:'Trésorerie'};
 const defaults={health:100,base_strength:4,reputation:10,treasury:1000,active:[]};
 const inputs=Object.fromEntries(keys.map(k=>[k,root.querySelector('[data-initial="'+k+'"]')]));
 let state,revision=0,busy=false;
 const controls=[...root.querySelectorAll('button'),...Object.values(inputs)];
 function show(data){
  state=data.after;
  summary.replaceChildren();
  for(const k of ['health','strength','reputation','treasury']){
   const p=document.createElement('p');p.textContent=labels[k]+' : '+data.before[k]+' → '+data.after[k];summary.append(p);
  }
  const p=document.createElement('p');p.textContent='Modificateurs actifs : '+(state.active.map(x=>x.code+' ('+(x.delta>0?'+':'')+x.delta+', '+x.remaining+' match(s))').join(' ; ')||'aucun');summary.append(p);
  const title=document.createElement('li');title.textContent=data.outcome?'Résultat : '+data.outcome.code:'Match terminé (fictif)';trace.append(title);
  for(const x of data.trace){const li=document.createElement('li');li.textContent=x.expired?x.code+' : expiration, variation de force '+x.delta:x.code+' : '+labels[x.key]+' '+x.before+' → '+x.after+(x.temporary?' · '+x.duration_matches+' match(s)':'');trace.append(li);}
  if(!data.trace.length){const li=document.createElement('li');li.textContent='Aucun effet appliqué ou expiré.';trace.append(li);}
  while(trace.children.length>200)trace.firstElementChild.remove();
 }
 function reset(){
  revision++;const next={active:[]};
  for(const k of keys){const v=inputs[k].value;if(v===''||!Number.isSafeInteger(Number(v))||Math.abs(Number(v))>2147483647||(k==='health'&&(Number(v)<0||Number(v)>100))||(k==='treasury'&&Number(v)<0)){status('État initial invalide',true);return;}next[k]=Number(v);}
  state={...next,strength:next.base_strength};trace.replaceChildren();summary.replaceChildren();
  for(const k of ['health','strength','reputation','treasury']){const p=document.createElement('p');p.textContent=labels[k]+' : '+state[k];summary.append(p);}
 }
 async function run(action){
  if(busy||!state)return;const n=++revision;busy=true;for(const c of controls)c.disabled=true;
  try{
   const definition=payload();if(!definition.resolution.code)definition.resolution.code='preview';
   const data=await api('/api/mechanics/simulation/'+(action==='match'?'match':'draw'),'POST',action==='match'?{state}:{...definition,state,forcedCode:action==='force'?forced.value:null});
   if(active()&&n===revision)show(data);
  }catch(e){if(active()&&n===revision)status(e.message,true);}
  finally{busy=false;if(active())for(const c of controls)c.disabled=false;}
 }
 for(const k of keys)inputs[k].value=defaults[k];
 root.querySelector('[data-reset]').onclick=reset;
 root.querySelector('[data-sim-random]').onclick=()=>run('random');
 root.querySelector('[data-sim-force]').onclick=()=>run('force');
 root.querySelector('[data-match]').onclick=()=>run('match');
 for(const c of controls)c.disabled=false;
 reset();
}
