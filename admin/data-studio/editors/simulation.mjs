export function attachSimulation({panel,api,payload,forced,active,status}){
 const root=panel.querySelector('[data-simulation]'),trace=root.querySelector('[data-trace]'),summary=root.querySelector('[data-summary]');
 const keys=['ma','st','ag','av','popularity','fatigue','morale','coach_popularity','treasury'],labels=['MA','ST','AG','AV','Popularité','Fatigue','Moral','Popularité entraîneur','Trésorerie'];
 const defaults=[4,4,2,9,10,50,70,10,1000],inputs=keys.map(k=>root.querySelector('[data-initial="'+k+'"]'));
 let state,revision=0,busy=false;
 const controls=[...root.querySelectorAll('button'),...inputs];
 const render=s=>{summary.replaceChildren();for(const [i,k] of keys.entries()){const p=document.createElement('p');p.textContent=labels[i]+' : '+s[k]+(s.effective&&s.effective[k]!==s[k]?' → '+s.effective[k]:'');summary.append(p);}const p=document.createElement('p');p.textContent='Blessures : '+(s.injuries.join(', ')||'aucune')+' · Compétences : '+(s.effective_skills??s.skills).join(', ')+' · Modificateurs : '+s.active.length;summary.append(p);};
 function reset(){revision++;state=Object.fromEntries(keys.map((k,i)=>[k,Number(inputs[i].value)]));Object.assign(state,{active:[],injuries:[],skills:[],inventory:{}});trace.replaceChildren();render(state);}
 async function run(action){if(busy)return;busy=true;const n=++revision;controls.forEach(c=>c.disabled=true);
  try{const tick=['matches','days'].includes(action),definition=payload();const data=await api('/api/mechanics/simulation/'+(tick?'match':'draw'),'POST',tick?{state,unit:action}:{...definition,state,forcedCode:action==='force'?forced.value:null});if(active()&&n===revision){state=data.after;render(state);for(const step of data.cascade??[]){const li=document.createElement('li');li.textContent='Résolution '+step.resolution_code+' → '+step.outcome_code+(step.face!=null?' · face '+step.face:'');trace.append(li);}for(const x of data.trace){const li=document.createElement('li');li.textContent=x.code+' : '+(x.expired?'expiration':JSON.stringify(x.before)+' → '+JSON.stringify(x.after));trace.append(li);}}}catch(e){if(active())status(e.message,true);}finally{busy=false;if(active())controls.forEach(c=>c.disabled=false);}
 }
 inputs.forEach((v,i)=>v.value=defaults[i]);root.querySelector('[data-reset]').onclick=reset;root.querySelector('[data-sim-random]').onclick=()=>run('random');root.querySelector('[data-sim-force]').onclick=()=>run('force');root.querySelector('[data-match]').onclick=()=>run('matches');root.querySelector('[data-day]').onclick=()=>run('days');reset();
}
