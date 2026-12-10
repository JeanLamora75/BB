export function createContentLanguage({api,select,status}){
 let catalog=null,language='en';const listeners=new Set();
 const emit=()=>{for(const fn of listeners)fn();};
 function message(key,params={},name=false){
  if(!catalog)return {text:key,missing:true,source:null};
  const row=rows.get(key),requested=row?.values[language],fallback=row?.values[catalog.config.defaultLanguage];
  const value=requested??fallback,source=requested!=null?language:fallback!=null?catalog.config.defaultLanguage:null;
  if(value==null)return {text:key,missing:true,source:null};
  const locale=catalog.config.languages.find(l=>l.code===source).locale;
  let template=value;
  if(typeof value==='object'){
   if(name||typeof params.count!=='number'||!Number.isFinite(params.count)||params.count<0)return {text:key,missing:true,source:null,invalid:true};
   template=value[new Intl.PluralRules(locale).select(params.count)]??value.other;
  }
  let invalid=false;
  const text=template.replace(/\{([a-z][a-z0-9_]*)\}/g,(_,p)=>{
   if(!Object.hasOwn(params,p)){invalid=true;return '';}
   const v=params[p];if(typeof v==='number'&&Number.isFinite(v))return new Intl.NumberFormat(locale).format(v);
   if(typeof v==='string')return v;invalid=true;return '';
  });
  return invalid?{text:key,missing:true,source:null,invalid:true}:{text,missing:requested==null,source};
 }
 let rows=new Map(),sequence=0;
 async function refresh(){
  const n=++sequence,c=await api('/api/localization/catalog');
  if(n!==sequence)return;
  catalog=c;rows=new Map(c.rows.map(r=>[r.key,r]));
  if(!c.config.languages.some(l=>l.code===language))language=c.config.defaultLanguage;
  select.replaceChildren(...[...c.config.languages].sort((a,b)=>a.code===c.config.defaultLanguage?-1:b.code===c.config.defaultLanguage?1:0).map(l=>new Option(l.label,l.code)));
  select.value=language;emit();
 }
 try{language=localStorage.getItem('bb-content-language')||'en';}catch{}
 select.onchange=()=>{language=select.value;try{localStorage.setItem('bb-content-language',language);}catch{}emit();};
 return {refresh,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},message,get language(){return language;},label(key){const v=message(key,{},true);return v.text+(v.missing?' [manquant'+(v.source?' · '+v.source.toUpperCase():'')+']':'');}};
}
