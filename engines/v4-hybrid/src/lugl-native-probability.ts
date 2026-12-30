// Native LUGL game.rs p_test and p_with_rr, commit f5c107d.
// V4 stores legacy agility (AG 3 => native target 3+).
const f=Math.fround;
export function luglNativeTest(target:number):number{
 return f((7-Math.min(6,Math.max(2,target)))/6);
}
export function luglNativeReroll(p:number,enabled:boolean):number{
 p=f(p);
 if(!enabled)return p;
 const failure=f(1-p);
 return f(1-f(failure*failure));
}
export function luglNativeDodge(legacyAg:number,zones:number,dodge:boolean):number{
 return luglNativeReroll(luglNativeTest(6-legacyAg+zones),dodge);
}
export function luglNativeRush(sureFeet:boolean):number{
 return luglNativeReroll(luglNativeTest(2),sureFeet);
}
export function luglNativeStep(p:number,rush:number,dodge:number):number{
 return f(f(f(p)*f(rush))*f(dodge));
}
export function luglNativeImproves(candidate:number,best:number):boolean{
 return f(candidate)>f(f(best)+f(1e-6));
}
