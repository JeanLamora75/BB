// Standalone World server; the shared Simulation Lab server is unchanged.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {gzipSync} from 'node:zlib';
import {readFile,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {validateManifest,MANIFEST_SHA} from '../../../dist/world/presentation/v3-tile-loader.mjs';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const port=Number(process.argv.slice(2).find(arg=>!arg.startsWith('--'))??3008);
const lab=process.argv.includes('--lab');
if(!Number.isInteger(port)||port<0||port>65535)throw Error('Port invalide');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const v3Root=resolve(root,'assets/world/cartography/runtime/v3/qualified-c05');
const v3Prefix='/app/world/assets/v3/';
const sha256=b=>createHash('sha256').update(b).digest('hex');
async function v3Asset(p){
  const name=p.slice(v3Prefix.length),manifestPath=resolve(v3Root,'v3-experimental.json');
  if(await realpath(v3Root)!==v3Root||await realpath(manifestPath)!==manifestPath)throw Error('V3 path');
  const raw=await readFile(manifestPath);
  if(sha256(raw)!==MANIFEST_SHA)throw Error('V3 manifest integrity');
  const manifest=validateManifest(JSON.parse(raw));
  if(name==='v3-experimental.json')return {bytes:raw,type:mime['.json']};
  const tile=manifest.zoomLevels.flatMap(z=>Object.values(z.layers).flatMap(l=>l.tiles)).find(t=>'tiles/'+t.path===name);
  if(!tile)throw Error('V3 path');
  const file=resolve(v3Root,name);
  if(!file.startsWith(v3Root+sep)||await realpath(file)!==file)throw Error('V3 path');
  const bytes=await readFile(file);
  if(bytes.length!==tile.bytes||sha256(bytes)!==tile.sha256)throw Error('V3 tile integrity');
  return {bytes,type:mime['.png']};
}
const server=createServer(async(req,res)=>{
 try{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}
  const rawPath=req.url.split('?')[0];
  if (/%|\\|(?:^|\/)\.{1,2}(?:\/|$)/.test(rawPath)) {res.writeHead(404).end();return}
  const requested=new URL(req.url,'http://127.0.0.1').pathname;
  // Retain legacy asset URLs for historical diagnostics without exposing new directories.
  const p=requested.startsWith('/lab/world/assets/')?requested.replace('/lab/world/assets/','/app/world/assets/'):requested;
  if(p.startsWith(v3Prefix)){
    const {bytes,type}=await v3Asset(p);
    res.writeHead(200,{'Content-Type':type,'Content-Length':bytes.length,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:bytes);return;
  }
  if(p==='/'||p==='/app/world/'||p==='/lab/world/'){res.writeHead(302,{Location:(p==='/lab/world/'||(p==='/'&&lab))?'/lab/world/index.html':'/app/world/index.html','Cache-Control':'no-store'}).end();return}
  const officialUI=/^\/app\/world\/(?:index\.html|app\.mjs|travel-modal\.mjs|wm-da05-header\.mjs|styles\/(?:style|wm-da04-(?:runtime|panels|theme)|wm-da05-(?:world|assembly|finish|polish))\.css)$/.test(p);
  // D93: only the explicitly selected UI ornament and material PNGs are exposed outside lab/world.
  const uiOrnament=/^\/assets\/world\/ornaments\/(?:BTN01-bouton-action-principal|BTN02-bouton-action-secondaire)(?:-(?:survole|presse|selectionne|desactive|focus-overlay))?\.png$/.test(p);
  const uiPanel=/^\/assets\/world\/ornaments\/(?:PAN01-panneau-destination|PAN02-panneau-contextuel|PAN03-bandeau-titre|PAN04-plaquette-identification)\.png$/.test(p);
  const uiHeader=p==='/assets/world/ornaments/HDR01-RB-atlas-du-monde.png';
  const uiAtlas=/^\/assets\/world\/ornaments\/(?:BTN03-bouton-cartographique(?:-(?:survole|presse|selectionne|desactive|focus-overlay))?|ICO01-(?:aide|bas|droite|gauche|haut|recentrer|zoom-moins|zoom-plus)|ICO02-(?:accessible|verrouille)|FRM01-cadre-carte|LST01-ligne-registre|SEP01-separateur-ornemental)\.png$/.test(p);
  const uiPaper=p==='/assets/world/textures/parchemin-eprouve.png'||p==='/assets/world/textures/MAT06-tissu-eprouve.png';
  const worldData=/^\/data\/world\/(?:geography\/pilot\.mjs|networks\/legacy\/R\d{2}(?:-R\d{2}|-maritime)?\.mjs)$/.test(p);
  const qualificationData=p==='/data/world/networks/candidates/T2/travel-candidate.json'||p==='/data/world/networks/candidates/T2/T2-vue-active.json';
  if(p.includes('..')||!(officialUI||worldData||qualificationData||uiOrnament||uiPanel||uiHeader||uiAtlas||uiPaper||/^\/(lab|dist)\/world\/[a-zA-Z0-9_./-]+\.(html|css|mjs|js)$/.test(p)||/^\/app\/world\/assets\/(manifest\.json|(?:maps|markers)\/world-lab-run-v1\/[a-zA-Z0-9_/-]+\.webp)$/.test(p))){res.writeHead(404).end();return}
  const mapped=p==='/app/world/assets/manifest.json'?'/assets/world/cartography/manifests/legacy.json':p.startsWith('/app/world/assets/maps/')?p.replace('/app/world/assets/maps/','/assets/world/cartography/runtime/legacy/maps/'):p.startsWith('/app/world/assets/markers/')?p.replace('/app/world/assets/markers/','/assets/world/cartography/runtime/shared/markers/'):p;
  const file=resolve(root,'.'+mapped);
  if(!file.startsWith(resolve(root)+sep)){res.writeHead(404).end();return}
  let bytes=await readFile(file);const compressed=!['.webp','.png'].includes(extname(file))&&/\bgzip\b/.test(req.headers['accept-encoding']??'');
  if(compressed)bytes=gzipSync(bytes);
  res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':bytes.length,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store',...(compressed?{'Content-Encoding':'gzip','Vary':'Accept-Encoding'}:{})});
  res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404).end()}
});
server.on('error',e=>{console.error('World : '+e.message);process.exitCode=1});
server.listen(port,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port;console.log('BB World : '+url);
 if(process.argv.includes('--open')){
  const entry=url+(lab?'/lab/world/index.html':'/app/world/index.html');
  if(process.platform!=='win32'){console.log('Ouvrir '+entry);return}
  const child=spawn('rundll32.exe',['url.dll,FileProtocolHandler',entry],{stdio:'ignore',windowsHide:true});
  child.on('error',()=>console.error('Ouvrir '+entry));child.unref();
 }
});
