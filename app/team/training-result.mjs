// Presentation only: never draw a business outcome in the browser.
export async function renderTrainingResult(dialog,result,{signal,onContinue,onRetry,injuryLabel=code=>code}={}){
 const face=result.outcome?.face;
 if(!Number.isInteger(face)||face<1||face>6)throw Error('Résultat serveur invalide');
 const outcome=face===1?'injury':face<=3?'neutral':'success';
 if(result.occurred!==true||result.cascade?.[0]?.face!==face)throw Error('Résultat serveur incohérent');
 const el=(tag,text)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;return node;};
 const die=el('img');die.className='rb-training-die';die.alt='Dé à six faces';
 const skip=el('button','Passer l’animation');skip.type='button';
 dialog.replaceChildren(el('h2','Résolution de l’entraînement'),die,skip);
 dialog.removeAttribute('aria-labelledby');dialog.setAttribute('aria-label','Résolution de l’entraînement');
 let skipped=false;skip.addEventListener('click',()=>{skipped=true;},{once:true});
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(const visualFace of [1,4,2,6,3,5]){
   if(skipped||signal?.aborted)break;
   die.src='/static/training-d6-'+visualFace+'.webp';
   await new Promise(resolve=>setTimeout(resolve,90));
  }
 }
 if(signal?.aborted||!dialog.open)return;
 die.src='/static/training-d6-'+face+'.webp';die.alt='Résultat du dé : '+face;
 dialog.dataset.outcome=outcome;
 const title={success:'Entraînement réussi',neutral:'Sans progression',injury:'Blessure'}[outcome];
 dialog.replaceChildren(el('h2',title),die);
 for(const [key,label] of [['ma','MOU'],['st','FOR'],['ag','AGI'],['av','ARM'],['treasury','Trésorerie'],['fatigue','Fatigue']]){
  const before=result.before?.effective?.[key]??result.before?.[key],after=result.after?.effective?.[key]??result.after?.[key];
  if(before!=null&&after!=null&&(before!==after||['treasury','fatigue'].includes(key)))dialog.append(el('p',label+' : '+before+' → '+after));
 }
 if(outcome==='success')dialog.append(el('p','Bonus temporaire jusqu’au règlement du prochain match admissible.'));
 if(outcome==='injury')for(const effect of result.after?.active??[])if(effect.origin==='training'&&effect.injury_code&&effect.expires_at)dialog.append(el('p',injuryLabel(effect.injury_code)+' · '+new Date(effect.expires_at).toLocaleString('fr-FR')));
 const next=el('button','Continuer');next.type='button';next.addEventListener('click',()=>onContinue?.(),{once:true});dialog.append(next);
 if(outcome==='neutral'&&result.retryEligible===true&&typeof onRetry==='function'){
  const retry=el('button','Réessayer');retry.type='button';retry.addEventListener('click',onRetry,{once:true});dialog.append(retry);
 }
 next.focus();
}
