import {management,managementCards} from '/static/roughby-module-ui.mjs';
export function mount({root}) {
  const page=management(root,'Infrastructures','Les données des infrastructures ne sont pas encore disponibles.');
  managementCards(page,[
    ['Installations du club',['Inventaire','État'],''],
    ['Améliorations',['Travaux','Coûts'],'Les décisions de développement ne sont pas encore accessibles.']
  ]);
}
export function unmount() {}
