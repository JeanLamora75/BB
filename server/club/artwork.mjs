import {spawn} from 'node:child_process';
import {portraitPythonExecutable} from '../../src/portraits/python-runtime.mjs';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {realpath} from 'node:fs/promises';
const root=fileURLToPath(new URL('../../',import.meta.url));
const pngSignature=Buffer.from('89504e470d0a1a0a','hex');
// Embedded Python may ignore cwd; explicitly bind the repository like POR02.
const bannerScript=[
 'import sys',
 'sys.path.insert(0,sys.argv[1])',
 'try:',
 ' from scripts.teams.banners.renderer import BannerRenderer',
 'except ImportError:',
 ' sys.exit(21)',
 'try:',
 ' r=BannerRenderer(sys.argv[1])',
 ' a=r.render_emblem(*sys.argv[4:7]) if sys.argv[7]=="emblem" else r.render(*sys.argv[2:7])',
 ' a.save(sys.stdout.buffer,format="PNG")',
 'except FileNotFoundError:',
 ' sys.exit(22)',
 'except Exception:',
 ' sys.exit(23)'
].join('\n');
export async function bannerImage(config,{projectRoot=root,python=portraitPythonExecutable(projectRoot),warn=code=>console.warn('[BB-CLUB] '+code),timeoutMs=15000,emblemOnly=false}={}){
 if(!config||!['shape','motif','emblem'].every(k=>typeof config[k]==='string'&&/^[a-z0-9_-]{1,64}$/i.test(config[k]))||!['primary','secondary'].every(k=>/^#[0-9a-f]{6}$/i.test(config[k]))){warn('BANNER_CONFIG_INVALID');return null;}
 return new Promise(resolve=>{
  const child=spawn(python,['-I','-B','-X','utf8','-c',bannerScript,projectRoot,config.shape,config.motif,config.primary,config.secondary,config.emblem,emblemOnly?'emblem':'banner'],{cwd:projectRoot,stdio:['ignore','pipe','ignore'],windowsHide:true});
  let done=false,size=0;const chunks=[];
  const finish=(value,code)=>{if(done)return;done=true;clearTimeout(timer);if(code)warn(code);resolve(value);};
  const timer=setTimeout(()=>{child.kill();finish(null,'BANNER_TIMEOUT');},timeoutMs);
  child.on('error',()=>finish(null,'BANNER_PYTHON_UNAVAILABLE'));
  child.stdout.on('data',b=>{size+=b.length;if(size>4*1024*1024){child.kill();finish(null,'BANNER_OUTPUT_TOO_LARGE');}else chunks.push(b);});
  child.on('close',code=>{
   if(done)return;
   if(code!==0)return finish(null,({21:'BANNER_DEPENDENCY_MISSING',22:'BANNER_ASSET_MISSING',23:'BANNER_RENDER_FAILED'})[code]??'BANNER_RENDER_FAILED');
   const bytes=Buffer.concat(chunks);
   if(bytes.length<=8||!bytes.subarray(0,8).equals(pngSignature))return finish(null,'BANNER_INVALID_OUTPUT');
   finish(bytes);
  });
 });
}
let portraitStorePromise;
const portraitCacheRoot=async()=>process.env.BB_PORTRAIT_CACHE_ROOT||resolve(await realpath(tmpdir()),'bb-por04-runtime');
let equippedBridgePromise,equippedIdleTimer,equippedPending=0;
const equipmentWarnings=new Set();
async function renderEquippedPortrait(player,profile,context){
 clearTimeout(equippedIdleTimer);equippedPending++;
 try{
  if(!equippedBridgePromise)equippedBridgePromise=(async()=>{
   const {NativeBridge}=await import('../../src/portraits/por05-native.mjs');
   return new NativeBridge({cacheRoot:await portraitCacheRoot(),maxQueue:64,queueMs:60000});
  })().catch(e=>{equippedBridgePromise=null;throw e;});
  const bridge=await equippedBridgePromise;
  const result=await bridge.call({action:'render',request:{config:player.portrait_config,mode:'production',context},profile:profile??{size:512,format:'png',lossless:true}});
  if(result.associated!==true||!Buffer.isBuffer(result.bytes)||!result.bytes.length)throw Error('EQUIPMENT_RENDER_FAILED');
  return result.bytes;
 }finally{
  if(--equippedPending===0){equippedIdleTimer=setTimeout(()=>{const active=equippedBridgePromise;equippedBridgePromise=null;active?.then(bridge=>bridge.close()).catch(()=>{});},30000);equippedIdleTimer.unref();}
 }
}
export function initializePortraitCache(){
 if(!portraitStorePromise)portraitStorePromise=(async()=>{
  const [{createStudioPortraitStore},{ensureCache,localAssociationSecret},{assertPrivateDirectory}]=await Promise.all([import('../../src/portraits/studio-portrait-store.mjs'),import('../../src/portraits/por05-runtime.mjs'),import('../../src/portraits/por05-permissions.mjs')]);
  const cacheRoot=await portraitCacheRoot();
  const secret=process.env.BB_PORTRAIT_ASSOCIATION_SECRET;
  if(secret)await ensureCache(cacheRoot);
  return createStudioPortraitStore({cacheRoot,secret:secret??await localAssociationSecret(cacheRoot),compose:async()=>{throw Error('Read only');},protectDirectory:assertPrivateDirectory});
 })().catch(e=>{portraitStorePromise=null;throw e;});
 return portraitStorePromise;
}
export async function cachedPortrait(player,proof,profile,context){
 const store=await initializePortraitCache();
 const master=await store.readVerified(player,proof);
 return renderPortraitMaster(store,master,player,profile,context);
}
export async function renderPortraitMaster(store,master,player,profile,context){
 if(!master)return null;
 if(context?.position){
  try{return await renderEquippedPortrait(player,profile,context);}
  catch(e){const code=e?.code??'EQUIPMENT_RENDER_FAILED',diagnostic=e?.diagnostic?code+' — '+e.diagnostic:code;if(!equipmentWarnings.has(diagnostic)){equipmentWarnings.add(diagnostic);console.warn('[BB-CLUB] '+diagnostic);}}
 }
 return profile?(await store.variant(master,profile)).bytes:master.bytes;
}
