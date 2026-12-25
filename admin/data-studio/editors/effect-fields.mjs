// UI state only; the server remains authoritative for effect validation.
export function effectFields(type,target,metric,modality){
 const numeric=type==='stat_delta',item=type==='item_add'||type==='item_remove',skill=type==='skill_add'||type==='skill_remove',injury=type==='injury_add'||type==='injury_remove';
 const reference=item?'item':skill?'skill':injury?'injury':null,medical=type==='medical_unavailability',selected=numeric||!!reference||medical;
 const modalities=!selected?[]:target==='all_characters'?(numeric&&['fatigue','morale'].includes(metric)?['instant']:[]):medical?['hours']:item||injury||numeric&&metric==='treasury'?['instant']:skill?['permanent','matches','days','hours','equipment','condition']:['instant','permanent','matches','days','hours','equipment','condition'];
 return {selected,numeric,item,reference,modalities,duration:selected&&modalities.includes(modality)&&['matches','days','hours'].includes(modality),condition:selected&&modalities.includes(modality)&&modality==='condition'};
}
export function setEffectField(input,visible,{required=visible,clear=true}={}){
 const label=input.closest('[data-field]');label.hidden=!visible;
 input.disabled=!visible;input.required=visible&&required;
 if(!visible&&clear)input.value='';
 for(const control of label.querySelectorAll('input,select,button'))if(control!==input){control.disabled=!visible;control.required=false;control.setCustomValidity?.('');}
}
