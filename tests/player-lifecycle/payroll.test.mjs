import test from 'node:test';
import assert from 'node:assert/strict';
import {expectedSalary,moraleAfterPay,validatePayrollConfig,defaultPayrollConfig} from '../../src/player-lifecycle/payroll.mjs';
import {createPayrollScan} from '../../server/club/payroll-monitor.mjs';
test('expected salary uses sporting value and reputation',()=>{
 assert.equal(expectedSalary(100000,0),2000);
 assert.equal(expectedSalary(100000,40),2400);
 assert.equal(expectedSalary(100000,100),3000);
 assert.equal(expectedSalary(100000,null),null);
 assert.equal(expectedSalary(100000,40,{...defaultPayrollConfig,salaryRatePercent:1}),1200);
});
test('morale is proportional, rounded and bounded',()=>{
 assert.equal(moraleAfterPay(50,2400,2400),50);
 assert.equal(moraleAfterPay(50,1800,2400),25);
 assert.equal(moraleAfterPay(50,3000,2400),75);
 assert.equal(moraleAfterPay(50,0,2400),0);
 assert.equal(moraleAfterPay(50,4800,2400),100);
 assert.equal(moraleAfterPay(50,199,200),49);
 assert.equal(moraleAfterPay(50,201,200),51);
});
test('unknown or zero expected salary preserves morale',()=>{
 assert.equal(moraleAfterPay(50,null,2400),50);
 assert.equal(moraleAfterPay(50,2400,null),50);
 assert.equal(moraleAfterPay(50,2400,0),50);
 assert.equal(moraleAfterPay(null,2400,2400),null);
});
test('invalid configuration is rejected',()=>{
 for(const patch of [{periodHours:0},{periodHours:1.5},{salaryRatePercent:-1},{maxReputationBonusPercent:101}])
  assert.throws(()=>validatePayrollConfig({...defaultPayrollConfig,...patch}));
});
test('monitor reads current config and isolates club failures',async()=>{
 const calls=[],errors=[];
 const pool={async query(sql,args){calls.push([sql,args]);if(sql.includes('list_due_payroll'))return {rows:[{club_id:'a'},{club_id:'b'}]};if(args[0]==='a')throw Error('failure');return {rows:[]};}};
 await createPayrollScan(pool,{loadConfig:async()=>defaultPayrollConfig,onError:e=>errors.push(e)})();
 assert.deepEqual(calls.map(c=>c[1]),[[168],['a',2,50,168],['b',2,50,168]]);
 assert.equal(errors.length,1);
});
test('monitor does not settle when no clubs are due',async()=>{
 let count=0;
 await createPayrollScan({async query(){count++;return {rows:[]};}},{loadConfig:async()=>defaultPayrollConfig,onError:e=>{throw e;}})();
 assert.equal(count,1);
});
