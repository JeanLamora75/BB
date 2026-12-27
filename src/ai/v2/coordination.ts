import {coords,neighbors} from '../../index.js';
import {zones,type TacticalView} from '../paths.js';

export type SupportGeometry=Readonly<{
 destination:number;
 adjacentEnemies:number;
 occupiedCorners:readonly number[];
 openCorners:readonly number[];
 coveredApproaches:number;
 exposedApproaches:number;
}>;

// Evaluate the intended destination, excluding the carrier's former position.
// Local geometry is not a prediction of enemy blitz reach.
export function assessSupport(view:TacticalView,carrierId:number,destination:number):SupportGeometry {
 const enemy=view.side===0?1:0;
 const projected:TacticalView={...view,players:view.players.map(p=>p.id===carrierId?{...p,cell:destination}:p)};
 const [x,y]=coords(destination);
 const around=neighbors(destination);
 const corners=around.filter(c=>{const [u,v]=coords(c);return u!==x&&v!==y;});
 const occupiedCorners=corners.filter(c=>projected.players.some(p=>p.id!==carrierId&&p.side===view.side&&p.status==='standing'&&p.cell===c));
 const openCorners=corners.filter(c=>!projected.players.some(p=>p.cell===c));
 const approaches=around.filter(c=>!projected.players.some(p=>p.side===view.side&&p.cell===c));
 // The carrier's own tackle zone is not counted as external support.
 const support:TacticalView={...projected,players:projected.players.filter(p=>p.id!==carrierId)};
 const coveredApproaches=approaches.filter(c=>zones(support,view.side,c)>0).length;
 return {destination,adjacentEnemies:zones(projected,enemy,destination),occupiedCorners,openCorners,coveredApproaches,exposedApproaches:approaches.length-coveredApproaches};
}
