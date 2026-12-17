// The existing World document owns its DOM, styles, handlers and rendering.
let active=null;
export function mount({root,signal}){
  if(signal.aborted)return;
  unmount();
  const frame=document.createElement('iframe');
  frame.title='Atlas du Monde — Roughby';
  frame.className='world-frame';
  frame.referrerPolicy='no-referrer';
  // Same origin is required for verified resources and the existing artwork cache.
  frame.setAttribute('sandbox','allow-scripts allow-same-origin');
  frame.src='/app/world/index.html';
  root.classList.add('world-module');
  const dispose=()=>{
    signal.removeEventListener('abort',dispose);
    // The existing atlas releases V3 bitmaps and Legacy artwork on pagehide.
    // Removing the browsing context also destroys its observers and listeners.
    try{
      const win=frame.contentWindow;
      if(win)win.dispatchEvent(new win.Event('pagehide'));
    }catch{}
    frame.remove(); root.classList.remove('world-module');
    if(active===dispose)active=null;
  };
  active=dispose;
  signal.addEventListener('abort',dispose,{once:true});
  root.replaceChildren(frame);
}
export function unmount(){active?.();}
