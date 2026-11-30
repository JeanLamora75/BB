/** Strict canonical JSON: sorted object keys, ordered arrays, no silent loss. */
export function canonicalJson(value:unknown):string{
 const seen=new Set<object>();
 function encode(v:unknown):string{
  if(v===null||typeof v==='boolean'||typeof v==='string')return JSON.stringify(v);
  if(typeof v==='number'){if(!Number.isFinite(v))throw new Error('Nombre non fini');return JSON.stringify(v);}
  if(typeof v!=='object')throw new Error('Valeur JSON non supportée');
  if(seen.has(v))throw new Error('Cycle JSON');seen.add(v);
  let result:string;
  if(Array.isArray(v)){const items:string[]=[];for(let i=0;i<v.length;i++){if(!Object.hasOwn(v,i))throw new Error('Tableau creux');items.push(encode(v[i]));}result='['+items.join(',')+']';}
  else {const proto=Object.getPrototypeOf(v);if(proto!==Object.prototype&&proto!==null)throw new Error('Objet JSON non supporté');const obj=v as Record<string,unknown>;result='{'+Object.keys(obj).sort().map(k=>JSON.stringify(k)+':'+encode(obj[k])).join(',')+'}';}
  seen.delete(v);return result;
 }
 return encode(value);
}
