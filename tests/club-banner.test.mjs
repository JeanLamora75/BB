import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {bannerImage} from '../server/club/artwork.mjs';
import {portraitPythonExecutable} from '../src/portraits/python-runtime.mjs';
const config={shape:'shape-1',motif:'motif-2',emblem:'emblem-3',primary:'#123456',secondary:'#ABCDEF'};
const python=portraitPythonExecutable(fileURLToPath(new URL('../',import.meta.url)));
const hasPython=spawnSync(python,['-V'],{stdio:'ignore'}).status===0;
async function fixture(t,source){
 const projectRoot=await mkdtemp(join(tmpdir(),'BB banner fixture '));
 t.after(()=>rm(projectRoot,{recursive:true,force:true}));
 const folder=join(projectRoot,'scripts','teams','banners');await mkdir(folder,{recursive:true});
 await writeFile(join(folder,'renderer.py'),source);
 return projectRoot;
}
test('isolated Python imports renderer from repository and uses original identity', {skip:!hasPython}, async t=>{
 const projectRoot=await fixture(t,`class BannerRenderer:
 def __init__(self,root): assert root
 def render(self,*args):
  assert args == ('shape-1','motif-2','#123456','#ABCDEF','emblem-3')
  return self
 def save(self,out,format):
  assert format == 'PNG'
  out.write(bytes.fromhex('89504e470d0a1a0a')+b'fixture')
`);
 const warnings=[];const bytes=await bannerImage(config,{projectRoot,python,warn:x=>warnings.push(x)});
 assert.equal(bytes?.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.deepEqual(warnings,[]);
});
test('banner reports safe diagnostics without raw paths and rejects invalid output', {skip:!hasPython},async t=>{
 const warnings=[];const projectRoot=await fixture(t,'import missing_banner_fixture_dependency');
 const render=()=>bannerImage(config,{projectRoot,python,warn:x=>warnings.push(x)});
 assert.equal(await render(),null);assert.deepEqual(warnings,['BANNER_DEPENDENCY_MISSING']);
 await writeFile(join(projectRoot,'scripts','teams','banners','renderer.py'),'class BannerRenderer:\n def __init__(self,root): raise FileNotFoundError("private path")\n');
 assert.equal(await render(),null);assert.equal(warnings.at(-1),'BANNER_ASSET_MISSING');
 await writeFile(join(projectRoot,'scripts','teams','banners','renderer.py'),`class BannerRenderer:
 def __init__(self,root): pass
 def render(self,*args): return self
 def save(self,out,format): out.write(b'not an image')
`);
 assert.equal(await render(),null);assert.equal(warnings.at(-1),'BANNER_INVALID_OUTPUT');
});
test('missing Python and invalid identity fail closed',async t=>{
 const warnings=[];const projectRoot=await fixture(t,'');
 assert.equal(await bannerImage(config,{projectRoot,python:join(projectRoot,'absent.exe'),warn:x=>warnings.push(x)}),null);
 assert.equal(await bannerImage({...config,shape:'../invalid'},{projectRoot,warn:x=>warnings.push(x)}),null);
 assert.deepEqual(warnings,['BANNER_PYTHON_UNAVAILABLE','BANNER_CONFIG_INVALID']);
});
test('portable launcher never provisions or falls back to legacy runtime',async()=>{
 const source=await readFile(new URL('../scripts/bb-portrait-portable.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/\.bb-portrait-runtime|legacyPython/);
 assert.match(source,/const runtime = join\(root, 'python'\)/);
 assert.match(source,/if\(existsSync\(runtime\)\)throw Error/);
});

test('welcome and office use the same banner with an accessible error message',async()=>{
 const {clubBanner}=await import('../app/shared/module-ui.mjs');
 const makeNode=tag=>({tag,children:[],attributes:{},events:{},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},addEventListener(name,fn){this.events[name]=fn;},setAttribute(name,value){this.attributes[name]=value;}});
 const previous=globalThis.document;globalThis.document={createElement:makeNode};
 try{
  const banner=clubBanner(),img=banner.children[0];
  assert.equal(img.src,'/api/club-banner');assert.equal(img.alt,'Bannière du club');
  img.events.error();assert.equal(banner.children[0].attributes.role,'status');assert.match(banner.children[0].textContent,/Bannière momentanément indisponible/);
  for(const name of ['office','onboarding']){
   const source=await readFile(new URL('../app/'+name+'/'+name+'.mjs',import.meta.url),'utf8');
   assert.match(source,/if\(club.banner_config\).*append\(clubBanner\(\)\)/);
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
