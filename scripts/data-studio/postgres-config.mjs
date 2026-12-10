import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { lstat } from 'node:fs/promises';
import { distribution, runtimePaths } from './postgres-contract.mjs';
import { prepareClusterCore } from './cluster-core.mjs';
const exec=promisify(execFile);
// Use a clean, non-inheriting DACL for the current Windows identity only.
const aclScript = String.raw`$ErrorActionPreference='Stop'; $p=$env:BB_PRIVATE_DIR; $sid=[System.Security.Principal.WindowsIdentity]::GetCurrent().User; $acl=Get-Acl -LiteralPath $p; if($acl.GetOwner([System.Security.Principal.SecurityIdentifier]) -ne $sid){throw 'owner mismatch'}; $new=New-Object System.Security.AccessControl.DirectorySecurity; $new.SetOwner($sid); $new.SetAccessRuleProtection($true,$false); $rule=New-Object System.Security.AccessControl.FileSystemAccessRule($sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'); $new.AddAccessRule($rule); Set-Acl -LiteralPath $p -AclObject $new; $actual=Get-Acl -LiteralPath $p; if(-not $actual.AreAccessRulesProtected){throw 'ACL not protected'}; foreach($r in $actual.GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier])){if($r.IdentityReference -ne $sid){throw 'unexpected ACL'}}`;
async function protect(path) {
  try { await exec(join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',aclScript],{env:{...process.env,BB_PRIVATE_DIR:path},windowsHide:true,timeout:30000}); }
  catch { throw Error('private directory ACL unavailable'); }
}
export async function prepareCluster() {
  if(process.platform!==distribution.platform||process.arch!==distribution.arch) throw Error('unsupported platform');
  const paths=runtimePaths(), exe=join(paths.bin,'initdb.exe');
  for(const p of [paths.root,paths.binaries,paths.bin]) {const s=await lstat(p); if(!s.isDirectory()||s.isSymbolicLink())throw Error('unsafe binary path');}
  const s=await lstat(exe); if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1)throw Error('unsafe initdb executable');
  return prepareClusterCore(paths.root,distribution,{protect,initialize:async({data,pwfile})=>{
    await exec(exe,['-D',data,'-U','bb_owner','-A','scram-sha-256','-E','UTF8','--pwfile',pwfile],{windowsHide:true,timeout:120000,maxBuffer:1024*1024});
  }});
}
