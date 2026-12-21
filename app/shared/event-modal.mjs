// Generic immersive event presentation. No business resolution or persistence.
export function createEventModal({onAction}={}){
 if(typeof onAction!=='function')throw new TypeError('Event action handler required');
 const dialog=document.createElement('dialog');
 dialog.className='event-modal';
 dialog.setAttribute('aria-labelledby','event-modal-title');
 const title=document.createElement('h2');title.id='event-modal-title';title.tabIndex=-1;
 const banner=document.createElement('div');banner.className='event-modal-banner';banner.setAttribute('aria-hidden','true');
 const narrative=document.createElement('section');narrative.className='event-modal-narrative';
 const actions=document.createElement('section');actions.className='event-modal-actions';actions.setAttribute('aria-label','Actions');
 const status=document.createElement('p');status.className='event-modal-status';status.setAttribute('role','status');
 narrative.append(title);actions.append(status);dialog.append(banner,narrative,actions);
 dialog.addEventListener('cancel',event=>event.preventDefault());
 let previousFocus=null;
 return {
  element:dialog,banner,narrative,actions,title,status,
  open(){
   if(dialog.open)return;
   previousFocus=document.activeElement;
   if(!dialog.isConnected)document.body.append(dialog);
   dialog.showModal();title.focus();
  },
  async dispatch(action){return onAction(action);},
  closeAfterCompletion(completed){
   if(completed!==true)return false;
   dialog.close();dialog.remove();
   if(previousFocus?.isConnected)previousFocus.focus();
   return true;
  }
 };
}
