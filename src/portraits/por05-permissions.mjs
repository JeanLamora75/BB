import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {lstat,realpath} from 'node:fs/promises';
import {aclScript} from '../../scripts/data-studio/postgres-config.mjs';
const exec=promisify(execFile);
// Reuse BB's native Windows DACL policy, not the PostgreSQL-specific file list.
const directoryScript=aclScript.split("if($env:BB_ACL_MODE -eq 'verify'){\n  foreach")[0].replace(
 "if($acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){throw 'owner mismatch'}",
 String.raw`
  $owner=$acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value
  $tokenOwner=[System.Security.Principal.WindowsIdentity]::GetCurrent().Owner.Value
  # Only an exclusively created, empty directory may be provisioned.
  if($env:BB_ACL_MODE -ne 'create'){throw 'owner mismatch'}
  $item=Get-Item -LiteralPath $p -Force
  if(($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -or -not $item.PSIsContainer){throw 'unsafe directory'}
  if(@(Get-ChildItem -LiteralPath $p -Force).Count -ne 0){throw 'new directory not empty'}
  if($owner -ne $sid.Value -and $owner -ne $tokenOwner){throw 'owner mismatch'}
  [Console]::WriteLine(('POR05 owner initial={0}; tokenOwner={1}; expected={2}' -f $owner,$tokenOwner,$sid.Value))
 `);

const fileScript=directoryScript.slice(0,directoryScript.indexOf('$acl=Get-Acl -LiteralPath $p'))+String.raw`
$acl=Get-Acl -LiteralPath $p
if(-not (Test-PrivateAcl $acl $false)){
 if($env:BB_ACL_MODE -ne 'create'){throw 'file ACL not private'}
 $item=Get-Item -LiteralPath $p -Force
 if($item.PSIsContainer -or ($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint)){throw 'unsafe file'}
 $owner=$acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value
 $tokenOwner=[System.Security.Principal.WindowsIdentity]::GetCurrent().Owner.Value
 if($owner -ne $sid.Value -and $owner -ne $tokenOwner){throw 'file owner mismatch'}
 $new=[System.Security.AccessControl.FileSecurity]::new()
 $new.SetOwner($sid)
 $new.SetAccessRuleProtection($true,$false)
 $rule=[System.Security.AccessControl.FileSystemAccessRule]::new($sid,[System.Security.AccessControl.FileSystemRights]::FullControl,[System.Security.AccessControl.AccessControlType]::Allow)
 $new.AddAccessRule($rule)
 Set-Acl -LiteralPath $p -AclObject $new
 if(-not (Test-PrivateAcl (Get-Acl -LiteralPath $p) $false)){throw 'file ACL not private'}
}
`;
async function windows(path,script,mode){
 const env={...process.env,BB_PRIVATE_DIR:path,BB_ACL_MODE:mode};
 // Windows PowerShell 5.1 must not inherit PowerShell 7 module search paths.
 for(const key of Object.keys(env))if(key.toLowerCase()==='psmodulepath')delete env[key];
 env.PSModulePath=join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','Modules');
 const {stdout}=await exec(join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{env,windowsHide:true,timeout:30000,maxBuffer:16384});
 return stdout.trim();
}
export async function assertPrivateDirectory(path,{fresh=false}={}){
 const s=await lstat(path);
 if(!s.isDirectory()||s.isSymbolicLink()||await realpath(path)!==path)throw Error('unsafe portrait directory');
 if(process.platform==='win32')return windows(path,directoryScript,fresh?'create':'verify');
 else if((s.mode&0o777)!==0o700||s.uid!==process.getuid())throw Error('unsafe portrait directory permissions');
}
export async function assertPrivateFile(path,{fresh=false}={}){
 const s=await lstat(path);
 if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||await realpath(path)!==path)throw Error('unsafe portrait private file');
 if(process.platform==='win32')await windows(path,fileScript,fresh?'create':'verify');
 else if((s.mode&0o777)!==0o600||s.uid!==process.getuid())throw Error('unsafe portrait file permissions');
}
