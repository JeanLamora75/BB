const BTN_ASSETS = {
  primary: {
    normal: '../../assets/world/ornaments/BTN01-bouton-action-principal.png',
    hover: '../../assets/world/ornaments/BTN01-bouton-action-principal-survole.png',
    pressed: '../../assets/world/ornaments/BTN01-bouton-action-principal-presse.png',
    selected: '../../assets/world/ornaments/BTN01-bouton-action-principal-selectionne.png',
    disabled: '../../assets/world/ornaments/BTN01-bouton-action-principal-desactive.png',
    focus: '../../assets/world/ornaments/BTN01-bouton-action-principal-focus-overlay.png',
    text: '#2a1d12',
    textDisabled: '#514b42'
  },
  secondary: {
    normal: '../../assets/world/ornaments/BTN02-bouton-action-secondaire.png',
    hover: '../../assets/world/ornaments/BTN02-bouton-action-secondaire-survole.png',
    pressed: '../../assets/world/ornaments/BTN02-bouton-action-secondaire-presse.png',
    selected: '../../assets/world/ornaments/BTN02-bouton-action-secondaire-selectionne.png',
    disabled: '../../assets/world/ornaments/BTN02-bouton-action-secondaire-desactive.png',
    focus: '../../assets/world/ornaments/BTN02-bouton-action-secondaire-focus-overlay.png',
    text: '#f2e4c9',
    textDisabled: '#c9c2b5'
  }
};

function getSkin(button) {
  return button.dataset.wmBtnSkin === 'secondary' ? 'secondary' : 'primary';
}

function currentState(button) {
  if (button.disabled || button.getAttribute('aria-disabled') === 'true') return 'disabled';
  if (button.dataset.pressed === 'true') return 'pressed';
  if (button.dataset.selected === 'true' || button.getAttribute('aria-pressed') === 'true') return 'selected';
  if (button.matches(':hover')) return 'hover';
  return 'normal';
}

function applyVisual(button) {
  const skin = BTN_ASSETS[getSkin(button)];
  const state = currentState(button);
  const image = skin[state] || skin.normal;
  const textColor = state === 'disabled' ? skin.textDisabled : skin.text;
  button.style.setProperty('--wm-btn-image', `url(${image})`);
  button.style.setProperty('--wm-btn-label-color', textColor);
  button.classList.toggle('is-focused', button.matches(':focus-visible'));
}

function attach(button) {
  if (button.dataset.wmBtnBound === 'true') return;
  button.dataset.wmBtnBound = 'true';

  if (!button.querySelector('.wm-btn__label')) {
    const label = document.createElement('span');
    label.className = 'wm-btn__label';
    label.textContent = button.textContent.trim();
    button.textContent = '';
    button.appendChild(label);
  }

  const refresh = () => applyVisual(button);
  ['mouseenter', 'mouseleave', 'focus', 'blur', 'mouseup', 'keyup'].forEach((type) => button.addEventListener(type, refresh));
  button.addEventListener('mousedown', () => {
    button.dataset.pressed = 'true';
    applyVisual(button);
  });
  button.addEventListener('mouseleave', () => {
    delete button.dataset.pressed;
    applyVisual(button);
  });
  button.addEventListener('mouseup', () => {
    delete button.dataset.pressed;
    applyVisual(button);
  });
  button.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      button.dataset.pressed = 'true';
      applyVisual(button);
    }
  });
  button.addEventListener('keyup', () => {
    delete button.dataset.pressed;
    applyVisual(button);
  });

  applyVisual(button);
}

export function initWorldMapButtons(root = document) {
  root.querySelectorAll('.wm-btn[data-wm-btn-skin]').forEach(attach);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initWorldMapButtons(document));
  } else {
    initWorldMapButtons(document);
  }
}
