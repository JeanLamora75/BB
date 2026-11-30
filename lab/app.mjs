import {TEAMS} from '/dist/index.js';
import {labManifest} from '/dist/lab/config.js';
import {simulateMatch} from '/dist/ai/match.js';
import {exportMatch,canonicalJson} from '/dist/export/match.js';
import {matchFingerprints} from '/dist/export/hash.js';
import {validateReplay,narrateEvent} from '/dist/replay/replay.js';
import {label,showStats,showAI} from './presentation.mjs';
const $=id=>document.getElementById(id);
const element=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
for(const id of ['team0','team1'])for(const t of TEAMS){const o=element('option',t.name);o.value=t.id;$(id).append(o);}
$('team1').value='O';
const cells=Array.from({length:390},(_,i)=>{const x=i%26,y=Math.floor(i/26),n=element('div',undefined,'cell'+((x+y)%2?' alt':'')+([0,25].includes(x)?' end':'')+(x===12?' mid':'')+([3,10].includes(y)?' wing':''));n.dataset.cell=String(i);$('pitch').append(n);return n;});
let replay=null,index=0,timer=null,failure=null;
function download(name,text,type='application/json'){const url=URL.createObjectURL(new Blob([text],{type})),a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function pause(){if(timer!==null)clearInterval(timer);timer=null;$('play').textContent='Lire';}
function render(i){
 if(!replay)return;
 index=Math.max(0,Math.min(i,replay.j2.frames.length-1));const f=replay.j2.frames[index],s=f.state,v=s.drive?.view;
 $('frame').value=String(index);
 $('score').textContent=replay.metadata.teams[0].name+' '+s.score.join(' – ')+' '+replay.metadata.teams[1].name+' · Mi-temps '+s.half+' · Tours '+s.turns.join(' / ');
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
$('config').onsubmit=async e=>{
 e.preventDefault();pause();replay=null;failure=null;$('results').hidden=true;$('failure').hidden=true;$('run').disabled=true;$('status').textContent='Simulation en cours…';
 let manifest;
 try{
  manifest=labManifest({teams:[$('team0').value,$('team1').value],levels:[$('level0').value,$('level1').value],seed:Number($('seed').value),receiver:Number($('receiver').value)});
  await new Promise(ok=>setTimeout(ok,0));
  const result=simulateMatch(manifest.teams,manifest.config.levels,manifest.config.seed,manifest.config.receiver);
  validateReplay(result.replay);const ex=exportMatch(result),fingerprints=await matchFingerprints(result);
  replay=result.replay;$('final-score').textContent='Score final : '+result.score.join(' – ')+' · Graine '+manifest.config.seed;
  showStats($('stats'),result,ex.archive.individual);showAI($('diagnostics'),result.aiDiagnostics);
  $('exports').replaceChildren();
  for(const [name,data,type] of [['manifest.json',canonicalJson(manifest)],['archive.json',ex.json],['fingerprints.json',canonicalJson(fingerprints)],['players.csv',ex.playersCsv,'text/csv'],['teams.csv',ex.teamsCsv,'text/csv'],['ai.csv',ex.aiCsv,'text/csv'],['events.csv',ex.eventsCsv,'text/csv']]){const b=element('button',name);b.onclick=()=>download(name,data,type);$('exports').append(b);}
  $('frame').max=String(replay.j2.frames.length-1);$('results').hidden=false;render(0);$('status').textContent='Simulation terminée — '+replay.j2.frames.length+' états observés.';
 }catch(error){failure={schema:'bb-lab-failure-v1',status:'failure',config:manifest?.config??null,error:String(error),partial:error.partial??null,diagnostics:error.diagnostics??[]};$('status').textContent='Échec : '+String(error);$('failure').hidden=false;}
 finally{$('run').disabled=false;}
};
