import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {performance} from 'node:perf_hooks';
import {randomUUID} from 'node:crypto';

const failure=(code,id)=>({ok:false,id,diagnostics:[{code}]});
export class CompositionService {
  constructor({root=process.cwd(),python='python',workers=2,maxQueue=64,timeoutMs=30000,maxRetries=1}={}){
    if(![1,2,4].includes(workers)||!Number.isInteger(maxQueue)||maxQueue<1||
       !Number.isInteger(timeoutMs)||timeoutMs<100||!Number.isInteger(maxRetries)||maxRetries<0||maxRetries>2) throw Error('INVALID_POOL_OPTIONS');
    Object.assign(this,{root,python,maxQueue,timeoutMs,maxRetries,queue:[],slots:[],closed:false,burst:0});
    for(let i=0;i<workers;i++)this.slots.push({child:null,job:null});
  }
  submit(request,{priority='interactive'}={}){
    const id=request?.id??randomUUID();
    if(this.closed)return Promise.resolve(failure('SERVICE_CLOSED',id));
    if(!['interactive','anticipated'].includes(priority))return Promise.resolve(failure('INVALID_PRIORITY',id));
    if(this.queue.length>=this.maxQueue)return Promise.resolve(failure('QUEUE_FULL',id));
    return new Promise(resolve=>{
      let payload;
      try{payload=JSON.parse(JSON.stringify({...request,id}));}catch{return resolve(failure('INVALID_REQUEST',id));}
      const job={payload,priority,resolve,queued:performance.now(),attempt:0};
      job.deadline=setTimeout(()=>this.expire(job),this.timeoutMs);
      this.queue.push(job);this.dispatch();
    });
  }
  finish(job,result){clearTimeout(job.deadline);job.resolve(result);}
  expire(job){
    const index=this.queue.indexOf(job);
    if(index>=0){this.queue.splice(index,1);this.finish(job,failure('DEADLINE_EXCEEDED',job.payload.id));return;}
    const slot=this.slots.find(s=>s.job===job);
    if(slot){slot.job=null;this.stop(slot);this.finish(job,failure('DEADLINE_EXCEEDED',job.payload.id));this.dispatch();}
  }
  stop(slot){
    const child=slot.child;slot.child=null;
    if(child){child.stdin.destroy();child.kill();}
  }
  launch(slot){
    const child=spawn(this.python,['-u','-m','scripts.portraits.v2.por03.worker'],{cwd:this.root,stdio:['pipe','pipe','pipe'],windowsHide:true});
    slot.child=child;
    child.stderr.resume();
    const lines=createInterface({input:child.stdout});
    lines.on('line',line=>{
      if(slot.child!==child||!slot.job)return;
      const job=slot.job;
      let result;
      try{
        result=JSON.parse(line);
        if(result.id!==job.payload.id||typeof result.ok!=='boolean'||(result.ok&&(!result.png||!result.metrics)))throw Error();
      }catch{this.broken(slot,child);return;}
      slot.job=null;
      result.metrics={...result.metrics,waitMs:job.waitMs,attempts:job.attempt};
      this.finish(job,result);this.dispatch();
    });
    child.on('error',()=>this.broken(slot,child));
    child.on('exit',()=>this.broken(slot,child));
    child.stdin.on('error',()=>this.broken(slot,child));
  }
  broken(slot,child){
    if(slot.child!==child)return;
    const job=slot.job;slot.job=null;this.stop(slot);
    if(job){
      if(!this.closed&&job.attempt<=this.maxRetries&&this.queue.length<this.maxQueue)this.queue.unshift(job);
      else this.finish(job,failure('WORKER_EXIT',job.payload.id));
    }
    this.dispatch();
  }
  dispatch(){
    if(this.closed)return;
    for(const slot of this.slots){
      if(slot.job||!this.queue.length)continue;
      const interactive=this.queue.findIndex(j=>j.priority==='interactive');
      const anticipated=this.queue.findIndex(j=>j.priority==='anticipated');
      const index=anticipated>=0&&(interactive<0||this.burst>=8)?anticipated:interactive;
      const job=this.queue.splice(index,1)[0];
      this.burst=job.priority==='interactive'?this.burst+1:0;
      slot.job=job;job.attempt++;job.waitMs=performance.now()-job.queued;
      if(!slot.child)this.launch(slot);
      slot.child.stdin.write(JSON.stringify(job.payload)+'\n');
    }
  }
  async close(){
    this.closed=true;
    for(const job of this.queue.splice(0))this.finish(job,failure('SERVICE_CLOSED',job.payload.id));
    for(const slot of this.slots){
      if(slot.job){this.finish(slot.job,failure('SERVICE_CLOSED',slot.job.payload.id));slot.job=null;}
      const child=slot.child;slot.child=null;
      if(child){child.stdin.end();await new Promise(resolve=>{
        const timer=setTimeout(()=>{child.kill();resolve();},5000);
        child.once('close',()=>{clearTimeout(timer);resolve();});
      });}
    }
  }
}
