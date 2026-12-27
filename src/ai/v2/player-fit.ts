import {coords,SKILLS} from '../../index.js';
import {zones,type TacticalView} from '../paths.js';
type Unit=TacticalView['players'][number];
export function recoveryPriority(v:TacticalView,p:Unit,ball:number):number{
 const [x,y]=coords(ball),[u,w]=coords(p.cell!);
 const distance=Math.max(Math.abs(x-u),Math.abs(y-w));
 const profile=p.player.profile;
 const movement=Math.max(0,profile.ma-(p.status==='prone'?3:0));
 const unreachable=Math.max(0,distance-movement-(profile.skills.includes(SKILLS.Sprint)?3:2));
 return 100*unreachable+distance+2*zones(v,v.side===0?1:0,p.cell!)-profile.ag-Number(profile.skills.includes(SKILLS.SureHands))*2;
}
export function receiverReach(v:TacticalView,p:Unit):number{
 return p.activated?0:Math.min(Math.abs(coords(p.cell!)[0]-v.attackX),p.player.profile.ma);
}
