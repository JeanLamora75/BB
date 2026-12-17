import { state, element } from '/static/roughby-module-ui.mjs';
export function mount({root}) {
  const panel=state(root,'Bienvenue dans Roughby','Votre compte est créé. L’initialisation du club n’est pas encore disponible.');
  panel.append(element('p','Le nom du manager et la création du club seront proposés dès que les règles métier auront été validées.'));
  const button=element('button','Initialiser le club'); button.disabled=true; panel.append(button);
}
export function unmount() {}
