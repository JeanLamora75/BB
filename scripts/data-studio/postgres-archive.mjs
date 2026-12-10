import { open, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { distribution, runtimePaths } from './postgres-contract.mjs';
import { acquire, extract, safeDir } from './archive-core.mjs';

export async function prepareBinaries({consent=false}={}) {
  if(process.platform!==distribution.platform||process.arch!==distribution.arch)throw Error('unsupported platform');
  const {root}=runtimePaths();await safeDir(root);
  const lock=join(root,'preparation.lock');const handle=await open(lock,'wx',0o600);
  try {await acquire(root,distribution,{consent});return await extract(root,distribution);}
  finally {await handle.close();await unlink(lock);}
}
