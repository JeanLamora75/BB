import {cp,mkdir} from 'node:fs/promises';
const src=new URL('../../../src/world/presentation/',import.meta.url);
const dst=new URL('../../../dist/world/presentation/',import.meta.url);
await mkdir(dst,{recursive:true});
await cp(src,dst,{recursive:true});
