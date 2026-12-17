import {management,managementCards} from '/static/roughby-module-ui.mjs';
export function mount({root,request,signal}) {
  const page=management(root,'Finances','Les données financières ne sont pas encore disponibles. Aucun montant ne peut être déduit de cet état.');
  managementCards(page,[
    ['Trésorerie',['Solde'],''],
    ['Budget',['Recettes','Dépenses'],''],
    ['Historique financier',['Transactions'],'L’historique sera accessible lorsque les données seront disponibles.']
  ]);
  if(request)void (async()=>{try{const session=await (await request('/api/session')).json();const club=await (await request('/api/clubs/'+encodeURIComponent(session.clubId))).json();if(signal?.aborted||club.treasury==null)return;page.querySelector('.status-note').textContent='Solde réel du club.';page.querySelector('dd').textContent=`${club.treasury} PO`;}catch{}})();
}
export function unmount() {}
