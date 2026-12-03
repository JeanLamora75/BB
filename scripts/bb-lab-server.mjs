import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const port=Number(process.argv[2]??3007);
if(!Number.isInteger(port)||port<0||port>65535)throw Error('Port invalide');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8'};
const server=createServer(async(req,res)=>{
 try{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
  let p=new URL(req.url,'http://127.0.0.1').pathname;
  if(p==='/')p='/lab/index.html';
  if(!/^\/(lab|dist)\/[a-zA-Z0-9_./-]+\.(html|css|mjs|js)$/.test(p)||p.includes('..')){res.writeHead(404).end();return;}
  const file=resolve(root,'.'+p);
  if(!file.startsWith(resolve(root)+sep)){res.writeHead(404).end();return;}
  const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-store',...(p==='/lab/sw.js'?{'Service-Worker-Allowed':'/'}:{})});res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404).end();}
});
server.on('error',e=>{console.error('Serveur BB : '+e.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port;
 console.log('BB Lab : '+url);
 if(process.argv.includes('--open')){
  if(process.platform!=='win32'){console.log('Ouvrir '+url);return;}
  const child=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore',windowsHide:true});
  child.on('error',e=>console.error('Ouverture automatique impossible : '+e.message+' ; ouvrir '+url));
  child.unref();
 }
});
