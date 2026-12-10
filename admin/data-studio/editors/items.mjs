export async function attachItemPreview({fields,panel,api,record,active,status}){
 const get=k=>fields.querySelector('[name="'+k+'"]'),q=k=>panel.querySelector('[data-'+k+']');
 let state,stock,instance,busy=false;
 const saved=record.code&&!record.sourceCode?record:null;
 function reset(){
  const initial=Number(q('stock').value);
  if(!Number.isInteger(initial)||initial<0||initial>2147483647||q('stock').value===''){status('Stock initial invalide',true);return false;}
  state={ma:4,st:4,ag:2,av:9,popularity:10,fatigue:50,morale:70,coach_popularity:10,treasury:1000,injuries:[],skills:[],inventory:{},active:[]};
  stock=initial;instance={code:'instance_1',item_code:saved?.code,resolution_code:saved?.resolution_code,initial_outcome_code:null,applied_delta:null,equipped:false};
  q('result').textContent='Fatigue 50 · ST 4 · Stock '+stock;q('history').textContent='';return true;
 }
 function matches(){return saved&&['code','kind','resolution_code'].every(k=>get(k).value===String(saved[k]));}
 async function run(action){
  if(busy||!state)return;
  if(!matches()){status('Enregistrer la définition puis rouvrir la fiche avant le test.',true);return;}
  busy=true;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{
   const p=await api('/api/mechanics/items/preview','POST',{itemCode:saved.code,action,state,stock,instance,forcedCode:q('forced').value||null});
   if(!active())return;
   state=p.after;if(p.stockAfter!==undefined)stock=p.stockAfter;if(p.instance)instance=p.instance;
   q('result').textContent='Fatigue '+p.before.effective.fatigue+' → '+p.after.effective.fatigue+' · ST '+p.before.strength+' → '+p.after.strength+(saved.kind==='consumable'?' · Stock '+p.stockBefore+' → '+stock:' · '+(instance.equipped?'Équipé':'Retiré')+' · Résultat initial : '+(instance.initial_outcome_code??'non identifié'));
   const li=document.createElement('li');li.textContent=action+' : '+(p.outcome?.code??p.reason??'aucun résultat')+' · '+q('result').textContent;q('history').append(li);while(q('history').children.length>100)q('history').firstElementChild.remove();
  }catch(e){if(active())status(e.message,true);}finally{busy=false;if(active())buttons.forEach(b=>b.disabled=false);}
 }
 panel.hidden=false;q('actions').hidden=!saved;q('hint').textContent=saved?'Test local de la définition enregistrée, sans écriture SQL.':'Enregistrer l’objet avant de le tester.';
 if(!saved)return;
 const resolution=await api('/api/mechanics/resolutions/'+saved.resolution_code);if(!active())return;
 q('forced').replaceChildren(new Option('Aléatoire',''));for(const o of resolution.outcomes)q('forced').add(new Option(o.face!=null?'Face '+o.face:'Résultat '+(resolution.outcomes.indexOf(o)+1),o.code));
 q('consume').hidden=saved.kind!=='consumable';q('equip').hidden=q('unequip').hidden=saved.kind!=='equipment';q('stock-label').hidden=saved.kind!=='consumable';
 q('stock').value='2';q('reset').onclick=()=>{if(!busy)reset();};q('consume').onclick=()=>run('consume');q('equip').onclick=()=>run('equip');q('unequip').onclick=()=>run('unequip');for(const b of panel.querySelectorAll('button'))b.disabled=false;reset();
}
