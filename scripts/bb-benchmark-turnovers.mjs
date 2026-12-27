// Count the first turnover signal per explicit regulation turn.
// Keep bonus and unattributed signals separate; never infer a missing cause.
export function turnoverMetrics(events,side){
 if(side!==0&&side!==1)throw new Error('Invalid side');
 const byCause=Object.create(null);
 let active=null,bonus=false,seen=false,total=0,signals=0,bonusSignals=0,unattributedSignals=0,duplicateSignals=0;
 for(const {type,data:d} of events){
  if(type==='turn-start'||type==='bonus-start'){
   active=d.side===0||d.side===1?d.side:null;
   bonus=type==='bonus-start';seen=false;continue;
  }
  if(['turn-end','bonus-end','stat-contract'].includes(type)){
   active=null;bonus=false;seen=false;continue;
  }
  if(type!=='turnover'||d.side!==side)continue;
  signals++;
  if(active!==side){unattributedSignals++;continue;}
  if(bonus){bonusSignals++;continue;}
  if(seen){duplicateSignals++;continue;}
  seen=true;total++;
  const cause=typeof d.cause==='string'&&d.cause?d.cause:'unknown';
  byCause[cause]=(byCause[cause]??0)+1;
 }
 return {total,byCause,signals,bonusSignals,unattributedSignals,duplicateSignals};
}
