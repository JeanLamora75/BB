// Aggregate stock accounting from explicit half boundaries and actual consumption.
export function rerollStockMetrics(events,side,owner){
 if(side!==0&&side!==1)throw new Error('Invalid side');
 const halves=Object.create(null);
 let h=null,active=null,bonus=false,turn=0,stock=null;
 const result={halves,unattributedConsumption:0,invalidEvents:0};
 const valid=n=>Number.isInteger(n)&&n>=0;
 for(const {type,data:d} of events){
  if(type==='reroll-half-start'){
   const initial=d['stock'+side];
   if(![1,2].includes(d.half)||halves[d.half]||!valid(initial)){result.invalidEvents++;continue;}
   h=halves[d.half]={started:1,ended:0,initialStock:initial,gains:0,consumedDice:0,consumedBlock:0,consumedBonus:0,remainingStock:0,unusedStock:0,balanced:0,imbalanced:0,stockMismatches:0,observedTurns:0,exhaustions:0,exhaustedAtObservedTurn:Object.create(null),consumedByObservedTurn:Object.create(null)};
   active=null;bonus=false;turn=0;stock=initial;continue;
  }
  if(type==='reroll-half-end'){
   const remaining=d['stock'+side];
   if(!h||h!==halves[d.half]||!valid(remaining)){result.invalidEvents++;continue;}
   h.ended=1;h.remainingStock=remaining;h.unusedStock=remaining;
   if(stock===remaining)h.balanced=1;else h.imbalanced=1;
   h=null;active=null;bonus=false;stock=null;continue;
  }
  if(type==='turn-start'||type==='bonus-start'){
   active=d.side;bonus=type==='bonus-start';
   if(h&&active===side&&!bonus){turn++;h.observedTurns++;}
  }
  if(type==='turn-end'||type==='bonus-end'){active=null;bonus=false;}
  if(type==='reroll-stock-gain'&&d.side===side){
   if(!h||!valid(d.amount)||!valid(d.stock)){result.invalidEvents++;continue;}
   h.gains+=d.amount;stock+=d.amount;if(stock!==d.stock)h.stockMismatches++;
  }
  const dice=type==='dice-reroll'&&d.source==='team',block=type==='block-reroll';
  if(!dice&&!block)continue;
  const actor=owner(d.player);
  if(actor!==side&&!(block&&actor==null&&active===side))continue;
  if(!h){result.unattributedConsumption++;continue;}
  if(dice)h.consumedDice++;else h.consumedBlock++;
  if(bonus&&active===side)h.consumedBonus++;
  const key=active!==side?'unknown':bonus?'bonus':String(turn);
  h.consumedByObservedTurn[key]=(h.consumedByObservedTurn[key]??0)+1;
  stock--;
  if(stock===0){h.exhaustions++;h.exhaustedAtObservedTurn[key]=(h.exhaustedAtObservedTurn[key]??0)+1;}
  if(stock<0)h.stockMismatches++;
 }
 return result;
}
