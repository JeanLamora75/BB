const identityFields=['id','systemId','data','host','port','major'];
function verified(expected,actual){
  if(!actual||identityFields.some(k=>actual[k]!==expected[k])||!Number.isSafeInteger(actual.pid)||actual.pid<=0||typeof actual.started!=='string'||!actual.started)throw Error('server identity mismatch');
  return Object.freeze({...actual});
}
function same(a,b){return a&&b&&[...identityFields,'pid','started'].every(k=>a[k]===b[k]);}
export function createLifecycle(adapter,progress=()=>{}){
  let owned=null;
  async function status(expected,allowResidue=false){const s=await adapter.status(expected);if(s!=='running'&&s!=='stopped'&&!(allowResidue&&s==='pid-residue'))throw Error('uncertain status');return s;}
  return Object.freeze({
    start:()=>adapter.locked(async()=>{
      progress("Identite locale du cluster");
      const expected=await adapter.inspect();
      progress('Etat du serveur');
      const initial=await status(expected,true);
      if(initial==='running'){
        progress('Verification SQL de l instance existante');
        const actual=verified(expected,await adapter.probe(expected));
        if(!same(owned,actual))owned=null;
        return {owned:!!owned,id:expected.id};
      }
      owned=null;
      if(initial==='pid-residue'){
        progress('Verification du fichier PID residuel');
        if(typeof adapter.recoverResidue!=='function')throw Error('uncertain status');
        await adapter.recoverResidue(expected);
        if(await status(expected)!=='stopped')throw Error('recovery unconfirmed');
        progress('Fichier PID residuel archive');
      }
      if(!await adapter.portFree(expected))throw Error('port unavailable');
      progress('Demarrage PostgreSQL');
      await adapter.start(expected);
      if(await status(expected)!=='running')throw Error('startup unconfirmed');
      progress('Verification SQL du serveur');
      owned=verified(expected,await adapter.probe(expected));
      return {owned:true,id:expected.id};
    }),
    resume:()=>adapter.locked(async()=>{
      progress('Identite locale du cluster');
      const expected=await adapter.inspect();
      if(await status(expected)!=='running')throw Error('existing instance not running');
      progress('Verification SQL de l instance existante');
      verified(expected,await adapter.probe(expected));
      return {owned:false,id:expected.id};
    }),
    stop:()=>adapter.locked(async()=>{
      if(!owned)throw Error('instance not owned');
      const expected=await adapter.inspect();
      if(identityFields.some(k=>expected[k]!==owned[k]))throw Error('local cluster identity changed');
      if(await status(expected)==='stopped'){owned=null;return false;}
      const actual=verified(expected,await adapter.probe(expected));
      if(!same(owned,actual)){owned=null;throw Error('ownership changed');}
      await adapter.stop(expected,actual);
      if(await status(expected)!=='stopped')throw Error('stop unconfirmed');
      owned=null;return true;
    })
  });
}
