import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
export const sessionSeconds = 7 * 24 * 60 * 60;
export const token = () => randomBytes(32).toString('base64url');
export const validToken = value => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
export const digest = value => createHash('sha256').update(value).digest('hex');
export function equal(a,b) {
  return typeof a === 'string' && typeof b === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) &&
    timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
export function normalizeEmail(email) {
  if (typeof email !== 'string') return null;
  const value = email.trim().toLowerCase();
  return value.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(value) &&
    value.split('@')[0].length <= 64 ? value : null;
}
export const validPassword = p => typeof p === 'string' && p.length >= 12 && p.length <= 128 && Buffer.byteLength(p) <= 512;
const params = { N:32768, r:8, p:3, maxmem:64*1024*1024 };
let active = 0;
async function key(password, salt) {
  if (active >= 2) throw Object.assign(Error('Trop de demandes'), { status: 429 });
  active++;
  try { return await derive(password, salt, 32, params); } finally { active--; }
}
export async function hashPassword(password) {
  if (!validPassword(password)) throw Error('Mot de passe invalide');
  const salt = randomBytes(16);
  return 'scrypt-v1:' + salt.toString('hex') + ':' + (await key(password, salt)).toString('hex');
}
const dummy = 'scrypt-v1:' + '0'.repeat(32) + ':' + '0'.repeat(64);
export async function verifyPassword(password, encoded) {
  if (!validPassword(password)) return false;
  const storedValid = typeof encoded === 'string' && /^scrypt-v1:[a-f0-9]{32}:[a-f0-9]{64}$/.test(encoded);
  const [,salt,hash] = (storedValid ? encoded : dummy).split(':');
  const actual = await key(password, Buffer.from(salt,'hex'));
  return timingSafeEqual(actual, Buffer.from(hash,'hex')) && storedValid;
}
export function cookie(req, name) {
  const values = (req.headers.cookie ?? '').split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='));
  return values.length === 1 ? values[0].slice(name.length+1) : null;
}
export function makeCookie(name,value,maxAge,{secure=false}={}) {
  return name+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge+(secure?'; Secure':'');
}
export function limiter({now=Date.now,windowMs=60_000,globalLimit=30,keyLimit=5,maxKeys=1000}={}) {
  let global = {start:now(), count:0};
  const keys = new Map();
  return key => {
    const time = now();
    if (time-global.start >= windowMs) { global={start:time,count:0}; keys.clear(); }
    if (global.count >= globalLimit) return false;
    if (!keys.has(key) && keys.size >= maxKeys) return false;
    const count = keys.get(key) ?? 0;
    if (count >= keyLimit) return false;
    keys.set(key,count+1); global.count++; return true;
  };
}
