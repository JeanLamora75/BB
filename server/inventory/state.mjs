import {randomUUID} from 'node:crypto';

const fail=message=>Object.assign(Error(message),{status:409});
const validCode=code=>typeof code==='string'&&/^[a-z][a-z0-9_]*$/.test(code);
const validQuantity=n=>Number.isSafeInteger(n)&&n>0&&n<=2147483647;
function copyInventory(inventory){
 if(!inventory||!inventory.consumables||typeof inventory.consumables!=='object'||Array.isArray(inventory.consumables)||!Array.isArray(inventory.equipment))throw fail('Inventaire invalide');
 return structuredClone(inventory);
}
export function addItem(inventory,item,quantity=1){
 const next=copyInventory(inventory);
 if(!validCode(item?.code)||!validQuantity(quantity))throw fail('Objet ou quantité invalide');
 if(item.kind==='consumable'){
  const count=Object.hasOwn(next.consumables,item.code)?next.consumables[item.code]:0;
  if(!Number.isSafeInteger(count)||count<0||!validQuantity(count+quantity))throw fail('Quantité invalide');
  Object.defineProperty(next.consumables,item.code,{value:count+quantity,writable:true,enumerable:true,configurable:true});
 }else if(item.kind==='equipment'){
  // Equipment is acquired one instance at a time.
  if(quantity!==1)throw fail('Un équipement par opération');
  next.equipment.push({id:randomUUID(),item_code:item.code,resolution_code:item.resolution_code,initial_outcome_code:null,applied_delta:null,equipped:false});
 }else throw fail('Type d’objet invalide');
 return next;
}
export function removeConsumable(inventory,code,quantity=1){
 const next=copyInventory(inventory);
 if(!validCode(code)||!validQuantity(quantity)||!Object.hasOwn(next.consumables,code))throw fail('Objet indisponible');
 const count=next.consumables[code];
 if(!Number.isSafeInteger(count)||count<quantity)throw fail('Quantité insuffisante');
 if(count===quantity)delete next.consumables[code];else next.consumables[code]=count-quantity;
 return next;
}
export function moveEquipment(inventory,playerEquipment,instanceId,direction){
 const next=copyInventory(inventory);
 if(!Array.isArray(playerEquipment)||typeof instanceId!=='string'||!['equip','unequip'].includes(direction))throw fail('Transfert invalide');
 const equipment=structuredClone(playerEquipment);
 const source=direction==='equip'?next.equipment:equipment;
 const target=direction==='equip'?equipment:next.equipment;
 const index=source.findIndex(item=>item.id===instanceId);
 if(index<0||source.filter(item=>item.id===instanceId).length!==1||target.some(item=>item.id===instanceId))throw fail('Équipement indisponible ou dupliqué');
 const [instance]=source.splice(index,1);
 target.push({...instance,equipped:direction==='equip'});
 return {inventory:next,equipment};
}
