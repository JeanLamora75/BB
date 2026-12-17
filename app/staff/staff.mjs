import {management,managementCards} from '/static/roughby-module-ui.mjs';
export function mount({root}) {
  const page=management(root,'Personnel','Les données du personnel ne sont pas encore disponibles.');
  managementCards(page,[
    ['Encadrement',['Personnel en poste'],'La liste des membres sera accessible lorsque les données seront disponibles.'],
    ['Gestion du personnel',['Postes','Contrats'],'Les décisions de recrutement et de gestion ne sont pas encore accessibles.']
  ]);
}
export function unmount() {}
