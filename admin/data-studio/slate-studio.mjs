// Habillage non intrusif de l'application existante : les éditeurs et API restent propriétaires de leurs actions.
const $=id=>document.getElementById(id);
const root=document.documentElement;
const store={
 read(key,fallback){try{return localStorage.getItem(key)??fallback}catch{return fallback}},
 write(key,value){try{localStorage.setItem(key,value)}catch{}}
};
const themeKey='bb.ds.theme',navKey='bb.ds.nav-collapsed';
const validTheme=value=>value==='dark'?'dark':'light';
function setTheme(value){
 const theme=validTheme(value);
 root.dataset.studioTheme=theme;
 themeButton.textContent=theme==='dark'?'☀ Thème clair':'☾ Thème sombre';
 themeButton.setAttribute('aria-label',theme==='dark'?'Activer le thème clair':'Activer le thème sombre');
 themeButton.setAttribute('aria-pressed',String(theme==='dark'));
 store.write(themeKey,theme);
}
function setCollapsed(value){
 document.body.classList.toggle('ds-nav-collapsed',value);
 navButton.textContent=value?'☰ Ouvrir':'☰ Réduire';
 navButton.setAttribute('aria-expanded',String(!value));
 navButton.setAttribute('aria-label',value?'Déployer la navigation':'Réduire la navigation');
 store.write(navKey,String(value));
}
const header=document.querySelector('header');
const actions=document.createElement('div');actions.className='ds-header-actions';
const navButton=document.createElement('button');navButton.type='button';
navButton.id='ds-nav-toggle';navButton.onclick=()=>setCollapsed(!document.body.classList.contains('ds-nav-collapsed'));
const themeButton=document.createElement('button');themeButton.type='button';
themeButton.id='ds-theme-toggle';themeButton.onclick=()=>setTheme(root.dataset.studioTheme==='dark'?'light':'dark');
actions.append(navButton,themeButton);header.append(actions);
setTheme(store.read(themeKey,matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
setCollapsed(store.read(navKey,'false')==='true');
const main=document.querySelector('main');
const context=document.createElement('section');context.className='ds-context';context.setAttribute('aria-label','Contexte de travail');
const contextTitle=$('title');const titleWrap=document.createElement('div');
const subtitle=document.createElement('p');subtitle.textContent='Édition des référentiels · BB Data Studio';
titleWrap.append(contextTitle,subtitle);context.append(titleWrap);main.prepend(context);
const footer=document.createElement('footer');footer.className='ds-statusbar';
const status=$('status');footer.append(status);
const env=document.createElement('span');env.className='ds-env';env.textContent='Environnement : administration locale';
footer.append(env);document.body.append(footer);
// Les boutons historiques dupliqués par le menu des référentiels demeurent en DOM
// pour compatibilité avec app.mjs mais sont masqués à la navigation.
for(const id of ['mechanicsEffects','mechanicsResolutions','mechanicsEvents','mechanicsObjectives'])$(id).hidden=true;
const nav=$('nav');
for(const [id,glyph] of [['overviewOpen','⌂'],['locOpen','文'],['labOpen','⚗']]){const b=$(id);b.dataset.icon=glyph;b.setAttribute('aria-label',b.textContent);b.title=b.textContent;}
navButton.setAttribute('aria-controls','nav');
const glyphs={sponsors:'▣',items:'◇',objectives:'◎',events:'⚑',effects:'✦',resolutions:'⚄',conditions:'≡',triggers:'↗',regions:'◉',territories:'▧',destinations:'⌖'};
for(const group of nav.querySelectorAll('details[data-section]')){
 const key='bb.ds.section.'+group.dataset.section;
 group.open=store.read(key,'true')==='true';
 group.addEventListener('toggle',()=>store.write(key,String(group.open)));
}
function decorateNavigation(){
 for(const button of nav.querySelectorAll('button[data-table]')){
  button.dataset.icon=glyphs[button.dataset.table]??'•';
  button.title=button.textContent;button.setAttribute('aria-label',button.textContent);
 }
}
const observer=new MutationObserver(decorateNavigation);
observer.observe(nav,{childList:true,subtree:true});
decorateNavigation();
