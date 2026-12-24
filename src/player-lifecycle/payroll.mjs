export const defaultPayrollConfig=Object.freeze({salaryRatePercent:2,maxReputationBonusPercent:50,periodHours:168});
function integer(n,min,max,label){
 if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError('Invalid '+label);
 return n;
}
export function validatePayrollConfig(config){
 if(!config||typeof config!=='object'||Array.isArray(config)||Object.keys(config).sort().join(',')!=='maxReputationBonusPercent,periodHours,salaryRatePercent')throw new Error('Invalid payroll configuration');
 for(const key of ['salaryRatePercent','maxReputationBonusPercent']){
  if(!Number.isFinite(config[key])||config[key]<0||config[key]>100)throw new RangeError('Invalid '+key);
 }
 integer(config.periodHours,1,2147483647,'periodHours');
 return config;
}
export function expectedSalary(value,reputation,config=defaultPayrollConfig){
 validatePayrollConfig(config);
 integer(value,0,2147483647,'sporting value');
 if(reputation==null)return null;
 integer(reputation,0,100,'reputation');
 return integer(Math.round(value*(config.salaryRatePercent/100)*(1+reputation/100*config.maxReputationBonusPercent/100)),0,Number.MAX_SAFE_INTEGER,'expected salary');
}
export function moraleAfterPay(morale,salary,expected){
 if(morale==null)return null;
 integer(morale,0,100,'morale');
 if(salary==null||expected==null)return morale;
 integer(salary,0,2147483647,'salary');
 integer(expected,0,Number.MAX_SAFE_INTEGER,'expected salary');
 if(expected===0)return morale;
 const delta=100*(salary-expected)/expected;
 const rounded=Math.sign(delta)*Math.round(Math.abs(delta));
 return Math.max(0,Math.min(100,morale+rounded));
}
