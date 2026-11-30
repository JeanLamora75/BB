import {measureMatch} from '/dist/lab/performance.js';
self.onmessage=async({data})=>{
 const {id,config}=data;
 try{
  const started=performance.now();
  const sample=await measureMatch(config,()=>performance.now());
  self.postMessage({id,status:'success',sample,workerElapsedMs:performance.now()-started,sentAt:performance.timeOrigin+performance.now()});
 }catch(e){self.postMessage({id,status:'failure',error:String(e)});}
};

self.postMessage({type:'ready'});
