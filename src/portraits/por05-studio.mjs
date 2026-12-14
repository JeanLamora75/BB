import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {getPlayer} from '../data-studio/services/players.mjs';
import {PortraitResolver} from './por05-resolver.mjs';
import {portraitHandler} from './por05-http.mjs';
import {NativeBridge,nativeDependencies} from './por05-native.mjs';
import {prepareNeutral} from './por05-images.mjs';

export async function createStudioPortraitService({db,matches,cacheRoot=process.env.BB_PORTRAIT_CACHE_ROOT||resolve(tmpdir(),'bb-por04-runtime')}){
 const bridge=new NativeBridge({cacheRoot});
 const neutral=await prepareNeutral();
 const dependencies=nativeDependencies({bridge,customRoot:fileURLToPath(new URL('../../assets/portraits/',import.meta.url)),contextFor:async()=>({})});
 const resolver=new PortraitResolver({...dependencies,neutral,
  authenticate:async r=>matches(r.request?.headers['x-bb-token'])?'studio-admin':null,
  // Data Studio is a local administrative session with access to all players.
  // Game visibility requires a separate authoritative adapter, never this one.
  authorize:async identity=>identity==='studio-admin'?'allow':'deny',
  snapshot:async id=>{try{return await getPlayer(db,id);}catch(e){if(e.status===404)return null;throw e;}}
 });
 return {handle:portraitHandler(resolver),close:()=>bridge.close()};
}
