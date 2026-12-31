import {beginTurn} from '/tmp/r5-receiver/activation.js';
export function receiverFixture(side,layout){
 const sign=side===0?1:-1,end=side===0?25:0,y=7,k=layout-12;
 const player=(id,team,x,y,extra={})=>({id,side:team,position:{x,y},posture:'standing',ma:6,st:3,ag:3,av:8,skills:[],used:false,...extra});
 if(layout>=129){
  const k=layout-129,rd=3,gap=k===23?15:k>=24&&k<=26?10:k===33?11:7,cd=rd+gap;
  const aSkill=([11,12,22].includes(k)?['Pass','Safe Throw']:k===18?['Pass','Accurate']:k===19?['Pass','Strong Arm']:k===20?['Pro']:k===21?['Pass','Nerves of Steel']:k===23?['Hail Mary Pass']:k===24?['Pass','Sure Feet']:k===25?['Pass','Sprint']:k===26?['Pass','Sure Feet','Sprint']:['Pass']);
  const rSkill=k===13?['Extra Arms']:[14,15].includes(k)?['Nerves of Steel']:[16,28].includes(k)?['Diving Catch']:k===17?['Pro']:k===27?['Catch','Extra Arms']:[];
  const a=player('a',side,end-cd*sign,y,{ma:1,skills:aSkill});
  const r=player('r',side,end-rd*sign,y,{skills:rSkill}),players=[a,r];
  if(k>=1&&k<=12){
   const skills=k===5?['Catch']:k===6?['No Hands']:[9,12].includes(k)?['Very Long Legs']:[];
   players.push(player('e',1-side,end-6*sign,k===2?6:k===3?5:7,{ag:k===4?4:3,skills,posture:k===7?'prone':k===8?'stunned':'standing'}));
   if(k===10)players.push(player('e2',1-side,end-5*sign,y+1,{ag:4,skills:['Catch']}));
  }
  if([14,15,28].includes(k))players.push(player('e',1-side,end-(rd-1)*sign,y));
  if(k===21)players.push(player('e',1-side,end-(cd+1)*sign,y));
  if(k===29)players.push(player('e',1-side,end-(rd-2)*sign,y,{skills:['Disturbing Presence']}));
  if(k===30)players.push(player('e',1-side,end-(cd+2)*sign,y,{skills:['Disturbing Presence']}));
  const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
  return {t,a,r,options:{rain:k===15,sunny:k===31,blizzard:k>=32}};
 }
 if(layout>=113){
  const k=layout-113,gap=14+k%8;
  const a=player('a',side,end-(gap+2)*sign,y,{skills:k>=8?['Pass']:[]});
  const r=player('r',side,end-2*sign,y);
  const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,r],ball:{kind:'carried',playerId:'a'}});
  return {t,a,r,options:{rain:false}};
 }
 if(layout>=101){
  const k=layout-101,gap=8+k%6;
  const a=player('a',side,end-(gap+2)*sign,y,{skills:k>=6?['Pass']:[]});
  const r=player('r',side,end-2*sign,y);
  const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,r],ball:{kind:'carried',playerId:'a'}});
  return {t,a,r,options:{rain:false}};
 }
 if(layout>=89){
  const k=layout-89,cd=20,rd=k===11?5:2,bd=[11,12,13,14,13,12,13,12,13,12,13,14][k];
  const a=player('a',side,end-cd*sign,y,{skills:['Pass']});
  const r=player('r',side,end-rd*sign,y);
  const b=player('b',side,end-bd*sign,y,{skills:[0,4,6,7,8].includes(k)?['Catch']:[1,5].includes(k)?['Pass']:[],used:k===6,posture:k===7?'prone':'standing'});
  const players=[a,r,b];
  if(k===9||k===10)players.push(player('c',side,end-10*sign,y+2,{skills:['Catch']}));
  if(k===8)players.push(player('e',1-side,end-(bd-1)*sign,y));
  const start=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
  return {t:{...start,match:{...start.match,players}},a,r,options:{rain:false}};
 }
 if(layout>=81){
  const k=layout-81,d=[3,4,6].includes(k)?1:0,ry=[2,3,6].includes(k)?0:[4,7].includes(k)?14:7;
  const a=player('a',side,end-(d+3)*sign,ry,{skills:k>=6?[]:['Pass']});
  const r=player('r',side,end-d*sign,ry,{ag:k===0?2:k===1?4:3,skills:[2,3].includes(k)?['Catch']:[]});
  const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,r],ball:{kind:'carried',playerId:'a'}});
  return {t,a,r,options:{rain:k===4||k===5}};
 }
 if(layout>=69){
  const k=layout-69,d=Math.floor(k/4),ry=[0,1,7,14][k%4];
  const a=player('a',side,end-(d+3)*sign,ry,{skills:['Pass']});
  const r=player('r',side,end-d*sign,ry);
  const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,r],ball:{kind:'carried',playerId:'a'}});
  return {t,a,r,options:{rain:false}};
 }
 if(layout>=39){
  const k=layout-39,ma=3+Math.floor(k/6),d=ma+3+k%2,ry=[3,7,11][Math.floor((k%6)/2)];
  const a=player('a',side,end-12*sign,7,{skills:['Pass']});
  const r=player('r',side,end-d*sign,ry,{ma});
  const players=[a,r];
  const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
  return {t,a,r,options:{rain:false}};
 }
 const a=player('a',side,end-(layout>=7?12:8)*sign,y,{skills:layout===10?[]:['Pass']});
 const d=layout<12?(layout===3?0:layout===7?7:layout===8?10:layout===9?8:layout===10?1:3):k<10?k+3:7;
 const r=player('r',side,end-d*sign,d===12||layout===4?y+1:y,{ma:k===10?4:k===11?8:6,ag:k===12?2:k===13?4:3,skills:layout===5||layout===9||k===14?['Catch']:k===15?['No Hands']:k===20?['Dodge']:[],posture:k===16?'prone':k===17?'stunned':'standing',used:k===18||layout===4});
 const players=layout===0?[a]:[a,r];
 if(layout===2||layout===9||layout===11||k===19||k===20)players.push(player('e',1-side,end-(layout===11?2:d-1)*sign,y+(layout===11?1:0)));
 if(layout===6)players.push(player('b',side,end-4*sign,y-2,{skills:['Catch']}));
 if(layout===33||layout===34)players.push(player('b',side,end-5*sign,y+2,{skills:layout===33?['Catch']:[]}));
 if(layout===34)players.push(player('c',side,end-3*sign,y-2,{skills:['Catch']}));
 const start=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
 return {t:{...start,match:{...start.match,players}},a,r,options:{rain:layout===35||layout===11}};
}

export function autonomousReceiverFixture(side,k){
 const sign=side===0?1:-1,end=side===0?25:0,cd=k===7?8:k===8?21:17;
 const player=(id,d,y,extra={})=>({id,side,position:{x:end-d*sign,y},posture:'standing',ma:6,st:3,ag:3,av:8,skills:[],used:false,...extra});
 const a=player('a',cd,7,{ag:k===8?1:3,skills:k===8?[]:['Pass']});
 const players=[a];
 if(k!==11){
  const rd=k===2?10:k===6?12:k===9?0:k===8?2:3;
  const r=player('r',rd,7,{ag:k===1?2:k===7?4:k===8?1:3,skills:k===5?['No Hands']:k===7?['Catch']:[],used:k===3||k===9,posture:k===4?'prone':k===12?'stunned':'standing'});
  players.push(r);
  if(k!==8&&k!==9){const bd=k===6?11:k===1?6:k===10?3:4;
   players.push(player('b',bd,9,{ag:k===1?4:3,skills:k===0||k===1?['Catch']:[],used:k===12}));}
 }
 const start=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
 return {t:{...start,match:{...start.match,players}},options:{}};
}
