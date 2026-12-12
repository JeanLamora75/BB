import { execFile } from 'node:child_process';

// The URL comes from the listening server, never from a hard-coded port or user input.
export function openDataStudioBrowser(url,{execute=execFile}={}){
  const match=typeof url==='string'&&url.match(/^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/$/);
  if(!match||Number(match[1])>65535)return Promise.reject(Error('invalid local Data Studio URL'));
  return new Promise((resolve,reject)=>{
    execute('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,shell:false,timeout:5000},error=>error?reject(error):resolve());
  });
}

export async function runDataStudioSession({start,open=openDataStudioBrowser,wait,log=console.log,warn=console.warn,cancelled=()=>false}){
  const web=await start();
  try{
    log('BB Data Studio : '+web.url);
    if(cancelled())return;
    try{await open(web.url);}
    catch{warn('[BB] Ouverture automatique impossible. Ouvrir manuellement : '+web.url);}
    if(!cancelled())await wait();
  }finally{await web.close();}
}
