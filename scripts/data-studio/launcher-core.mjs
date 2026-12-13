export async function launch(adapter,{resume=false}={}) {
  const progress=adapter.progress??(()=>{});
  progress("Diagnostic local");
  const state = await adapter.inspect();
  if (state.blocked) throw Error(state.code);
  if(resume){
    if(state.binaries!=='present'||state.cluster!=='present')throw Error('existing cluster required');
    if(adapter.cancelled())return 'cancelled';
    const session=await adapter.runtime().resume();
    if(adapter.prepareData && !adapter.cancelled())await adapter.prepareData(session);
    if(!adapter.cancelled())await adapter.wait(session);
    return 'detached';
  }
  if (state.binaries === 'missing') {
    const consent = state.archive === 'missing' ? await adapter.consent() : false;
    if (state.archive === 'missing' && consent !== true) return 'cancelled';
    if (adapter.cancelled()) return 'cancelled';
    progress("Preparation des binaires");
    await adapter.prepareBinaries({consent});
  }
  if (adapter.cancelled()) return 'cancelled';
  progress("Preparation ou verification du cluster");
  await adapter.prepareCluster();
  if (adapter.cancelled()) return 'cancelled';
  const runtime = adapter.runtime();
  progress("Demarrage ou reprise PostgreSQL");
  const session = await runtime.start();
  let primary;
  try {
    if(adapter.prepareData && !adapter.cancelled())await adapter.prepareData(session);
    if(!adapter.cancelled())await adapter.wait(session);
  }catch(e){
    primary=e;
    if(e instanceof Error&&adapter.currentStage)e.bbStage=adapter.currentStage();
    throw e;
  }finally{
    if(session.owned===true){
      progress("Arret PostgreSQL");
      try{await runtime.stop();}
      catch(e){
        if(!primary)throw e;
        // Never replace a schema/startup error with a secondary cleanup error.
        if(primary instanceof Error)primary.bbCleanupError=e;
      }
    }
  }
  return session.owned ? 'stopped' : 'detached';
}
