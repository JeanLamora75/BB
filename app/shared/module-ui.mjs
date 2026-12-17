export function element(tag,text,className) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(className) node.className=className;
  return node;
}
export function routeLink(path,label,detail) {
  const a=element('a'); a.href=path; a.dataset.route='';
  a.append(element('span',label),element('small',detail)); return a;
}
export function state(root,title,message,role='status') {
  const panel=element('section',undefined,'panel');
  panel.append(element('h1',title));
  const p=element('p',message,'status-note'); p.setAttribute('role',role); panel.append(p);
  root.replaceChildren(panel); return panel;
}
