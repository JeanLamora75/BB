export const defaultMarketConfig=Object.freeze({size:20,renewalHours:24,renewalPercent:25});
export function validateMarketConfig(value){
 if(!value||!Number.isSafeInteger(value.size)||value.size<1||
 !Number.isFinite(value.renewalHours)||value.renewalHours<=0||
 !Number.isSafeInteger(value.renewalPercent)||value.renewalPercent<0||value.renewalPercent>100)
 throw Error('Configuration recrutement invalide');
 const ms=value.renewalHours*3600000;
 if(!Number.isFinite(ms)||ms<1||ms>8640000000000000-Date.now())throw Error('Période de recrutement invalide');
 return {size:value.size,renewalHours:value.renewalHours,renewalPercent:value.renewalPercent};
}
