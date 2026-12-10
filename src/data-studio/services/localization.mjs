import {readFile} from 'node:fs/promises';
const configUrl=new URL('../../../admin/data-studio/config/localization.json',import.meta.url);
const root=new URL('../../../locales/',import.meta.url);
const bad=m=>Object.assign(Error(m),{status:400});
const segment=/^[a-z][a-z0-9_]{0,79}$/;
const forbidden=new Set(['__proto__','prototype','constructor']);
const validPart=s=>typeof s==='string'&&segment.test(s)&&!forbidden.has(s);
const pluralCategories=new Set(['zero','one','two','few','many','other']);
export function validateConfig(c){
 if(!c||!Array.isArray(c.languages)||!c.languages.length||!Array.isArray(c.domains)||!c.domains.length)throw bad('Configuration linguistique invalide');
 const seen=new Set();
 for(const l of c.languages){
  if(!l||typeof l.code!=='string'||!/^[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8}){0,2}$/.test(l.code)||seen.has(l.code)||typeof l.label!=='string'||!l.label.trim()||typeof l.locale!=='string')throw bad('Langue invalide');
  new Intl.PluralRules(l.locale);seen.add(l.code);
 }
 if(!seen.has(c.defaultLanguage)||new Set(c.domains).size!==c.domains.length||!c.domains.every(validPart))throw bad('Configuration linguistique invalide');
 return c;
}
// Strict JSON parser: JSON.parse silently accepts duplicate keys, so check the
// original token stream before converting. No eval or executable templates.
export function parseDictionary(text){
 if(typeof text!=='string'||Buffer.byteLength(text,'utf8')>1024*1024)throw bad('Fichier linguistique trop volumineux');
 let i=0;
 const ws=()=>{while(i<text.length&&/[\t\n\r ]/.test(text[i]))i++;};
 const string=()=>{
  ws();if(text[i]!=='"')throw bad('Chaîne JSON attendue');
  const start=i++;
  while(i<text.length){
   const ch=text[i++];
   if(ch==='\\'){i++;continue;}
   if(ch==='"'){try{return JSON.parse(text.slice(start,i));}catch{throw bad('Chaîne JSON invalide');}}
  }throw bad('Chaîne JSON incomplète');
 };
 const object=depth=>{
  if(depth>12)throw bad('Dictionnaire trop imbriqué');
  ws();if(text[i++]!=='{')throw bad('Objet JSON attendu');
  const out=Object.create(null);ws();if(text[i]==='}'){i++;return out;}
  for(;;){
   const k=string();if(!validPart(k)||Object.hasOwn(out,k))throw bad('Clé invalide ou dupliquée : '+k);
   ws();if(text[i++]!==':')throw bad('Séparateur JSON attendu');
   ws();out[k]=text[i]==='{'?object(depth+1):string();
   ws();const next=text[i++];if(next==='}')return out;if(next!==',')throw bad('Objet JSON invalide');
  }
 };
 const out=object(0);ws();if(i!==text.length)throw bad('JSON invalide');return out;
}
export function placeholders(text){
 if(typeof text!=='string'||!text.trim()||text.length>10000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))throw bad('Message invalide');
 const names=[...text.matchAll(/\{([a-z][a-z0-9_]*)\}/g)].map(m=>m[1]);
 if(text.replace(/\{[a-z][a-z0-9_]*\}/g,'').match(/[{}]/))throw bad('Variable mal formée');
 return [...new Set(names)].sort();
}
export function flattenDictionary(tree){
 const entries=new Map();
 function walk(node,path){
  if(typeof node==='string'){placeholders(node);entries.set(path.join('.'),node);return;}
  if(!node||typeof node!=='object'||Array.isArray(node))throw bad('Valeur linguistique invalide');
  const keys=Object.keys(node);
  if(!keys.every(validPart))throw bad('Clé invalide');
  // A plural group is a leaf object, never a namespace.
  if(keys.some(k=>pluralCategories.has(k))){
   if(!keys.every(k=>pluralCategories.has(k))||!Object.hasOwn(node,'other')||!path.length)throw bad('Pluriel invalide');
   const expected=JSON.stringify(placeholders(node.other));
   if(!placeholders(node.other).includes('count')||keys.some(k=>JSON.stringify(placeholders(node[k]))!==expected))throw bad('Variables de pluriel incohérentes');
   entries.set(path.join('.'),Object.freeze({...node}));return;
  }
  for(const k of keys)walk(node[k],[...path,k]);
 }
 walk(tree,[]);return entries;
}
const signature=v=>JSON.stringify([typeof v==='string'?'text':'plural',placeholders(typeof v==='string'?v:v.other)]);
export function validateCatalogs(catalogs,config){
 const keys=new Set([...catalogs.values()].flatMap(m=>[...m.keys()]));
 for(const k of keys){
  const values=config.languages.map(l=>catalogs.get(l.code)?.get(k)).filter(v=>v!==undefined);
  if(new Set(values.map(signature)).size>1)throw bad('Variables ou type incohérents : '+k);
 }
}
export async function loadLocalization({configFile=configUrl,localeRoot=root}={}){
 const config=validateConfig(JSON.parse(await readFile(configFile,'utf8')));
 const catalogs=new Map();
 for(const lang of config.languages){
  const entries=new Map();
  for(const domain of config.domains){
   const file=new URL(lang.code+'/'+domain+'.json',localeRoot);
   let tree;
   try{tree=parseDictionary(await readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')continue;throw e;}
   for(const [k,v] of flattenDictionary(tree))entries.set(domain+'.'+k,v);
  }
  catalogs.set(lang.code,entries);
 }
 validateCatalogs(catalogs,config);
 return {config,catalogs};
}
export function translate(bundle,language,key,params={}){
 const {config,catalogs}=bundle;
 if(typeof key!=='string'||key.length>500||!key.split('.').every(validPart))throw bad('Clé linguistique invalide');
 if(typeof language!=='string'||!config.languages.some(l=>l.code===language))throw bad('Langue non autorisée');
 const requested=catalogs.get(language)?.get(key);
 const value=requested??catalogs.get(config.defaultLanguage)?.get(key);
 const source=requested!==undefined?language:value!==undefined?config.defaultLanguage:null;
 if(value===undefined)return {text:key,key,language,source:null,fallback:true,missing:true};
 const locale=config.languages.find(l=>l.code===source).locale;
 if(!params||typeof params!=='object'||Array.isArray(params))throw bad('Paramètres invalides');
 let template=value;
 if(typeof value!=='string'){
  if(!Object.hasOwn(params,'count')||typeof params.count!=='number'||!Number.isFinite(params.count)||params.count<0)throw bad('Nombre de pluriel invalide');
  const category=new Intl.PluralRules(locale).select(params.count);
  template=Object.hasOwn(value,category)?value[category]:value.other;
 }
 const text=template.replace(/\{([a-z][a-z0-9_]*)\}/g,(_,name)=>{
  if(!Object.hasOwn(params,name))throw bad('Variable manquante : '+name);
  const v=params[name];
  if(typeof v==='number'&&Number.isFinite(v))return new Intl.NumberFormat(locale).format(v);
  if(typeof v==='string'&&v.length<=10000)return v;
  throw bad('Variable invalide : '+name);
 });
 return {text,key,language,source,fallback:source!==language,missing:requested===undefined};
}
