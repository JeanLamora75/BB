import test from 'node:test';
import assert from 'node:assert/strict';
import { openDataStudioBrowser,runDataStudioSession } from '../../scripts/data-studio/browser-session.mjs';
test('uses default browser, exact listening URL and no shell',async()=>{
 const url='http://127.0.0.1:49123/';let calls=0;
 await openDataStudioBrowser(url,{execute:(file,args,options,done)=>{
  calls++;assert.equal(file,'powershell.exe');assert.deepEqual(args,['-NoLogo','-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference = 'Stop'; Start-Process -FilePath '"+url+"'"]);assert.equal(options.shell,false);assert.equal(options.timeout,10000);done(null);
 }});assert.equal(calls,1);
});
test('rejects invalid URLs without executing a command',async()=>{
 for(const url of ['https://127.0.0.1:55434/','http://example.org:55434/','http://127.0.0.1:65536/','http://127.0.0.1:0/','http://127.0.0.1:55434/ & calc','http://127.0.0.1:55434/?x=1',null]){
  await assert.rejects(openDataStudioBrowser(url,{execute:()=>{throw Error('must not execute');}}),/invalid local/);
 }
});
test('browser dispatch errors are reported by the opener',async()=>{
 await assert.rejects(openDataStudioBrowser('http://127.0.0.1:55434/',{execute:(_f,_a,_o,done)=>done(Error('not available'))}),/not available/);
});
function fixture(){
 const calls=[],url='http://127.0.0.1:49123/';
 const a={start:async()=>{calls.push('start');return {url,close:async()=>calls.push('close')};},open:async u=>calls.push('open '+u),wait:async()=>calls.push('wait'),log:s=>calls.push(s),warn:s=>calls.push(s)};
 return {a,calls,url};
}
test('opens only after server startup, keeps session until user exits',async()=>{
 const {a,calls,url}=fixture();await runDataStudioSession(a);
 assert.deepEqual(calls,['start','BB Data Studio : '+url,'[BB] Ouverture du navigateur Windows (Start-Process)','open '+url,'[BB] Demande d ouverture transmise a Windows.','wait','close']);
});
test('browser failure is nonfatal and prints manual address',async()=>{
 const {a,calls,url}=fixture();a.open=async()=>{throw Error('browser unavailable');};await runDataStudioSession(a);
 assert.deepEqual(calls,['start','BB Data Studio : '+url,'[BB] Ouverture du navigateur Windows (Start-Process)','[BB] Ouverture automatique impossible. Ouvrir manuellement : '+url,'wait','close']);
});
test('failed server startup never opens browser',async()=>{
 const {a,calls}=fixture();a.start=async()=>{throw Error('port occupied');};await assert.rejects(runDataStudioSession(a),/port occupied/);assert.deepEqual(calls,[]);
});
test('cancelled session closes without opening browser',async()=>{
 const {a,calls,url}=fixture();a.cancelled=()=>true;await runDataStudioSession(a);assert.deepEqual(calls,['start','BB Data Studio : '+url,'close']);
});
test('session closes even if waiting fails',async()=>{
 const {a,calls}=fixture();a.wait=async()=>{throw Error('input failure');};await assert.rejects(runDataStudioSession(a),/input failure/);assert.equal(calls.at(-1),'close');
});

test('synchronous execution failure is nonfatal to the session',async()=>{const {a,calls,url}=fixture();a.open=u=>openDataStudioBrowser(u,{execute:()=>{throw Error('missing executable');}});await runDataStudioSession(a);assert.deepEqual(calls,['start','BB Data Studio : '+url,'[BB] Ouverture du navigateur Windows (Start-Process)','[BB] Ouverture automatique impossible. Ouvrir manuellement : '+url,'wait','close']);});
