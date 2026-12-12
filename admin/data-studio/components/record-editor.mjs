const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
export const normalizeSearch=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase();
export function recordTabs(root,sections,{label='Sections du formulaire',initial=sections[0]?.[0],onChange=()=>{}}={}){
 const nav=node('div');nav.className='record-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label',label);
 const buttons=new Map();let active;
 function activate(key,focus=false){if(!buttons.has(key))return;active=key;for(const [id,,panel] of sections){panel.hidden=id!==key;const b=buttons.get(id);b.setAttribute('aria-selected',String(id===key));b.tabIndex=id===key?0:-1;}onChange(key);if(focus)buttons.get(key).focus();}
 for(const [id,title,panel] of sections){const b=node('button',title);b.type='button';b.className='secondary';b.id='record-tab-'+id;panel.id='record-panel-'+id;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',b.id);b.setAttribute('role','tab');b.setAttribute('aria-controls',panel.id);b.onclick=()=>activate(id);b.onkeydown=e=>{const keys=[...buttons.keys()],i=keys.indexOf(id);const next={ArrowRight:keys[(i+1)%keys.length],ArrowLeft:keys[(i+keys.length-1)%keys.length],Home:keys[0],End:keys.at(-1)}[e.key];if(next){e.preventDefault();activate(next,true);}};buttons.set(id,b);nav.append(b);}
 root.prepend(nav);activate(initial);return {activate,get active(){return active;}};
}
export function revealInvalid(form,tabs){const invalid=[...form.querySelectorAll('input,select,textarea')].find(x=>x.willValidate&&!x.validity.valid);if(!invalid)return false;const panel=invalid.closest('[role=tabpanel]');if(panel)tabs?.activate(panel.id.replace('record-panel-',''));const advanced=invalid.closest('details');if(advanced)advanced.open=true;invalid.reportValidity();return true;}
export function relationCombobox(select,choices,label,preferred='',labels={}){
 const wrap=node('div');wrap.className='record-combo';const input=node('input');input.type='search';input.autocomplete='off';input.setAttribute('aria-label',label);input.placeholder=labels.search??'Rechercher ou sélectionner…';input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');
 const list=node('div');list.className='record-options';list.setAttribute('role','listbox');const uid='record-options-'+(++comboSerial);list.id=uid;input.setAttribute('aria-controls',uid);list.hidden=true;
 const empty=select.options[0]?.textContent??'— Aucun —';
 const options=[{code:'',label:empty},...choices];
 select.replaceChildren(...options.map(o=>new Option(o.label,o.code)));select.value=preferred;select.hidden=true;select.tabIndex=-1;
 let active=-1,shown=[];
 function display(){input.value=options.find(o=>o.code===select.value)?.label??'';}
 function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');display();}
 function choose(o){select.value=o.code;select.dispatchEvent(new Event('change',{bubbles:true}));close();}
 function highlight(){[...list.children].forEach((b,i)=>b.setAttribute('aria-selected',String(i===active)));if(active>=0){input.setAttribute('aria-activedescendant',list.children[active].id);list.children[active].scrollIntoView({block:'nearest'});}}
 function fill(term=''){shown=options.filter(o=>normalizeSearch(o.label+' '+o.code).includes(normalizeSearch(term)));active=-1;list.replaceChildren(...shown.map((o,i)=>{const b=node('button',o.label);b.type='button';b.className='secondary';b.id=uid+'-'+i;b.setAttribute('role','option');b.tabIndex=-1;b.onpointerdown=e=>e.preventDefault();b.onclick=()=>choose(o);return b;}));list.hidden=false;input.setAttribute('aria-expanded','true');}
 input.onfocus=()=>{if(select.disabled)return;input.select();fill();};input.onclick=()=>{if(!select.disabled&&list.hidden)fill();};input.oninput=()=>fill(input.value);input.onblur=close;
 input.onkeydown=e=>{if(e.key==='Escape'){if(!list.hidden){e.preventDefault();e.stopPropagation();close();}}else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();if(list.hidden)fill();if(shown.length){active=(active+(e.key==='ArrowDown'?1:active<0?0:-1)+shown.length)%shown.length;highlight();}}else if(e.key==='Enter'&&!list.hidden){e.preventDefault();if(active>=0)choose(shown[active]);}};
 select.addEventListener('change',display);select.addEventListener('invalid',()=>{input.focus();});wrap.append(input,list,select);display();return wrap;
}
let comboSerial=0;
// Inputs remain mounted across language changes; save logic can read all languages.
export function translationFields(config,fields,{language=config.defaultLanguage,labels={}}={}){
 const root=node('div');root.className='record-translations';const head=node('div');head.className='record-translation-head';const select=node('select');select.setAttribute('aria-label',labels.language??'Langue');const count=node('span');count.className='hint';head.append(select,count);root.append(head);
 const panels=new Map();
 for(const lang of config.languages){const p=node('div');p.className='record-translation-fields';for(const f of fields){const input=f.inputs[lang.code];if(!input)continue;const l=node('label',f.label);l.append(input);p.append(l);input.dir='auto';input.addEventListener('input',refresh);}root.append(p);panels.set(lang.code,p);}
 function refresh(){const selected=select.value||language;const complete=l=>fields.every(f=>f.optional&&!Object.values(f.inputs).some(i=>i.value.trim())||f.inputs[l]?.value.trim());select.replaceChildren(...config.languages.map(l=>new Option((complete(l.code)?'✓ ':'○ ')+l.label+(l.code===config.defaultLanguage?' · '+(labels.reference??'Référence'):''),l.code)));select.value=selected;count.textContent=config.languages.filter(l=>complete(l.code)).length+'/'+config.languages.length+' '+(labels.complete??'langues complètes');}
 select.onchange=()=>{language=select.value;for(const [id,p] of panels)p.hidden=id!==language;};refresh();select.value=config.languages.some(l=>l.code===language)?language:config.defaultLanguage;select.onchange();return root;
}
export function recordSignature(root){return JSON.stringify([...root.querySelectorAll('input,select,textarea')].filter(x=>x.name||x.dataset.sponsorText||x.id==='businessName').map(x=>[x.name,x.dataset.language,x.type==='checkbox'?x.checked:x.value]));}
