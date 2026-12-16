import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { lstat, realpath } from 'node:fs/promises';
import { distribution, runtimePaths } from './postgres-contract.mjs';
import { prepareClusterCore } from './cluster-core.mjs';
const exec=promisify(execFile);
// Use a clean, non-inheriting DACL for the current Windows identity only.
export const aclScript = String.raw`$ErrorActionPreference='Stop'
$p=$env:BB_PRIVATE_DIR
$sid=[System.Security.Principal.WindowsIdentity]::GetCurrent().User
function Test-PrivateAcl($acl,$directory) {
  if($acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){return $false}
  if($directory -and -not $acl.AreAccessRulesProtected){return $false}
  $full=[System.Security.AccessControl.FileSystemRights]::FullControl
  $inherit=[System.Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit'
  $ok=$false
  foreach($r in $acl.GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier])){
    if($r.IdentityReference.Value -ne $sid.Value){return $false}
    if($r.AccessControlType -ne [System.Security.AccessControl.AccessControlType]::Allow){return $false}
    if(($r.FileSystemRights -band $full) -eq $full -and $r.PropagationFlags -eq [System.Security.AccessControl.PropagationFlags]::None -and (-not $directory -or ($r.InheritanceFlags -band $inherit) -eq $inherit)){$ok=$true}
  }
  return $ok
}
$acl=Get-Acl -LiteralPath $p
if(-not (Test-PrivateAcl $acl $true)){
  if($env:BB_ACL_MODE -eq 'verify'){throw 'existing directory ACL not private'}
  if($acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){throw 'owner mismatch'}
  $new=[System.Security.AccessControl.DirectorySecurity]::new()
  $new.SetOwner($sid)
  $new.SetAccessRuleProtection($true,$false)
  $rule=[System.Security.AccessControl.FileSystemAccessRule]::new($sid,[System.Security.AccessControl.FileSystemRights]::FullControl,[System.Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit',[System.Security.AccessControl.PropagationFlags]::None,[System.Security.AccessControl.AccessControlType]::Allow)
  $new.AddAccessRule($rule)
  Set-Acl -LiteralPath $p -AclObject $new
  if(-not (Test-PrivateAcl (Get-Acl -LiteralPath $p) $true)){throw 'directory ACL not private'}
}
if($env:BB_ACL_MODE -eq 'verify'){
  foreach($name in @('credentials.json','runtime.json')){
    $f=Join-Path $p $name
    if(-not (Test-PrivateAcl (Get-Acl -LiteralPath $f) $false)){throw 'existing file ACL not private'}
  }
}
`;
// The POR05 Windows policy already qualifies the default token owner on fresh empty directories.
// Keep the original shared script intact for existing POR05 consumers.
const clusterAclScript=aclScript.replace(
 "if($acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){throw 'owner mismatch'}",
 String.raw`
  $owner=$acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value
  $tokenOwner=[System.Security.Principal.WindowsIdentity]::GetCurrent().Owner.Value
  $item=Get-Item -LiteralPath $p -Force
  if(($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -or -not $item.PSIsContainer){throw 'unsafe directory'}
  if(@(Get-ChildItem -LiteralPath $p -Force).Count -ne 0){throw 'new directory not empty'}
  if($owner -ne $sid.Value -and $owner -ne $tokenOwner){throw 'owner mismatch'}
 `);
async function protect(path,mode='create') {
  const env={...process.env,BB_PRIVATE_DIR:path,BB_ACL_MODE:mode};
  for(const key of Object.keys(env))if(key.toLowerCase()==='psmodulepath')delete env[key];
  env.PSModulePath=join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','Modules');
  try { await exec(join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',clusterAclScript],{env,windowsHide:true,timeout:30000}); }
  catch(e) { const cause=['owner mismatch','unsafe directory','new directory not empty','directory ACL not private','existing directory ACL not private','existing file ACL not private'].find(x=>String(e.stderr??'').includes(x)); if(cause)console.error('[BB-PG-012] '+cause); throw Error(mode==='verify'?'BB-PG-012 : permissions du cluster existant non conformes ou non verifiables':'BB-PG-012 : protection du nouveau repertoire impossible'); }
}
export async function prepareCluster({verifyOnly=false}={}) {
  if(process.platform!==distribution.platform||process.arch!==distribution.arch) throw Error('unsupported platform');
  const paths=runtimePaths(), exe=join(paths.bin,'initdb.exe');
  for(const p of [paths.root,paths.binaries,paths.bin]) {const s=await lstat(p); if(!s.isDirectory()||s.isSymbolicLink())throw Error('unsafe binary path');}
  const s=await lstat(exe); if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1)throw Error('unsafe initdb executable');
  return prepareClusterCore(paths.root,distribution,{protect,verifyOnly,protectFile:async path=>{
    const {assertPrivateFile}=await import('../../src/portraits/por05-permissions.mjs');
    const resolved=await realpath(path);
    if(resolved.toLowerCase()!==path.toLowerCase())throw Error('unsafe file');
    await assertPrivateFile(resolved,{fresh:true});
  },initialize:async({data,pwfile})=>{
    await exec(exe,['-D',data,'-U','bb_owner','-A','scram-sha-256','-E','UTF8','--pwfile',pwfile],{windowsHide:true,timeout:120000,maxBuffer:1024*1024});
  }});
}
