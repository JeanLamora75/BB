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

export type TacticalRole='receiver'|'thrower'|'blocker'|'blitzer'|'runner'|'support';
// Explicit catalogue position first; unknown positions retain neutral support.
export function tacticalRole(p:Unit):TacticalRole{
 switch(p.player.profile.role){
  case 'catcher':return 'receiver';
  case 'thrower':return 'thrower';
  case 'black-orc':case 'blocker':return 'blocker';
  case 'blitzer':case 'wardancer':case 'troll-slayer':return 'blitzer';
  case 'runner':return 'runner';
  default:return 'support';
 }
}
export function tacticalFit(p:Unit){
 const profile=p.player.profile,role=tacticalRole(p),skills=profile.skills;
 return {
  role,
  receiving:profile.ma+2*profile.ag+3*Number(skills.includes(SKILLS.Catch))+Number(skills.includes(SKILLS.Dodge))+2*Number(role==='receiver'),
  recovery:profile.ag*2+3*Number(skills.includes(SKILLS.SureHands))+2*Number(role==='thrower'||role==='runner'),
  blocking:profile.st*2+2*Number(skills.includes(SKILLS.Block))+2*Number(skills.includes(SKILLS.Guard))+2*Number(role==='blocker'),
  mobility:profile.ma+profile.ag+2*Number(skills.includes(SKILLS.Dodge))+2*Number(role==='blitzer'||role==='runner')
 };
}
