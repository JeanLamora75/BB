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

export function management(root,title,message) {
  const page=element('section',undefined,'management');
  const header=element('header',undefined,'panel');
  header.append(element('h1',title));
  const note=element('p',message,'status-note'); note.setAttribute('role','status');
  header.append(note); page.append(header);
  root.replaceChildren(page);
  return page;
}

export function managementCards(page,cards) {
  const grid=element('div',undefined,'management-grid');
  for(const [title,labels,description] of cards) {
    const panel=element('section',undefined,'panel');
    panel.append(element('h2',title));
    const list=element('dl');
    for(const label of labels) {
      const row=element('div');
      row.append(element('dt',label),element('dd','Non disponible'));
      list.append(row);
    }
    panel.append(list); if(description) panel.append(element('p',description,'muted'));
    grid.append(panel);
  }
  page.append(grid);
}

// Same authenticated artwork in the founding screen and manager office.
export function clubBanner(){
  const wrapper=element('div');
  const img=element('img');img.alt='Bannière du club';img.className='founding-banner';
  img.addEventListener('error',()=>{
    const note=element('p','Bannière momentanément indisponible. Consultez le diagnostic BANNER dans la console du serveur.','status-note');
    note.setAttribute('role','status');wrapper.replaceChildren(note);
  },{once:true});
  wrapper.append(img);img.src='/api/club-banner';return wrapper;
}
