import { execFile } from 'node:child_process';

// The URL comes from the listening server, never from a hard-coded port or user input.
export function openDataStudioBrowser(url,{execute=execFile}={}){
  const match=typeof url==='string'&&url.match(/^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/$/);
  if(!match||Number(match[1])>65535)return Promise.reject(Error('invalid local Data Studio URL'));
  return new Promise((resolve,reject)=>{
    // Start-Process invokes the registered HTTP handler through Windows ShellExecute.
    // The strict loopback URL allowlist above excludes PowerShell metacharacters.
    const command="$ErrorActionPreference = 'Stop'; Start-Process -FilePath '"+url+"'";
    execute('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,shell:false,timeout:10000},error=>error?reject(error):resolve());
  });
}

export async function runDataStudioSession({start,open=openDataStudioBrowser,wait,log=console.log,warn=console.warn,cancelled=()=>false}){
  const web=await start();
  try{
    log('BB Data Studio : '+web.url);
    if(cancelled())return;
    log('[BB] Ouverture du navigateur Windows (Start-Process)');
    try{await open(web.url);log('[BB] Demande d ouverture transmise a Windows.');}
    catch{warn('[BB] Ouverture automatique impossible. Ouvrir manuellement : '+web.url);}
    if(!cancelled())await wait();
  }finally{await web.close();}
}
