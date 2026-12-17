import {management,managementCards} from '/static/roughby-module-ui.mjs';
export function mount({root}) {
  const page=management(root,'Finances','Les données financières ne sont pas encore disponibles. Aucun montant ne peut être déduit de cet état.');
  managementCards(page,[
    ['Trésorerie',['Solde'],''],
    ['Budget',['Recettes','Dépenses'],''],
    ['Historique financier',['Transactions'],'L’historique sera accessible lorsque les données seront disponibles.']
  ]);
}
export function unmount() {}
