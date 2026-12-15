import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {lstat,realpath} from 'node:fs/promises';
import {aclScript} from '../../scripts/data-studio/postgres-config.mjs';
const exec=promisify(execFile);
// Reuse BB's native Windows DACL policy, not the PostgreSQL-specific file list.
const directoryScript=aclScript.split("if($env:BB_ACL_MODE -eq 'verify'){\n  foreach")[0];
const fileScript=directoryScript.slice(0,directoryScript.indexOf('$acl=Get-Acl -LiteralPath $p'))+String.raw`
if(-not (Test-PrivateAcl (Get-Acl -LiteralPath $p) $false)){throw 'file ACL not private'}
`;
async function windows(path,script,mode){
 const env={...process.env,BB_PRIVATE_DIR:path,BB_ACL_MODE:mode};
 // Windows PowerShell 5.1 must not inherit PowerShell 7 module search paths.
 for(const key of Object.keys(env))if(key.toLowerCase()==='psmodulepath')delete env[key];
 env.PSModulePath=join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','Modules');
 await exec(join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{env,windowsHide:true,timeout:30000,maxBuffer:16384});
}
export async function assertPrivateDirectory(path,{fresh=false}={}){
 const s=await lstat(path);
 if(!s.isDirectory()||s.isSymbolicLink()||await realpath(path)!==path)throw Error('unsafe portrait directory');
 if(process.platform==='win32')await windows(path,directoryScript,fresh?'create':'verify');
 else if((s.mode&0o777)!==0o700||s.uid!==process.getuid())throw Error('unsafe portrait directory permissions');
}
export async function assertPrivateFile(path){
 const s=await lstat(path);
 if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||await realpath(path)!==path)throw Error('unsafe portrait private file');
 if(process.platform==='win32')await windows(path,fileScript,'verify');
 else if((s.mode&0o777)!==0o600||s.uid!==process.getuid())throw Error('unsafe portrait file permissions');
}
