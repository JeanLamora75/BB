// One process owns the local PostgreSQL lifecycle and the HTTP server.
// The existing runtime is the sole authority for PID recovery and ownership.
export async function runApplicationSession({signal,runtime,serve,close,cleanupError=()=>{}}){
  let session,primary;
  try {
    if(signal.aborted)return;
    if(runtime)session=await runtime.start();
    if(!signal.aborted)await serve();
  } catch(error){primary=error;throw error;}
  finally{
    let failure;
    try{await close();}catch(error){failure=error;cleanupError('Fermeture HTTP / connexions SQL',error);}
    // Never stop PostgreSQL while the application still has an unconfirmed cleanup.
    if(!failure&&session?.owned===true){
      try{await runtime.stop();}catch(error){failure=error;cleanupError('Arret PostgreSQL',error);}
    }
    if(failure&&!primary)throw failure;
  }
}

// Register the abort/error/close handlers before listening to avoid races.
export function serveUntilStopped(server,{port,signal,onReady=()=>{}}){
  if(signal.aborted)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    let listening=false;
    const finish=error=>{
      signal.removeEventListener('abort',abort);
      server.off('error',finish);
      server.off('close',closed);
      if(error)reject(error);else resolve();
    };
    const abort=()=>{if(listening)finish();};
    const closed=()=>finish();
    signal.addEventListener('abort',abort,{once:true});
    server.on('error',finish);
    server.once('close',closed);
    try{
      server.listen(port,'127.0.0.1',()=>{
        listening=true;
        if(signal.aborted){finish();return;}
        try{onReady(server.address());}catch(error){finish(error);}
      });
    }catch(error){finish(error);}
  });
}

export async function closeHttp(server){
  if(server?.listening)await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
}

// Do not print arbitrary exception messages, stack traces, SQL or connection URLs.
const known=new Set([
  'Configuration PostgreSQL APP03 manquante','Connexion APP03 non autorisée',
  'Identité PostgreSQL APP03 incompatible','Isolation PostgreSQL APP03 insuffisante','Privilèges APP03 excessifs',
  'Transport non autorisé','Transport invalide','BB-DB: identifiants invalides',
  'BB-DB: repertoire identifiants invalide','BB-DB: fichier identifiants invalide',
  'uncertain status','port unavailable','existing instance not running','unsupported platform',
  'unsafe runtime directory','unsafe runtime file','unsafe PID file','PID file changed',
  'residual PID identity mismatch','residual PID safety checks failed','residual PID changed',
  'local cluster identity changed','recovery unconfirmed','startup unconfirmed',
  'pg_ctl operation failed or timed out','pg_ctl execution failed','authenticated identity probe failed',
  'server identity mismatch','local postmaster identity mismatch','postmaster identity changed',
  'stop unconfirmed','ownership changed','instance not owned','interrupted preparation',
  'cluster system identifier unavailable','invalid cluster manifest','local cluster identity mismatch',
  'unsafe directory','unsafe file','unsafe binary path','unsafe initdb executable',
  'invalid cluster manifest','invalid credentials','cluster identity or version mismatch',
  'interrupted preparation: manual diagnosis required','incomplete cluster: manual diagnosis required',
  'existing cluster required','BB-PG-012 : permissions du cluster existant non conformes ou non verifiables'
]);
export function safeDiagnostic(error){
  const values=[];
  if(known.has(error?.message))values.push(error.message);
  for(const code of [error?.bbDiagnostic,error?.code])if(typeof code==='string'&&/^[A-Z0-9_]{3,70}$/.test(code))values.push(code);
  if(Number.isInteger(error?.exitCode))values.push('Code retour PostgreSQL '+error.exitCode);
  return [...new Set(values)].join(' ; ')||'Cause non classifiee';
}
