import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, writeFile, rename, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {stdin, stdout} from 'node:process';

const root = fileURLToPath(new URL('../', import.meta.url));
const version = '3.12.10';
const packages = [
  ['Pillow','11.3.0'], ['numpy','2.2.6'], ['scipy','1.15.3'], ['jsonschema','4.25.1'],
  ['attrs','25.3.0'], ['referencing','0.36.2'], ['rpds-py','0.27.1'],
  ['jsonschema-specifications','2025.4.1'], ['typing-extensions','4.14.1'], ['psutil','7.0.0']
];
const cache = join(root, '.bb-portrait-runtime');
const runtime = join(cache, 'python-' + version + '-gfx-v2-h04-studio-amd64');
const legacyPython = join(runtime, 'python.exe');
const portablePython = join(root, 'python', 'python.exe');
let python = legacyPython;
const check = "import sys; from PIL import Image; import PIL; assert sys.version_info[:3] == (3,12,10); assert PIL.__version__ == '11.3.0'; Image.new('RGBA',(1,1)).resize((2,2),Image.Resampling.LANCZOS); import numpy, jsonschema, scipy; from scipy import ndimage; assert scipy.__version__ == '1.15.3'; assert ndimage.distance_transform_edt(numpy.array([0,1])).tolist() == [0.0,1.0]; from importlib.metadata import version; assert numpy.__version__ == '2.2.6'; assert version('jsonschema') == '4.25.1'; jsonschema.Draft202012Validator({'type':'integer'}).validate(1); import psutil; assert psutil.__version__ == '7.0.0'";
function run(exe,args,quiet=false,env=process.env) {
  const result=spawnSync(exe,args,{cwd:root,stdio:quiet?'ignore':'inherit',env,windowsHide:true});
  if(result.error) throw result.error;
  if(result.status!==0) throw Error(exe+' : code '+result.status);
}
function ready() {
  for(const candidate of [portablePython,legacyPython]){
    if(!existsSync(candidate))continue;
    try {run(candidate,['-I','-B','-c',check],true);python=candidate;return true;} catch {}
  }
  return false;
}
async function download(url, limit) {
  const u=new URL(url);
  if(u.protocol!=='https:' || !['www.python.org','pypi.org','files.pythonhosted.org'].includes(u.hostname)) throw Error('Source non autorisee');
  const response=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(120000)});
  if(!response.ok) throw Error('Telechargement HTTP '+response.status+' : '+u.hostname);
  const chunks=[]; let size=0;
  for await(const chunk of response.body) {
    size+=chunk.length;
    if(size>limit) throw Error('Telechargement trop volumineux');
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}
async function prepare(allowDownload=false) {
  if(ready()) return;
  if(!allowDownload && !stdin.isTTY) throw Error('Preparation initiale interactive requise');
  console.log('[BB] Le runtime graphique V2 complet est absent. Aucune installation Windows ni modification du PATH.');
  console.log('[BB] Telechargement officiel dans le dossier du projet uniquement. Respecter les restrictions de votre PC.');
  if(!allowDownload){
    const prompt=createInterface({input:stdin,output:stdout});
    let answer;
    try {answer=await prompt.question('Autoriser le telechargement et execution du runtime portable ? [o/N] ');} finally {prompt.close();}
    if(!/^o(ui)?$/i.test(answer.trim())) throw Error('Preparation refusee');
  }
  await mkdir(cache,{recursive:true});
  const stage=await mkdtemp(join(cache,'stage-'));
  try {
    const target=join(stage,'runtime'); await mkdir(target);
    const zip=join(stage,'python.zip');
    console.log('[BB] Telechargement Python portable '+version);
    await writeFile(zip,await download('https://www.python.org/ftp/python/'+version+'/python-'+version+'-embed-amd64.zip',40*1024*1024));
    // Windows built-in ZIP extraction; no installer or elevated privileges.
    run('powershell.exe',['-NoProfile','-NonInteractive','-Command','$ErrorActionPreference = \'Stop\'; Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory($env:BB_ZIP, $env:BB_DEST)'],false,{...process.env,BB_ZIP:zip,BB_DEST:target});
    const embedded=join(target,'python.exe');
    for (const [name, release] of packages) {
      console.log('[BB] Telechargement '+name+' '+release);
      const meta=JSON.parse((await download('https://pypi.org/pypi/'+name+'/'+release+'/json',12*1024*1024)).toString('utf8'));
      const score=f=>{
        const file=f.filename.toLowerCase();
        if(file.endsWith('-cp312-cp312-win_amd64.whl'))return 3;
        const abi=file.match(/-cp3(\d+)-abi3-win_amd64\.whl$/);
        if(abi && Number(abi[1])<=12)return 2;
        if(/-py(?:2\.py)?3-none-any\.whl$/.test(file))return 1;
        return 0;
      };
      const wheel=meta.urls.filter(f=>score(f)>0).sort((a,b)=>score(b)-score(a))[0];
      if(!wheel || !/^[a-f0-9]{64}$/.test(wheel.digests?.sha256??'')) throw Error('Wheel CPython 3.12 x64 introuvable : '+name);
      const bytes=await download(wheel.url,80*1024*1024);
      if(createHash('sha256').update(bytes).digest('hex')!==wheel.digests.sha256) throw Error('SHA-256 incorrect : '+name);
      const archive=join(stage,'package.whl'); await writeFile(archive,bytes);
      run(embedded,['-c','import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); z.extractall(sys.argv[2])',archive,target]);
    }
    // Embedded Python excludes cwd from imports unless explicitly listed.
    // Bind only the absolute repository root, not an arbitrary working directory.
    const pth=join(target,'python312._pth');
    const {appendFile}=await import('node:fs/promises');
    await appendFile(pth,'\n'+root+'\n','utf8');
    run(embedded,['-c',check]);
    // Never replace a runtime that another launch may be using.
    try {await rename(target,runtime);} catch(e) {if(!ready()) throw e;}
  } finally {await rm(stage,{recursive:true,force:true});}
  if(!ready()) throw Error('Runtime portable invalide');
}
try {
  if(process.platform!=='win32' || process.arch!=='x64') throw Error('Ce lanceur portable cible Windows x64.');
  const verify=process.argv.includes('--verify-runtime');
  const studio=process.argv.includes('--studio-runtime');
  await prepare(verify);
  if(studio){run(python,['-B','-c','import sys; sys.path.insert(0,sys.argv[1]); import scripts.portraits.v2.por02.studio_generation; import scripts.portraits.v2.por05_bridge',root]);console.log('[BB] Runtime Data Studio disponible.');}
  const entry="import sys,runpy; root=sys.argv.pop(1); sys.path.insert(0,root); runpy.run_module('scripts.portraits.v2.portrait_lab',run_name='__main__')";
  if(studio){ /* preparation only */ }
  else if(verify){
    const smoke="import sys; sys.path.insert(0,sys.argv[1]); from scripts.portraits.v2.species_catalog import catalog; from scripts.portraits.v2.lab_cache import LabCache, local_session; from pathlib import Path; ctx=local_session(LabCache(Path(sys.argv[1]))); ctx.__enter__(); data=catalog(Path(sys.argv[1])); ctx.__exit__(None,None,None); assert {s['speciesId'] for s in data['species']}=={'human','orc','elf','dwarf'}; print('Portable V2 : 4 catalogues OK')";
    run(python,['-c',smoke,root]);
  }else run(python,['-c',entry,root,'--open']);
} catch(error) {
  console.error('[BB] '+error.message);
  console.error('[BB] Si les logiciels portables ou les telechargements sont interdits, ne pas contourner ces restrictions.');
  process.exitCode=1;
}
