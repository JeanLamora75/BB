export async function attachObjectiveEditor({labelFor,allowedRow,fields,panel,api,record,active,status}){
 const get=k=>fields.querySelector('[name="'+k+'"]'),q=k=>panel.querySelector('[data-'+k+']');
 const effects=await api('/api/references/effects');if(!active())return null;
 let rewards=[],facts=[],state,accepted=false,settled=false,busy=false;
 const source=record.code||record.sourceCode;
 if(source){const data=await api('/api/mechanics/objectives/'+source);if(!active())return null;rewards=data.rewards;}
 const payload=()=>({objective:{code:get('code').value||'preview',sponsor_code:get('sponsor_code').value||null,name_key:get('name_key').value,metric:get('metric').value,target:get('target').value,period:get('period').value,period_matches:get('period_matches').value===''?null:Number(get('period_matches').value),reward_policy:get('reward_policy').value},rewards:rewards.map(r=>({threshold:r.threshold,effect_code:r.effect_code}))});
 function render(){
  const list=q('rewards');list.replaceChildren();
  for(const [i,r] of rewards.entries()){
   const row=document.createElement('div');row.className='reward-row';
   const title=document.createElement('strong');title.className='sp-tier-number';title.textContent='Palier '+(i+1);row.append(title);
   const threshold=document.createElement('input');threshold.type='number';threshold.min='0';threshold.step='1';threshold.value=r.threshold??'';threshold.setAttribute('aria-label','Seuil');threshold.oninput=()=>{r.threshold=threshold.value===''?null:Number(threshold.value);};
   const select=document.createElement('select');select.setAttribute('aria-label','Effet de récompense');select.add(new Option('— Choisir —',''));for(const e of effects.filter(e=>(!e.archived&&allowedRow(e))||e.code===r.effect_code))select.add(new Option(labelFor('effects',e),e.code));select.value=r.effect_code;select.onchange=()=>r.effect_code=select.value;
   row.append(threshold,select);
   for(const [label,step] of [['↑',-1],['↓',1],['Retirer',0]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.setAttribute('aria-label',(step===-1?'Monter':step===1?'Descendre':'Retirer')+' le palier '+(i+1));b.disabled=step!==0&&(i+step<0||i+step>=rewards.length);b.onclick=()=>{if(step===0)rewards.splice(i,1);else [rewards[i],rewards[i+step]]=[rewards[i+step],rewards[i]];render();};row.append(b);}
   list.append(row);
  }
  if(!rewards.length)list.textContent='Aucun effet de récompense.';
 }
 function reset(){facts=[];accepted=false;settled=false;state={ma:4,st:4,ag:2,av:9,popularity:10,fatigue:50,morale:70,coach_popularity:10,treasury:1000,injuries:[],skills:[],inventory:{},active:[]};q('result').textContent='Contrat non accepté · Trésorerie 1000 PO';q('facts').textContent='Aucun fait';q('accept').disabled=false;q('fact').disabled=true;q('settle').disabled=true;}
 async function test(validated){
  if(busy)return;busy=true;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{const p=await api('/api/mechanics/objectives/preview','POST',{...payload(),state,facts,matchCode:'match_1',periodMatchCodes:payload().objective.period==='matches'?Array.from({length:Math.min(100,payload().objective.period_matches??0)},(_,i)=>'match_'+(i+1)):[],accepted,settled,validated});if(!active())return;state=p.after;settled=p.settled;q('result').textContent='Progression : '+p.progress+' · Paliers : '+(p.rewards.map(r=>r.threshold+' / '+r.effect_code).join(', ')||'aucun')+' · Trésorerie '+p.before.treasury+' → '+p.after.treasury+(p.reason==='already_settled'?' · Déjà réglé':p.settled?' · Réglé':' · Aperçu')+(p.trace.length?' · '+p.trace.map(t=>t.code+': '+t.before+' → '+t.after).join(' ; '):'');}
  catch(e){if(active())status(e.message,true);}finally{busy=false;if(active()){buttons.forEach(b=>b.disabled=false);q('accept').disabled=accepted;q('fact').disabled=!accepted||settled;q('settle').disabled=!accepted;render();}}
 }
 q('add').onclick=()=>{if(!busy&&rewards.length<100){rewards.push({threshold:0,effect_code:''});render();}};
 q('reset').onclick=()=>{if(!busy)reset();};
 q('accept').onclick=()=>{if(!busy&&!accepted){accepted=true;q('accept').disabled=true;q('fact').disabled=false;q('settle').disabled=false;q('result').textContent='Contrat accepté avant le match.';}};
 q('fact').onclick=()=>{if(!busy&&accepted&&!settled){const key=q('key').value;const amount=Number(q('amount').value);if(!/^[a-z][a-z0-9_]{0,79}$/.test(key)||!Number.isInteger(amount)||amount<1||facts.length>=1000){status('Fait invalide ou limite atteinte',true);return;}facts.push({key,match_code:'match_1',metric:get('metric').value,amount,homologated:q('homologated').checked});q('facts').textContent=facts.map(f=>f.key+' : '+f.amount+(f.homologated?' homologué':' non homologué')).join(' ; ');}};
 q('preview').onclick=()=>test(false);q('settle').onclick=()=>test(true);
 panel.hidden=false;render();reset();return payload;
}
