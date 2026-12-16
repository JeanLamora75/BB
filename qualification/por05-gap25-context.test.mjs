import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {NativeBridge,nativeDependencies} from '../src/portraits/por05-native.mjs';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
const p={size:128,format:'png',lossless:true,quality:null};
test('D30 CA25 unavailable gender never selects another catalogue; CA30 native context changes projection',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-context-native-')));
 const python=process.env.BB_TEST_PYTHON||'python',bridge=new NativeBridge({cacheRoot:join(root,'cache'),python});
 try{
 const code=`import json
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
g=Generator(Path.cwd().resolve()).generate("human","male",mode="qualification",seed="gap25-context")
assert g["ok"],g
print(json.dumps(g["config"]))`;
 const gen=spawnSync(python,['-c',code],{encoding:'utf8',timeout:120000,maxBuffer:1048576});
 assert.equal(gen.status,0,gen.stderr);const config=JSON.parse(gen.stdout);
 let color='#123456',contextCalls=0;
 const deps=nativeDependencies({bridge,customRoot:root,compositionMode:'qualification',contextFor:async player=>{contextCalls++;return {position:player.position_id,team_primary:color,team_secondary:'#ffffff',helmet_visible:'1'};}});
 const player={portrait_config:config,portrait_path:null,position_id:'lineman',race_id:'human',gender:'male'};
 const first=await deps.inspect(player,p);assert.equal(first.associated,true);assert.equal(first.bytes,undefined);
 color='#abcdef';const second=await deps.inspect(player,p);assert.equal(second.associated,true);assert.notEqual(first.renderId,second.renderId);assert.equal(second.bytes,undefined);
 const unavailable=structuredClone(player);unavailable.gender='female';unavailable.portrait_config.identity.gender='female';
 const before=JSON.stringify(unavailable);let compositions=0;
 const resolver=new PortraitResolver({...deps,authenticate:async()=> 'id',authorize:async()=> 'allow',snapshot:async()=>unavailable,materialize:async()=>{compositions++;throw Error('must not compose');},neutral:()=>Buffer.from('fixture')});
 const v=await resolver.resolve({playerId:'p',kind:'current'});assert.equal(v.body.code,'UNSUPPORTED_CATALOGUE');assert.equal(v.body.fallback,true);assert.equal(v.body.renderId,null);assert.equal(compositions,0);assert.equal(JSON.stringify(unavailable),before);
 console.log('GAP25 context native projection',JSON.stringify({first:first.renderId,second:second.renderId,compositions,contextCalls}));
 }finally{bridge.close();await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
