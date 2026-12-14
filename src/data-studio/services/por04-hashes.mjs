import {createHash} from 'node:crypto';
function validString(s) {
  for (const c of s) {
    const n=c.codePointAt(0);
    if(n>=0xd800 && n<=0xdfff) throw new TypeError('invalid Unicode');
  }
  return JSON.stringify(s);
}
const compare=(a,b)=>Buffer.compare(Buffer.from(a,'utf8'),Buffer.from(b,'utf8'));
export function canonical(v) {
  if(v===null || typeof v==='boolean') return JSON.stringify(v);
  if(typeof v==='number' && Number.isSafeInteger(v)) return String(v);
  if(typeof v==='string') return validString(v);
  if(Array.isArray(v)) {
    if(Object.keys(v).length!==v.length || !Array.from({length:v.length},(_,i)=>Object.hasOwn(v,i)).every(Boolean)) throw new TypeError('sparse array');
    return '['+v.map(canonical).join(',')+']';
  }
  if(v && (Object.getPrototypeOf(v)===Object.prototype || Object.getPrototypeOf(v)===null)) {
    const keys=Reflect.ownKeys(v);
    if(keys.some(k=>typeof k!=='string' || !Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),'value'))) throw new TypeError('invalid object');
    keys.forEach(validString);
    return '{'+keys.sort(compare).map(k=>validString(k)+':'+canonical(v[k])).join(',')+'}';
  }
  throw new TypeError('unsupported canonical type');
}
export const digest=(domain,payload)=>createHash('sha256').update(canonical(['bb-portrait-v1',domain,payload]),'utf8').digest('hex');
export function checkedHash(v) {
  if(typeof v!=='string'||v.length!==64||!/^[0-9a-f]{64}$/.test(v)) throw new TypeError('invalid SHA-256');
  return v;
}
export const identityHash=identity=>digest('identity',identity);
export const compositionHash=(identity,context,resources)=>digest('composition',[checkedHash(identity),context,resources]);
export function renderHash(composition,size,format,encoder) {
  if(![64,128,256,512].includes(size)||!['png','webp'].includes(format)) throw new TypeError('unsupported variant');
  return digest('render',[checkedHash(composition),size,format,encoder]);
}
