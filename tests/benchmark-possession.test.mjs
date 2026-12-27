import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {carrierMovement,possessionMetrics} from '../scripts/bb-benchmark-possession.mjs';

function frame({half=1,turn=1,phase='turn',owner=0,x=10,y=7,active=0,attackX=25,side=0}={}){
 return {state:{half,phase,score:[0,0],turns:[turn,0],drive:{view:{side,attackX,bonus:false,landing:false,closed:false,
  activation:{id:active},ball:owner===null?{kind:'loose',cell:cell(x,y)}:{kind:'held',player:owner},
  players:[{id:0,side:0,cell:cell(x,y)},{id:1,side:0,cell:cell(15,9)},{id:16,side:1,cell:cell(18,7)}]}}}};
}
test('carrier movement counts observed forward backward and lateral changes in both orientations',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1;
  const frames=[frame({attackX}),frame({attackX,x:10+dir,y:8}),frame({attackX,x:10+dir,y:8}),frame({attackX,x:10,y:8})];
  assert.deepEqual(carrierMovement(frames,0),{forward:1,backward:1,lateral:1,net:0,movements:2});
 }
});
test('carrier movement excludes transfers and turn boundaries',()=>{
 assert.equal(carrierMovement([frame(),frame({owner:1}),frame({turn:2,owner:1})],0).movements,0);
 assert.equal(carrierMovement([frame(),frame({turn:2,x:11})],0).movements,0);
});
test('possession counts unique regulation turns and distinguishes temporary loss from opponent gain',()=>{
 const frames=[frame(),frame({owner:null}),frame({owner:1}),frame({turn:2,owner:1}),frame({turn:2,owner:null}),frame({turn:2,owner:16}),frame({turn:2,owner:16})];
 assert.deepEqual(possessionMetrics(frames,0),{possessionTurns:2,observedLosses:2,opponentRecoveries:1});
});
test('possession resets across setup and counts second half separately',()=>{
 const frames=[frame(),frame({phase:'setup',owner:null}),frame({half:2,owner:16}),frame({half:2,owner:0})];
 assert.deepEqual(possessionMetrics(frames,0),{possessionTurns:2,observedLosses:0,opponentRecoveries:0});
});

test('terminal scoring movement is counted once before score and setup transitions',()=>{
 const before=frame({x:24}),move=frame({x:25}),score=frame({x:25,phase:'setup',active:null});
 score.state.score=[1,0];score.state.drive.view.closed=true;
 assert.deepEqual(carrierMovement([before,move,score],0),{forward:1,backward:0,lateral:0,net:1,movements:1});
 assert.deepEqual(possessionMetrics([before,move,score],0),{possessionTurns:1,observedLosses:0,opponentRecoveries:0});
});
test('failed movement without committed carrier displacement earns no progress',()=>{
 const before=frame(),failed=frame({owner:null,x:11});
 assert.equal(carrierMovement([before,failed],0).forward,0);
});
test('successful teammate transfer is not an opposing possession gain',()=>{
 assert.deepEqual(possessionMetrics([frame(),frame({owner:null}),frame({owner:1})],0),{possessionTurns:1,observedLosses:1,opponentRecoveries:0});
});
test('opposing recovery after a loose ball is counted once across turns',()=>{
 const frames=[frame(),frame({owner:null}),frame({owner:16,side:1}),frame({owner:16,side:1})];
 assert.deepEqual(possessionMetrics(frames,0),{possessionTurns:1,observedLosses:1,opponentRecoveries:1});
});
