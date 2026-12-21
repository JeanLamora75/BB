export function attachEffectEditor({fields,panel,api,status,active=()=>!panel.hidden}){
 const get=k=>fields.querySelector('[name="'+k+'"]'),q=k=>panel.querySelector('[data-'+k+']');
 const initial=()=>({ma:4,st:4,ag:2,av:9,popularity:10,fatigue:50,morale:70,coach_popularity:10,treasury:1000,injuries:[],skills:[],inventory:{},active:[]});
 const stateInput=panel.querySelector('[name=preview_state]');let revision=0;
 panel.querySelectorAll('[data-effect-roster]').forEach(el=>el.remove());
 const rosterInput=document.createElement('input');rosterInput.type='text';rosterInput.value='20, 50, 95, 100';const rosterLabel=document.createElement('label');rosterLabel.dataset.effectRoster='';rosterLabel.textContent='Fatigues initiales des joueurs (séparées par des virgules)';rosterLabel.append(rosterInput);stateInput.parentElement.after(rosterLabel);rosterInput.oninput=()=>{revision++;q('result').textContent='';};
 const read=k=>get(k).value||null;
 function refresh(){revision++;q('result').textContent='';const numeric=read('type')==='stat_delta',key=read('target')==='coach'?'coach_popularity':read('metric');const collective=read('target')==='all_characters';rosterLabel.hidden=!collective;rosterLabel.style.display=collective?'':'none';stateInput.parentElement.hidden=!numeric||collective;stateInput.parentElement.style.display=numeric&&!collective?'':'none';stateInput.value=initial()[key]??0;q('state-label').textContent='Valeur initiale fictive — '+(key??'');}
 for(const k of ['type','target','metric','modality'])get(k).addEventListener('change',refresh);
 for(const k of ['reference_code','value','duration','duration_condition_code'])for(const event of ['input','change'])get(k).addEventListener(event,()=>{revision++;q('result').textContent='';});
 stateInput.oninput=()=>{revision++;q('result').textContent='';};
 q('test').onclick=async()=>{const n=++revision;try{
 const effect={code:read('code')??'preview',type:read('type'),target:read('target'),metric:read('metric'),reference_code:read('reference_code'),value:read('value')===null?null:Number(read('value')),modality:read('modality'),duration:read('duration')===null?null:Number(read('duration')),duration_condition_code:read('duration_condition_code')};
 const state=initial();if(effect.target==='all_characters'){const values=rosterInput.value.split(',').map(v=>v.trim());if(values.some(v=>!/^\d+$/.test(v)||Number(v)>100))throw Error('Fatigues fictives invalides (0 à 100)');state.roster=values.map((v,i)=>({id:String(i+1),fatigue:Number(v)}));}else if(effect.type==='stat_delta')state[effect.target==='coach'?'coach_popularity':effect.metric]=Number(stateInput.value);
 if(effect.type==='injury_remove')state.injuries=[effect.reference_code];
 if(effect.type==='skill_remove')state.skills=[effect.reference_code];
 if(effect.type==='item_remove')state.inventory[effect.reference_code]=effect.value;
 const p=await api('/api/mechanics/effects/preview','POST',{effect,state,source:'preview_item',conditionResults:effect.duration_condition_code?{[effect.duration_condition_code]:true}:{}});
 if(n===revision&&active()){const result=q('result');result.replaceChildren();for(const x of p.trace){const line=document.createElement('span');line.className='sp-effect-trace';line.textContent=(x.character_id?'Joueur '+x.character_id+' : ':'')+JSON.stringify(x.before)+' → '+JSON.stringify(x.after)+(x.temporary?' · '+x.modality:'');result.append(line);}const note=document.createElement('span');note.textContent='État fictif uniquement.';result.append(note);}
 }catch(e){if(n===revision&&active())status(e.message,true);}};
 panel.hidden=false;refresh();
}
