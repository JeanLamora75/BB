// Standalone World Lab test server; never overwrites the shared Simulation Lab server.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {gzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const port=Number(process.argv[2]??3008);
if(!Number.isInteger(port)||port<0||port>65535)throw Error('Port invalide');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  if(p==='/'){res.writeHead(302,{Location:'/lab/world/index.html','Cache-Control':'no-store'}).end();return}
  // D93: only the explicitly selected UI ornament and material PNGs are exposed outside lab/world.
  const uiOrnament=/^\/assets\/world\/ornaments\/(?:BTN01-bouton-action-principal|BTN02-bouton-action-secondaire)(?:-(?:survole|presse|selectionne|desactive|focus-overlay))?\.png$/.test(p);
  const uiPanel=/^\/assets\/world\/ornaments\/(?:PAN01-panneau-destination|PAN02-panneau-contextuel|PAN03-bandeau-titre|PAN04-plaquette-identification)\.png$/.test(p);
  const uiHeader=p==='/assets/world/ornaments/HDR01-RB-atlas-du-monde.png';
  const uiAtlas=/^\/assets\/world\/ornaments\/(?:BTN03-bouton-cartographique(?:-(?:survole|presse|selectionne|desactive|focus-overlay))?|ICO01-(?:aide|bas|droite|gauche|haut|recentrer|zoom-moins|zoom-plus)|ICO02-(?:accessible|verrouille)|FRM01-cadre-carte|LST01-ligne-registre|SEP01-separateur-ornemental)\.png$/.test(p);
  const uiPaper=p==='/assets/world/textures/parchemin-eprouve.png'||p==='/assets/world/textures/MAT06-tissu-eprouve.png';
  if(p.includes('..')||!(uiOrnament||uiPanel||uiHeader||uiAtlas||uiPaper||/^\/(lab|dist)\/world\/[a-zA-Z0-9_./-]+\.(html|css|mjs|js)$/.test(p)||/^\/lab\/world\/assets\/(manifest\.json|(?:maps|markers)\/world-lab-run-v1\/[a-zA-Z0-9_/-]+\.webp)$/.test(p))){res.writeHead(404).end();return}
  const file=resolve(root,'.'+p);
  if(!file.startsWith(resolve(root)+sep)){res.writeHead(404).end();return}
  let bytes=await readFile(file);const compressed=!['.webp','.png'].includes(extname(file))&&/\bgzip\b/.test(req.headers['accept-encoding']??'');
  if(compressed)bytes=gzipSync(bytes);
  res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':bytes.length,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store',...(compressed?{'Content-Encoding':'gzip','Vary':'Accept-Encoding'}:{})});
  res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404).end()}
});
server.on('error',e=>{console.error('World Lab : '+e.message);process.exitCode=1});
server.listen(port,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port;console.log('BB Lab : '+url);
 if(process.argv.includes('--open')){
  const entry=url+'/lab/world/index.html';
  if(process.platform!=='win32'){console.log('Ouvrir '+entry);return}
  const child=spawn('rundll32.exe',['url.dll,FileProtocolHandler',entry],{stdio:'ignore',windowsHide:true});
  child.on('error',()=>console.error('Ouvrir '+entry));child.unref();
 }
});
