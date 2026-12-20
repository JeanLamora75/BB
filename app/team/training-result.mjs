// Presentation only: never draw a business outcome in the browser.
export async function renderTrainingResult(dialog,result,{signal,onContinue,onRetry,injuryLabel=code=>code}={}){
 const english=document.documentElement.lang.toLowerCase().startsWith('en');
 const translations={"Dé à six faces":"Six-sided die","Passer l’animation":"Skip animation","Résolution de l’entraînement":"Training resolution","Résultat du dé : ":"Dice result: ","Entraînement réussi":"Training successful","Sans progression":"No improvement","Blessure":"Injury","MOU":"MA","FOR":"ST","AGI":"AG","ARM":"AV","Trésorerie":"Treasury","Fatigue":"Fatigue","Bonus temporaire jusqu’au règlement du prochain match admissible.":"Temporary bonus until settlement of the next eligible match.","Continuer":"Continue","Réessayer":"Retry"};
 const t=value=>english?(translations[value]??value):value;
 const face=result.outcome?.face;
 if(!Number.isInteger(face)||face<1||face>6)throw Error('Résultat serveur invalide');
 const outcome=face===1?'injury':face<=3?'neutral':'success';
 if(result.occurred!==true||result.cascade?.[0]?.face!==face)throw Error('Résultat serveur incohérent');
 const el=(tag,text)=>{const node=document.createElement(tag);if(text!=null)node.textContent=t(text);return node;};
 const die=el('img');die.className='rb-training-die';die.alt=t('Dé à six faces');
 const skip=el('button',t('Passer l’animation'));skip.type='button';
 dialog.replaceChildren(el('h2',t('Résolution de l’entraînement')),die,skip);
 dialog.removeAttribute('aria-labelledby');dialog.setAttribute('aria-label',t('Résolution de l’entraînement'));
 let skipped=false;skip.addEventListener('click',()=>{skipped=true;},{once:true});
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(const visualFace of [1,4,2,6,3,5]){
   if(skipped||signal?.aborted)break;
   die.src='/static/training-d6-'+visualFace+'.webp';
   await new Promise(resolve=>setTimeout(resolve,90));
  }
 }
 if(signal?.aborted||!dialog.open)return;
 die.src='/static/training-d6-'+face+'.webp';die.alt=t('Résultat du dé : ')+face;
 dialog.dataset.outcome=outcome;
 const title={success:t('Entraînement réussi'),neutral:t('Sans progression'),injury:t('Blessure')}[outcome];
 dialog.replaceChildren(el('h2',title),die);
 for(const [key,label] of [['ma',t('MOU')],['st',t('FOR')],['ag',t('AGI')],['av',t('ARM')],['treasury',t('Trésorerie')],['fatigue',t('Fatigue')]]){
  const before=result.before?.effective?.[key]??result.before?.[key],after=result.after?.effective?.[key]??result.after?.[key];
  if(before!=null&&after!=null&&(before!==after||['treasury','fatigue'].includes(key)))dialog.append(el('p',label+' : '+before+' → '+after));
 }
 if(outcome==='success')dialog.append(el('p',t('Bonus temporaire jusqu’au règlement du prochain match admissible.')));
 if(outcome==='injury')for(const effect of result.after?.active??[])if(effect.origin==='training'&&effect.injury_code&&effect.expires_at)dialog.append(el('p',injuryLabel(effect.injury_code)+' · '+new Date(effect.expires_at).toLocaleString(english?'en-GB':'fr-FR')));
 const next=el('button',t('Continuer'));next.type='button';next.addEventListener('click',()=>onContinue?.(),{once:true});dialog.append(next);
 if(outcome==='neutral'&&result.retryEligible===true&&typeof onRetry==='function'){
  const retry=el('button',t('Réessayer'));retry.type='button';retry.addEventListener('click',onRetry,{once:true});dialog.append(retry);
 }
 next.focus();
}
