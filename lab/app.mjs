import {TEAMS} from '/dist/index.js';
import {labManifest} from '/dist/lab/config.js';
import {canonicalJson} from '/dist/export/match.js';
import {narrateEvent} from '/dist/replay/replay.js';
import {label,showStats,showAI,table} from './presentation.mjs';
const $=id=>document.getElementById(id);
const element=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
for(const id of ['team0','team1'])for(const t of TEAMS){const o=element('option',t.name);o.value=t.id;$(id).append(o);}
$('team1').value='O';
for(const side of [0,1]){const sync=()=>{$('budget'+side).disabled=$('version'+side).value==='V1';};$('version'+side).onchange=sync;sync();}
const cells=Array.from({length:390},(_,i)=>{const x=i%26,y=Math.floor(i/26),n=element('div',undefined,'cell'+((x+y)%2?' alt':'')+([0,25].includes(x)?' end':'')+(x===12?' mid':'')+([3,10].includes(y)?' wing':''));n.dataset.cell=String(i);$('pitch').append(n);return n;});
let replay=null,index=0,timer=null,failure=null;
function download(name,text,type='application/json'){const url=URL.createObjectURL(new Blob([text],{type})),a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function pause(){if(timer!==null)clearInterval(timer);timer=null;$('play').textContent='Lire';}
function render(i){
 if(!replay)return;
 index=Math.max(0,Math.min(i,replay.j2.frames.length-1));const f=replay.j2.frames[index],s=f.state,v=s.drive?.view;
 $('frame').value=String(index);
 $('score').textContent=replay.metadata.teams[0].name+' '+s.score.join(' – ')+' '+replay.metadata.teams[1].name+' · Mi-temps '+s.half+' · Tours '+s.turns.join(' / ')+' (sur '+(replay.metadata.turnsPerHalf??8)+')';
 $('frame-info').textContent='État '+(index+1)+' / '+replay.j2.frames.length+' · '+label(f.operation)+' · '+label(s.phase)+' · Météo : '+label(s.weather)+' · Relances : '+s.rerolls.join(' / ');
 for(const c of cells){c.replaceChildren();c.classList.remove('trajectory');}
 const roster=v?.players??[];
 for(const p of roster){if(p.cell===null)continue;const token=element('span',String(p.id%16+1),'player '+(p.side?'red ':'')+p.status+(v.activation?.id===p.id?' active':''));token.title=p.player.id+' · '+label(p.player.profile.role)+' · '+label(p.status);cells[p.cell].append(token);}
 const ball=v?.ball;const location=ball?.kind==='held'?roster.find(p=>p.id===ball.player)?.cell:ball?.cell;
 if(Number.isInteger(location)&&cells[location]){const marker=element('span',undefined,'ball');marker.title='Ballon : '+ball.kind;cells[location].append(marker);}
 const tr=s.drive?.trajectory;if(tr&&tr.x>=0&&tr.x<26&&tr.y>=0&&tr.y<15)cells[tr.y*26+tr.x].classList.add('trajectory');
 $('journal').replaceChildren(...replay.j2.events.slice(Math.max(0,f.eventCount-20),f.eventCount).map(e=>element('li',e.seq+' · '+(narrateEvent(e)??label(e.type)+' '+JSON.stringify(e.data)))));
 $('players').replaceChildren(...roster.map(p=>element('p',p.player.id+' · '+label(p.player.profile.role)+' · '+label(p.status)+' · '+(p.cell===null?'hors terrain':'case '+p.cell)+' · M/F/AG/VA '+[p.player.profile.ma,p.player.profile.st,p.player.profile.ag,p.player.profile.av].join('/'))));
 $('first').disabled=$('prev').disabled=index===0;$('last').disabled=$('next').disabled=index===replay.j2.frames.length-1;
 if($('next').disabled)pause();
}
$('first').onclick=()=>{pause();render(0);};$('last').onclick=()=>{pause();render(replay.j2.frames.length-1);};$('prev').onclick=()=>{pause();render(index-1);};$('next').onclick=()=>{pause();render(index+1);};$('frame').oninput=()=>{pause();render(Number($('frame').value));};
function play(){if(!replay)return;if(index===replay.j2.frames.length-1)render(0);timer=setInterval(()=>render(index+1),Number($('speed').value));$('play').textContent='Pause';}
$('play').onclick=()=>timer===null?play():pause();$('speed').onchange=()=>{if(timer!==null){pause();play();}};
$('failure').onclick=()=>{if(failure)download('failure.json',canonicalJson(failure));};
let worker=null,currentConfig=null;
function idle(){
 if(worker){worker.terminate();worker=null;}
 $('run').disabled=false;$('cancel').hidden=true;$('progress').hidden=true;
}
function failed(data){failure=data;idle();$('results').hidden=true;$('status').textContent='Échec : '+data.error;$('failure').hidden=false;}
$('cancel').onclick=()=>{
 if(!worker)return;
 failure={schema:'bb-lab-failure-v1',status:'cancelled',config:currentConfig,error:'Simulation annulée par le porteur',partial:null,diagnostics:[]};
 idle();$('status').textContent='Simulation annulée — aucun résultat de match.';$('failure').hidden=false;
};
function finish(manifest,result,ex,fingerprints,timing,received){
  const renderStart=performance.now();
  replay=result.replay;$('final-score').textContent='Score final : '+result.score.join(' – ')+' · Graine '+manifest.config.seed;
  showStats($('stats'),result,ex.archive.individual,ex.archive.tactical);showAI($('diagnostics'),result.aiDiagnostics);
  const target=$('diagnostics-v2');target.replaceChildren();
  if(result.v2Diagnostics?.length){target.append(element('h4','IA V2 — intentions par tour (ordre de sélection)'));table(target,[['Mi-temps','half'],['Équipe',r=>r.side+1],['Tours','turnCounters'],['Participation',r=>r.participation?`${r.participation.activated}/${r.participation.eligible} (${r.participation.rate===null?'N/A':Math.round(r.participation.rate*100)+'%'})`:'N/A'],['Interrompu',r=>r.participation?.interrupted?'Oui':'Non'],['Stagnation',r=>r.bonus?'Bonus':r.stagnation?`${r.stagnation.stalledTurns} — ${({normal:'Normal',warning:'Alerte',persistent:'Persistant',critical:'Critique'})[r.stagnationLevel]??'N/A'}`:'N/A'],['Distance en-but',r=>r.bonus?'N/A':r.stagnation?.distance??'N/A'],['Fin','reason'],['Intentions',r=>JSON.stringify(r.decisions?.map(t=>t.decision.intention??'END')??r.intentions??[])],['Diagnostic',r=>JSON.stringify(r)]],result.v2Diagnostics);}
  $('final-score').textContent+=' · IA '+(manifest.config.versions??['V1','V1']).map((v,i)=>v+(v!=='V1'?' ('+(manifest.config.v2Budgets?.[i]??result.replay.metadata.v2EffectiveBudgets?.[i]??'défaut')+')':'')).join(' / ');
  $('exports').replaceChildren();
  for(const [name,data,type] of [['manifest.json',canonicalJson(manifest)],['archive.json',ex.json],['tactical.json',ex.tacticalJson],['fingerprints.json',canonicalJson(fingerprints)],['players.csv',ex.playersCsv,'text/csv'],['teams.csv',ex.teamsCsv,'text/csv'],['ai.csv',ex.aiCsv,'text/csv'],['events.csv',ex.eventsCsv,'text/csv'],...(ex.v2xCsv?[['v2x.csv',ex.v2xCsv,'text/csv']]:[])]){const b=element('button',name);b.onclick=()=>download(name,data,type);$('exports').append(b);}
  $('frame').max=String(replay.j2.frames.length-1);$('results').hidden=false;render(0);$('status').textContent='Simulation terminée — '+replay.j2.frames.length+' états observés.';
 const domMs=performance.now()-renderStart;
 const measurement={schema:'bb-match-ui-timing-v1',config:manifest.config,fingerprint:fingerprints.combined,simulationMs:timing.simulationMs,workerMs:timing.workerMs,fullMessageLatencyMs:Math.max(0,received-timing.sentAt),initialDomMs:domMs,frameOpportunityMs:null,qualification:'diagnostic-only'};
 $('match-timing').textContent='Simulation : '+measurement.simulationMs.toFixed(2)+' ms · Message complet : '+measurement.fullMessageLatencyMs.toFixed(2)+' ms · DOM : '+domMs.toFixed(2)+' ms';
 const button=element('button','ui-timing.json');button.onclick=()=>download('ui-timing.json',canonicalJson(measurement));$('exports').append(button);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{measurement.frameOpportunityMs=performance.now()-renderStart;}));
 idle();
}
$('config').onsubmit=e=>{
 e.preventDefault();if(worker||$('run').disabled)return;
 pause();replay=null;failure=null;$('results').hidden=true;$('failure').hidden=true;$('run').disabled=true;$('status').textContent='Simulation en cours…';$('progress').value=0;$('progress').hidden=false;$('cancel').hidden=false;
 try{
  const manifest=labManifest({teams:[$('team0').value,$('team1').value],levels:[$('level0').value,$('level1').value],seed:Number($('seed').value),receiver:Number($('receiver').value),turnsPerHalf:Number($('turns-per-half').value),...(['version0','version1'].some(id=>$(id).value!=='V1')?{versions:[$('version0').value,$('version1').value],v2Budgets:[Number($('budget0').value),Number($('budget1').value)]}:{})});
  currentConfig=manifest.config;$('progress').max=4*(currentConfig.turnsPerHalf??8);
  const active=new Worker('/lab/worker.mjs',{type:'module'});worker=active;
  active.onmessage=({data})=>{
   if(worker!==active)return;
   if(data.type==='progress'){
    const p=data.progress,n=(p.half-1)*2*(currentConfig.turnsPerHalf??8)+p.turns.reduce((a,b)=>a+b,0);
    $('progress').value=Math.max(Number($('progress').value),Math.min(Number($('progress').max),n));
    $('status').textContent='Simulation — mi-temps '+p.half+' · tours '+p.turns.join(' / ');
   }else if(data.type==='finalizing'){$('status').textContent='Validation du replay et calcul des empreintes…';}
   else if(data.type==='success'){try{finish(manifest,data.result,data.ex,data.fingerprints,data.timing,performance.timeOrigin+performance.now());}catch(e){failed({schema:'bb-lab-failure-v1',status:'failure',config:currentConfig,error:String(e),partial:null,diagnostics:[]});}}
   else if(data.type==='failure')failed(data.failure);
  };
  active.onerror=e=>{if(worker===active)failed({schema:'bb-lab-failure-v1',status:'failure',config:currentConfig,error:e.message||'Worker indisponible',partial:null,diagnostics:[]});};
  active.onmessageerror=()=>{if(worker===active)failed({schema:'bb-lab-failure-v1',status:'failure',config:currentConfig,error:'Message Worker invalide',partial:null,diagnostics:[]});};
  active.postMessage({config:manifest.config});
 }catch(error){failed({schema:'bb-lab-failure-v1',status:'failure',config:currentConfig,error:String(error),partial:null,diagnostics:[]});}
};

if('serviceWorker' in navigator){
 const offlineReady=()=>{$('offline-state').textContent=navigator.serviceWorker.controller?'Ressources hors ligne activées.':'Mode hors ligne en préparation…';};
 navigator.serviceWorker.addEventListener('controllerchange',offlineReady);
 navigator.serviceWorker.register('/lab/sw.js',{scope:'/'}).then(async()=>{await navigator.serviceWorker.ready;offlineReady();}).catch(()=>{$('offline-state').textContent='Cache hors ligne indisponible ; serveur local nécessaire.';});
}else $('offline-state').textContent='Cache hors ligne non pris en charge ; serveur local nécessaire.';
