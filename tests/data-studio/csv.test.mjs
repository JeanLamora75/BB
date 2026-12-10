import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,serializeCsv,previewCsv,confirmCsv} from '../../src/data-studio/services/csv.mjs';
test('BOM, delimiters, quotes and multiline cells roundtrip',()=>{const text=serializeCsv('sponsors',[{code:'a',name_key:'é;"x"\nligne'}]);assert.deepEqual(parseCsv(text),[['code','name_key','description_key','slogan_key','logo_file','origin_destination_id','reach'],['a','é;"x"\nligne','','','','','']]);});
test('malformed quote rejected',()=>assert.throws(()=>parseCsv('code;name_key\nx;"bad')));
function fixture(){const calls=[];const db={query:async(s,v)=>{calls.push(s);if(s.startsWith('SELECT code,name_key'))return {rows:[{code:'old',name_key:'old.name'},{code:'absent',name_key:'keep'}]};if(s.startsWith('SELECT DISTINCT'))return {rows:[]};return {rows:[{code:'a'}],rowCount:1};},transaction:async fn=>fn(db)};return {db,calls};}
test('preview distinguishes add update unchanged and errors',async()=>{const {db}=fixture();const p=await previewCsv(db,'sponsors','code;name_key\nnew;new.name\nold;old.name\nnew;dup\nbad code;x');assert.deepEqual(p.counts,{add:1,update:0,unchanged:1,error:2});});
test('confirm revalidates and never deletes missing rows',async()=>{const {db,calls}=fixture();const text='code;name_key\nold;changed\nnew;name';const p=await previewCsv(db,'sponsors',text);await assert.rejects(confirmCsv(db,'sponsors',text,'stale'),/périmé/);await confirmCsv(db,'sponsors',text,p.fingerprint);assert.equal(calls.filter(s=>s.startsWith('INSERT')).length,1);assert.equal(calls.filter(s=>s.startsWith('UPDATE')).length,1);assert.ok(!calls.some(s=>s.startsWith('DELETE')));});
test('unknown relation is blocking',async()=>{const db={query:async()=>({rows:[]})};const p=await previewCsv(db,'items','code;name_key;kind;resolution_code;price\nitem;item.name;equipment;missing;1');assert.equal(p.counts.error,1);});

function domainDb(data={}){
 const calls=[];const db={query:async(sql,params)=>{
  calls.push([sql,params]);
  const name=/FROM public\.([a-z_]+)/.exec(sql)?.[1];
  if(sql.startsWith('SELECT DISTINCT'))return {rows:[]};
  if(sql.startsWith('SELECT'))return {rows:data[name]??[]};
  return {rows:[{code:params?.[0]}],rowCount:1};
 },transaction:async fn=>fn(db)};return {db,calls};
}
const effect={code:'armor',type:'stat_delta',target:'character',metric:'av',reference_code:null,value:1,modality:'equipment',duration:null,duration_condition_code:null};
const condition={code:'tired',target:'character',metric:'fatigue',operator:'gte',value:70};
const objective={code:'contract',sponsor_code:null,name_key:'objectives.contract',target:'team',metric:'touchdowns',period:'matches',period_matches:3,reward_policy:'best_tier'};
test('new CSV columns and typed values roundtrip unchanged',async()=>{
 for(const [table,row] of [['effects',effect],['conditions',condition],['objectives',objective],['conditions',{...condition,code:'skill',metric:'skills',operator:'contains',value:'Block'}],['conditions',{...condition,code:'active',metric:'active',operator:'eq',value:true}]]){
  const {db}=domainDb({[table]:[row]});const p=await previewCsv(db,table,serializeCsv(table,[row]));assert.equal(p.counts.unchanged,1,JSON.stringify(p));
 }
});
test('archived definitions not exported; valid replacement can reactivate',async()=>{
 const archived={...effect,archived:true,type:'health_delta',metric:null,modality:null};
 assert.equal(parseCsv(serializeCsv('effects',[archived,effect])).length,2);
 const {db}=domainDb({effects:[archived]});const p=await previewCsv(db,'effects',serializeCsv('effects',[effect]));assert.equal(p.counts.update,1);assert.match(p.entries[0].warnings.join(' '),/Réactivation/);
});
test('legacy effects migrate only unambiguous definitions',async()=>{
 const {db}=domainDb();const text='code;type;target;value;duration_matches\nforce;strength_delta;character;-2;3\npop;reputation_delta;character;5;\ngold;treasury_delta;team;500;\nhp;health_delta;character;-20;\nambiguous;strength_delta;character;1;';
 const p=await previewCsv(db,'effects',text);assert.deepEqual(p.counts,{add:3,update:0,unchanged:0,error:2});assert.equal(p.entries[0].input.metric,'st');assert.equal(p.entries[0].input.duration,3);assert.equal(p.entries[1].input.metric,'popularity');assert.match(p.entries[3].error,/HP/);
});
test('legacy conditions and objectives preserve explicit semantics',async()=>{
 const {db}=domainDb();const p=await previewCsv(db,'conditions','code;metric;operator;value\nforce;strength;gte;4\npop;reputation;gte;101\nhp;health;lt;40');
 assert.equal(p.counts.add,1);assert.equal(p.counts.error,2);
 const o=await previewCsv(db,'objectives','code;sponsor_code;name_key;metric;scope;reward_policy\ncontract;;objectives.contract;opponent_deaths;team;best_tier');
 assert.equal(o.entries[0].input.period,'career');assert.match(o.entries[0].warnings.join(' '),/future/);
});
test('dynamic references and archived conditions rejected at preview',async()=>{
 const {db}=domainDb({conditions:[{...condition,archived:true}],items:[{code:'potion'}]});
 const item={...effect,type:'item_add',target:'team',metric:null,reference_code:'potion',modality:'instant',value:2};
 const p=await previewCsv(db,'effects',serializeCsv('effects',[item,{...item,code:'missing',reference_code:'absent'},{...effect,code:'conditional',modality:'condition',duration_condition_code:'tired'}]));
 assert.deepEqual(p.counts,{add:1,update:0,unchanged:0,error:2});
});
test('new format confirms with parameterized writes and rejects HP batch',async()=>{
 const {db,calls}=domainDb();const text=serializeCsv('effects',[effect]);const p=await previewCsv(db,'effects',text);assert.equal((await confirmCsv(db,'effects',text,p.fingerprint)).add,1);assert.ok(calls.some(([s,v])=>s.startsWith('INSERT')&&v.includes('av')));
 const invalid=serializeCsv('effects',[{...effect,type:'health_delta'}]);const plan=await previewCsv(db,'effects',invalid);await assert.rejects(confirmCsv(db,'effects',invalid,plan.fingerprint),/bloqué/);
});
