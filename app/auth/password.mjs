for(const input of document.querySelectorAll('input[type=password]')) {
  const button=document.createElement('button'); button.type='button'; button.className='button secondary'; button.textContent='Afficher le mot de passe'; button.setAttribute('aria-pressed','false');
  input.after(button);
  button.addEventListener('click',()=>{const show=input.type==='password'; input.type=show?'text':'password'; button.textContent=show?'Masquer le mot de passe':'Afficher le mot de passe'; button.setAttribute('aria-pressed',String(show));});
}
