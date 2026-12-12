const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
export const normalizeSearch=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase();
export function recordTabs(root,sections,{label='Sections du formulaire',initial=sections[0]?.[0],onChange=()=>{}}={}){
 const nav=node('div');nav.className='record-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label',label);
 const buttons=new Map(),prefix='record-'+(++tabSerial);let active;
 function activate(key,focus=false){if(!buttons.has(key))return;active=key;for(const [id,,panel] of sections){panel.hidden=id!==key;const b=buttons.get(id);b.setAttribute('aria-selected',String(id===key));b.tabIndex=id===key?0:-1;}onChange(key);if(focus)buttons.get(key).focus();}
 for(const [id,title,panel] of sections){const b=node('button',title);b.type='button';b.className='secondary';b.id=prefix+'-tab-'+id;panel.id=prefix+'-panel-'+id;panel.dataset.recordTab=id;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',b.id);b.setAttribute('role','tab');b.setAttribute('aria-controls',panel.id);b.onclick=()=>activate(id);b.onkeydown=e=>{const keys=[...buttons.keys()],i=keys.indexOf(id);const next={ArrowRight:keys[(i+1)%keys.length],ArrowLeft:keys[(i+keys.length-1)%keys.length],Home:keys[0],End:keys.at(-1)}[e.key];if(next){e.preventDefault();activate(next,true);}};buttons.set(id,b);nav.append(b);}
 root.prepend(nav);activate(initial);return {activate,nav,get active(){return active;}};
}
let tabSerial=0;
export function revealInvalid(form,tabs){const invalid=[...form.querySelectorAll('input,select,textarea')].find(x=>x.willValidate&&!x.validity.valid);if(!invalid)return false;const panel=invalid.closest('[role=tabpanel]');if(panel)tabs?.activate(panel.dataset.recordTab);const advanced=invalid.closest('details');if(advanced)advanced.open=true;const combo=invalid.closest('.record-combo');if(combo){const visible=combo.querySelector('input');visible.setCustomValidity(invalid.validationMessage);visible.reportValidity();return true;}invalid.reportValidity();return true;}
export function relationCombobox(select,choices,label,preferred='',labels={}){
 const wrap=node('div');wrap.className='record-combo';const input=node('input');input.type='search';input.autocomplete='off';input.setAttribute('aria-label',label);input.placeholder=labels.search??'Rechercher ou sélectionner…';input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');
 const list=node('div');list.className='record-options';list.setAttribute('role','listbox');const uid='record-options-'+(++comboSerial);list.id=uid;input.setAttribute('aria-controls',uid);list.hidden=true;
 const empty=select.options[0]?.textContent??'— Aucun —';
 const options=[{code:'',label:empty},...choices];
 select.replaceChildren(...options.map(o=>new Option(o.label,o.code)));select.value=preferred;select.hidden=true;select.tabIndex=-1;
 let active=-1,shown=[];
 function display(){input.value=options.find(o=>o.code===select.value)?.label??'';}
 function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');display();}
 function choose(o){input.setCustomValidity('');select.value=o.code;select.dispatchEvent(new Event('change',{bubbles:true}));close();}
 function highlight(){[...list.children].forEach((b,i)=>b.setAttribute('aria-selected',String(i===active)));if(active>=0){input.setAttribute('aria-activedescendant',list.children[active].id);list.children[active].scrollIntoView({block:'nearest'});}}
 function fill(term=''){input.removeAttribute('aria-activedescendant');shown=options.filter(o=>normalizeSearch(o.label+' '+o.code).includes(normalizeSearch(term)));active=-1;list.replaceChildren(...shown.map((o,i)=>{const b=node('button',o.label);b.type='button';b.className='secondary';b.id=uid+'-'+i;b.setAttribute('role','option');b.tabIndex=-1;b.onpointerdown=e=>e.preventDefault();b.onclick=()=>choose(o);return b;}));list.hidden=false;input.setAttribute('aria-expanded','true');const scroller=wrap.closest('.dialog-body');if(scroller){const box=input.getBoundingClientRect(),area=scroller.getBoundingClientRect();list.classList.toggle('record-options-up',area.bottom-box.bottom<Math.min(210,list.scrollHeight)&&box.top-area.top>area.bottom-box.bottom);}}
 input.onfocus=()=>{if(select.disabled)return;input.select();fill();};input.onclick=()=>{if(!select.disabled&&list.hidden)fill();};input.oninput=()=>{input.setCustomValidity('');fill(input.value);};input.onblur=close;
 input.onkeydown=e=>{if(e.key==='Escape'){if(!list.hidden){e.preventDefault();e.stopPropagation();close();}}else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();if(list.hidden)fill();if(shown.length){active=(active+(e.key==='ArrowDown'?1:active<0?0:-1)+shown.length)%shown.length;highlight();}}else if(e.key==='Enter'&&!list.hidden){e.preventDefault();if(active>=0)choose(shown[active]);}};
 select.addEventListener('change',()=>{input.setCustomValidity('');display();});select.addEventListener('invalid',()=>{input.focus();});wrap.append(input,list,select);display();return wrap;
}
let comboSerial=0;
// Inputs remain mounted across language changes; save logic can read all languages.
export function translationFields(config,fields,{language=config.defaultLanguage,labels={}}={}){
 const root=node('div');root.className='record-translations';const head=node('div');head.className='record-translation-head';const select=node('select');select.setAttribute('aria-label',labels.language??'Langue');const count=node('span');count.className='hint';head.append(select,count);root.append(head);
 const panels=new Map();const reference=node('div');reference.className='record-reference';root.append(reference);
 for(const lang of config.languages){const p=node('div');p.className='record-translation-fields';for(const f of fields){const input=f.inputs[lang.code];if(!input)continue;const l=node('label',f.label);l.append(input);p.append(l);input.dir='auto';input.addEventListener('input',refresh);}root.append(p);panels.set(lang.code,p);}
 function refresh(){const selected=select.value||language;const complete=l=>fields.every(f=>f.optional&&!Object.values(f.inputs).some(i=>i.value.trim())||f.inputs[l]?.value.trim());select.replaceChildren(...config.languages.map(l=>new Option((complete(l.code)?'✓ ':'○ ')+l.label+(l.code===config.defaultLanguage?' · '+(labels.reference??'Référence'):''),l.code)));select.value=selected;count.textContent=config.languages.filter(l=>complete(l.code)).length+'/'+config.languages.length+' '+(labels.complete??'langues complètes');reference.replaceChildren(node('strong',config.languages.find(l=>l.code===config.defaultLanguage).label+' · '+(labels.reference??'Référence')),...fields.map(f=>node('p',f.inputs[config.defaultLanguage]?.value||'—')));reference.hidden=select.value===config.defaultLanguage||!fields.some(f=>f.inputs[config.defaultLanguage]?.value.trim());}
 select.onchange=()=>{language=select.value;for(const [id,p] of panels)p.hidden=id!==language;reference.hidden=language===config.defaultLanguage||!fields.some(f=>f.inputs[config.defaultLanguage]?.value.trim());labels.onLanguage?.(language);};refresh();select.value=config.languages.some(l=>l.code===language)?language:config.defaultLanguage;select.onchange();return root;
}
export function recordSignature(root){return JSON.stringify([...root.querySelectorAll('input,select,textarea')].filter(x=>x.name||x.dataset.sponsorText||x.id==='businessName').map(x=>[x.name,x.dataset.language,x.type==='checkbox'?x.checked:x.value]));}

export function imagePicker(input,family,names,{label='Image',missing='Aucune image disponible',remove='Retirer',search='Rechercher…'}={}){
 const root=node('div');root.className='record-image-picker';
 const select=node('select');select.add(new Option('—',''));const all=[...new Set([...names,...(input.value?[input.value]:[])])];const preview=node('img');preview.alt=label;preview.hidden=true;const note=node('p',missing);note.className='hint';
 const sync=()=>{input.value=select.value;input.dispatchEvent(new Event('input',{bubbles:true}));preview.hidden=!select.value;note.hidden=!!select.value;if(select.value)preview.src='/api/image-files/'+family+'/'+encodeURIComponent(select.value)+'/preview';else preview.removeAttribute('src');};
 preview.onerror=()=>{preview.hidden=true;note.hidden=false;};preview.onload=()=>{preview.hidden=false;note.hidden=true;};
 const picker=relationCombobox(select,all.map(code=>({code,label:code})),label,input.value,{search});
 select.addEventListener('change',sync);const clear=node('button',remove);clear.type='button';clear.className='secondary';clear.onclick=()=>{select.value='';select.dispatchEvent(new Event('change'));};
 input.type='hidden';root.append(picker,preview,note,clear,input);sync();return root;
}
export function associationTable(root,headers){
 const wrap=node('div');wrap.className='table-wrap record-associations';const table=node('table'),head=node('thead'),row=node('tr'),body=node('tbody');
 for(const label of headers)row.append(node('th',label));head.append(row);table.append(head,body);wrap.append(table);root.append(wrap);
 return cells=>{const row=node('tr');for(const content of cells){const cell=node('td');if(typeof content==='string')cell.textContent=content;else if(content)cell.append(content);row.append(cell);}body.append(row);};
}
