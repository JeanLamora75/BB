import {campaignPlan,summarizeCampaign,CAMPAIGN_PAIRS,CAMPAIGN_LEVELS} from '/dist/lab/campaign.js';
import {canonicalJson,csvTable} from '/dist/export/match.js';
import {hashCanonical} from '/dist/export/hash.js';
import {table} from './presentation.mjs';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const names={H:'Humains',O:'Orques',E:'Elfes'};
function choices(target,items,display){for(const [i,key] of items.entries()){const label=el('label'),input=el('input');input.type='checkbox';input.value=key;input.checked=i===0;label.append(input,document.createTextNode(display(key)));target.append(label);}}
choices($('campaign-pairs'),CAMPAIGN_PAIRS,k=>names[k[0]]+' / '+names[k[1]]);
choices($('campaign-levels'),CAMPAIGN_LEVELS,k=>k[0]+' contre '+k[1]);
function tab(campaign){$('match-space').hidden=campaign;$('campaign-space').hidden=!campaign;$('perf-space').hidden=true;$('tab-perf').setAttribute('aria-pressed','false');$('tab-match').setAttribute('aria-pressed',String(!campaign));$('tab-campaign').setAttribute('aria-pressed',String(campaign));}
$('tab-match').onclick=()=>tab(false);$('tab-campaign').onclick=()=>tab(true);
const selected=id=>[...$(id).querySelectorAll('input:checked')].map(x=>x.value);
function request(){if(!$('campaign-seed').value||!$('campaign-blocks').value)throw Error('Paramètres obligatoires');return {pairs:selected('campaign-pairs'),comparisons:selected('campaign-levels'),masterSeed:Number($('campaign-seed').value),blocks:Number($('campaign-blocks').value),turnsPerHalf:Number($('campaign-turns').value),...(['version0','version1'].some(id=>$(id).value!=='V1')?{versions:[$('version0').value,$('version1').value],v2Budgets:[Number($('budget0').value),Number($('budget1').value)]}:{})};}
let active=null,plan=null,results=[],status='idle',technicalError=null;
function updateCount(){try{const p=campaignPlan(request());$('campaign-count').textContent=p.cases.length+' matchs prévus · 8 orientations par bloc · IA '+(p.request.versions??['V1','V1']).join(' / ');$('campaign-run').disabled=Boolean(active)||$('run').disabled;}catch(e){$('campaign-count').textContent=String(e);$('campaign-run').disabled=true;}}
$('campaign-form').oninput=updateCount;
new MutationObserver(updateCount).observe($('run'),{attributes:true,attributeFilter:['disabled']});
function render(){
 const s=summarizeCampaign(plan,results);
 $('campaign-output').hidden=false;
 $('campaign-summary').textContent='Prévus : '+s.expected+' · Réussis : '+s.successful+' · Échecs : '+s.failed+' · Manquants : '+s.missing;
 $('campaign-table').replaceChildren();$('campaign-chart').replaceChildren();$('campaign-errors').replaceChildren();
 table($('campaign-table'),[['Paire','pair'],['IA','comparison'],['Réussis','successful'],['Échecs','failed'],['Manquants','missing'],['V','wins'],['N','draws'],['D','losses'],['Points %',r=>r.matchPoints===null?'—':(r.matchPoints*100).toFixed(1)],['TD pour','tdFor'],['TD contre','tdAgainst'],['Turnovers','turnovers'],['Expansions','expanded'],...(plan.request.versions?[['Score pour','goalsFor'],['Score contre','goalsAgainst'],['Turnovers adversaire','opponentTurnovers']]:[]),...(plan.request.versions?.includes('V2X')?[['Refus combat','combatBudgetRefusals'],['Tours V2X','v2xTurns'],['Refus adversaire','opponentCombatBudgetRefusals'],['Tours V2X adversaire','opponentV2xTurns']]:[])],s.cells);
 for(const c of s.cells){const row=el('div');row.className='campaign-bar';row.append(el('span',c.pair+' · '+c.comparison));const bar=el('div');bar.className='campaign-track';for(const [k,color] of [['wins','win'],['draws','draw'],['losses','loss'],['failed','fail'],['missing','missing']]){const segment=el('span');segment.className=color;segment.style.width=(c[k]/c.expected*100)+'%';segment.title=k+' : '+c[k];bar.append(segment);}row.append(bar,el('span',c.successful+'/'+c.expected));$('campaign-chart').append(row);}
 if(technicalError)$('campaign-errors').append(el('p',technicalError));
 for(const r of results.filter(x=>x.status==='failure'))$('campaign-errors').append(el('p',r.id+' : '+r.error));
 const seen=new Set(results.map(r=>r.id));for(const c of plan.cases.filter(x=>!seen.has(x.id)))$('campaign-errors').append(el('p',c.id+' : non exécuté'));
 const analysisRows=[...s.cells.map(c=>({name:c.pair+' · '+c.comparison,...c.analysis})),...s.mirror.map(m=>({name:'Miroir · '+m.comparison,...m}))];
 const section=el('section');section.append(el('h3','Écarts de points de match — IC95 % descriptifs'));
 section.append(el('p','Écart signé candidat moins adversaire, en points de pourcentage. Aucun verdict P05.'));
 const percent=n=>n===null?'—':(n*100).toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1});
 table(section,[['Comparaison','name'],['Blocs',r=>r.completeBlocks+'/'+r.plannedBlocks],['Écart',r=>percent(r.estimate)],['IC bas',r=>percent(r.interval?.lower??null)],['IC haut',r=>percent(r.interval?.upper??null)],['Statut',r=>({'incomplete':'Incomplet','insufficient-blocks':'Blocs insuffisants','missing-mirror-pairs':'Miroirs manquants'}[r.reason]??'Descriptif')]],analysisRows);
 if(analysisRows.some(r=>r.interval)){const axis=el('div');axis.className='interval-axis';const ticks=el('div');ticks.className='interval-ticks';for(const v of ['−100','−50','0','+50','+100'])ticks.append(el('span',v));axis.append(el('span','Écart (pp)'),ticks,el('span','Est.'));section.append(axis);}
 for(const r of analysisRows.filter(r=>r.interval)){
  const line=el('div');line.className='interval-row';line.append(el('span',r.name));
  const track=el('div');track.className='interval-track';track.setAttribute('role','img');track.setAttribute('aria-label','IC95 % : '+percent(r.interval.lower)+' à '+percent(r.interval.upper)+' points ; estimation '+percent(r.interval.estimate));const zero=el('i');zero.className='interval-zero';track.append(zero);
  const band=el('i');band.className='interval-band';band.style.left=((r.interval.lower+1)*50)+'%';band.style.width=((r.interval.upper-r.interval.lower)*50)+'%';track.append(band);
  const point=el('i');point.className='interval-point';point.style.left=((r.interval.estimate+1)*50)+'%';track.append(point);line.append(track,el('span',percent(r.interval.estimate)));section.append(line);
 }
 $('campaign-table').append(section);
 $('campaign-progress').value=results.length;
 return s;
}
function stop(next,error=null){if(active)active.terminate();active=null;status=next;technicalError=error;$('run').disabled=false;$('campaign-cancel').hidden=true;const s=render();$('campaign-status').textContent=(next==='cancelled'?'Campagne annulée':next==='success'?'Campagne terminée': 'Campagne incomplète')+' — '+s.successful+'/'+s.expected+' réussis.';updateCount();}
$('campaign-form').onsubmit=e=>{e.preventDefault();if(active||$('run').disabled)return;try{plan=campaignPlan(request());results=[];technicalError=null;status='running';const w=new Worker('/lab/campaign-worker.mjs',{type:'module'});active=w;$('run').disabled=true;$('campaign-run').disabled=true;$('campaign-cancel').hidden=false;$('campaign-progress').hidden=false;$('campaign-progress').max=plan.cases.length;render();$('campaign-status').textContent='Campagne en cours…';w.onmessage=({data})=>{if(w!==active)return;try{if(data.type==='result'){results.push(data.result);render();$('campaign-status').textContent='Matchs traités : '+results.length+'/'+plan.cases.length;}else if(data.type==='complete')stop(summarizeCampaign(plan,results).complete?'success':'incomplete');else if(data.type==='error')stop('incomplete',data.error);}catch(e){stop('incomplete',String(e));}};w.onerror=e=>{if(w===active)stop('incomplete',e.message||'Erreur Worker');};w.postMessage({request:plan.request});}catch(e){$('campaign-status').textContent=String(e);}};
$('campaign-cancel').onclick=()=>{if(active)stop('cancelled');};
function download(name,content,type){const a=el('a'),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('campaign-json').onclick=async()=>{if(!plan)return;const snapshot={schema:'bb-campaign-report-v1',status,plan,results:[...results],summary:summarizeCampaign(plan,results),technicalError};download('campaign.json',canonicalJson({...snapshot,planHash:await hashCanonical(snapshot.plan)}),'application/json');};
$('campaign-csv').onclick=()=>{if(!plan)return;const cols=['pair','comparison','expected','successful','failed','missing','wins','draws','losses','matchPoints','scoreDifference','tdFor','tdAgainst','turnovers','expanded','complete',...(plan.request.versions?['goalsFor','goalsAgainst','opponentTurnovers']:[]),...(plan.request.versions?.includes('V2X')?['combatBudgetRefusals','v2xTurns','opponentCombatBudgetRefusals','opponentV2xTurns']:[])];const s=summarizeCampaign(plan,results);const extra=['completeBlocks','plannedBlocks','estimate','lower95','upper95','reason'];const rows=s.cells.map(r=>[...cols.map(k=>r[k]),r.analysis.completeBlocks,r.analysis.plannedBlocks,r.analysis.estimate,r.analysis.interval?.lower??null,r.analysis.interval?.upper??null,r.analysis.reason]);download('campaign-summary.csv',csvTable([...cols,...extra],rows),'text/csv');};
updateCount();
