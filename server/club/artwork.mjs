import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {realpath} from 'node:fs/promises';
const root=fileURLToPath(new URL('../../',import.meta.url));
export async function bannerImage(config){
 if(!config||!['shape','motif','emblem'].every(k=>typeof config[k]==='string'&&/^[a-z0-9_-]{1,64}$/i.test(config[k]))||!['primary','secondary'].every(k=>/^#[0-9a-f]{6}$/i.test(config[k])))return null;
 // Existing catalogue and H04 renderer; no synthetic image or shell interpolation.
 const script='import sys,io; from scripts.teams.banners.renderer import BannerRenderer; a=BannerRenderer(sys.argv[1]).render(*sys.argv[2:]); a.save(sys.stdout.buffer,format="PNG")';
 return new Promise(resolve=>{
  const child=spawn(process.env.BB_PORTRAIT_PYTHON||(process.platform==='win32'?'python':'python3'),['-B','-c',script,root,config.shape,config.motif,config.primary,config.secondary,config.emblem],{cwd:root,stdio:['ignore','pipe','ignore'],windowsHide:true});
  let done=false,size=0;const chunks=[];
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};const timer=setTimeout(()=>{child.kill();finish(null);},15000);
  child.on('error',()=>finish(null));child.stdout.on('data',b=>{size+=b.length;if(size>4*1024*1024){child.kill();finish(null);}else chunks.push(b);});child.on('close',code=>finish(code===0&&size>8?Buffer.concat(chunks):null));
 });
}
export async function cachedPortrait(player,proof){
 const [{createStudioPortraitStore},{ensureCache,localAssociationSecret},{assertPrivateDirectory}]=await Promise.all([import('../../src/portraits/studio-portrait-store.mjs'),import('../../src/portraits/por05-runtime.mjs'),import('../../src/portraits/por05-permissions.mjs')]);
 const cacheRoot=process.env.BB_PORTRAIT_CACHE_ROOT||resolve(await realpath(tmpdir()),'bb-por04-runtime');await ensureCache(cacheRoot);
 const secret=process.env.BB_PORTRAIT_ASSOCIATION_SECRET??await localAssociationSecret(cacheRoot);
 const store=await createStudioPortraitStore({cacheRoot,secret,compose:async()=>{throw Error('Read only');},protectDirectory:assertPrivateDirectory});
 try{return await store.verify(player,proof)?(await store.read(player))?.bytes??null:null;}finally{store.close();}
}
