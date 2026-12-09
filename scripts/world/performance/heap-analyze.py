"""V8 heap snapshot differential and shortest strong paths to GC roots.
Self-size, not retained size. Object IDs compared only within one CDP session.
Weak edges excluded: ephemeron semantics and dominator trees are NOT inferred."""
import argparse, collections, json
from array import array
from pathlib import Path
class Heap:
    def __init__(self,path):
        with path.open(encoding='utf-8') as f:self.raw=json.load(f)
        meta=self.raw['snapshot']['meta'];self.n=self.raw['nodes'];self.e=self.raw['edges'];self.strings=self.raw['strings']
        nf=meta['node_fields'];ef=meta['edge_fields'];self.ns=len(nf);self.es=len(ef)
        self.nt=nf.index('type');self.nn=nf.index('name');self.ni=nf.index('id');self.nb=nf.index('self_size');self.nc=nf.index('edge_count')
        self.et=ef.index('type');self.en=ef.index('name_or_index');self.ee=ef.index('to_node')
        self.types=meta['node_types'][self.nt];self.edge_types=meta['edge_types'][self.et]
        self.count=len(self.n)//self.ns;self.by_id={self.n[i+self.ni]:i//self.ns for i in range(0,len(self.n),self.ns)}
        assert self.count==self.raw['snapshot']['node_count'] and len(self.e)//self.es==self.raw['snapshot']['edge_count']
        assert len(self.by_id)==self.count,'nonunique object ids'
        self.offsets=array('I',[0]);pos=0
        for i in range(0,len(self.n),self.ns):
            pos+=self.n[i+self.nc]*self.es;self.offsets.append(pos)
        assert pos==len(self.e)
    def kind(self,i):
        k=i*self.ns;return self.types[self.n[k+self.nt]],self.strings[self.n[k+self.nn]]
    def size(self,i):return self.n[i*self.ns+self.nb]
    def label(self,i):
        typ,name=self.kind(i);return {'id':self.n[i*self.ns+self.ni],'type':typ,'name':name[:240],'selfBytes':self.size(i)}
    def edge_name(self,e):
        typ=self.edge_types[self.e[e+self.et]];v=self.e[e+self.en]
        return {'type':typ,'name':str(v) if typ in ('element','hidden') else self.strings[v][:240]}
    def strong_parents(self):
        # BFS from the snapshot synthetic root. One shortest strong-edge path only.
        parent=array('i',[-1])*self.count;incoming=array('i',[-1])*self.count
        q=collections.deque([0]);parent[0]=0
        while q:
            i=q.popleft()
            for e in range(self.offsets[i],self.offsets[i+1],self.es):
                if self.edge_types[self.e[e+self.et]]=='weak':continue
                to=self.e[e+self.ee]//self.ns
                if parent[to]!=-1:continue
                parent[to]=i;incoming[to]=e;q.append(to)
        return parent,incoming
    def path(self,i,parents,incoming):
        if parents[i]<0:return {'reachableByStrongPath':False,'path':[]}
        steps=[]
        while i!=0:
            e=incoming[i];steps.append({'edge':self.edge_name(e),'target':self.label(i)});i=parents[i]
        steps.reverse()
        return {'reachableByStrongPath':True,'root':self.label(0),'path':steps}
def aggregate(h,ids):
    rows=collections.defaultdict(lambda:[0,0])
    for id in ids:
        i=h.by_id[id];key=h.kind(i);rows[key][0]+=1;rows[key][1]+=h.size(i)
    return rows
def diff(arm):
    base,mid,final=[Heap(arm/(n+'.heapsnapshot')) for n in ('baseline','mid','final')]
    b,m,f=map(lambda h:set(h.by_id),(base,mid,final))
    survivors=(m&f)-b;recent=f-(b|m);removed=b-f
    # ID stability sanity: a large overlap should exist, never compare across browser contexts.
    assert len(b&f)>len(b)*.5,'heap object identities are not sufficiently stable'
    ba,ma,fa=[aggregate(h,h.by_id) for h in (base,mid,final)]
    sa=aggregate(final,survivors);ra=aggregate(final,recent)
    groups=[]
    for k in set(ba)|set(ma)|set(fa):
        bc,bs=ba.get(k,(0,0));mc,ms=ma.get(k,(0,0));fc,fs=fa.get(k,(0,0))
        sc,ss=sa.get(k,(0,0));rc,rs=ra.get(k,(0,0))
        if (fc-bc,fs-bs,sc,ss)==(0,0,0,0):continue
        groups.append({'type':k[0],'name':k[1][:240],'baselineCount':bc,'midCount':mc,'finalCount':fc,
         'countDelta':fc-bc,'baselineSelfBytes':bs,'midSelfBytes':ms,'finalSelfBytes':fs,'selfBytesDelta':fs-bs,
         'survivingNewCount':sc,'survivingNewSelfBytes':ss,'recentNewCount':rc,'recentNewSelfBytes':rs,'_key':k})
    # Prioritize actual growth, and survivors across two captures, rather than snapshot's largest pre-existing objects.
    top=sorted(groups,key=lambda g:(g['selfBytesDelta'],g['survivingNewSelfBytes']),reverse=True)[:30]
    persisted=sorted(groups,key=lambda g:(g['survivingNewSelfBytes'],g['selfBytesDelta']),reverse=True)[:20]
    parents,incoming=final.strong_parents()
    samples=[]
    for g in persisted[:12]:
        key=g['_key']
        ids=sorted((id for id in survivors if final.kind(final.by_id[id])==key),key=lambda id:final.size(final.by_id[id]),reverse=True)[:2]
        for id in ids:
            i=final.by_id[id];samples.append({'object':final.label(i),**final.path(i,parents,incoming)})
    def clean(g):return {k:v for k,v in g.items() if k!='_key'}
    return {'arm':arm.name,'counts':[base.count,mid.count,final.count],'baselineIdsStillPresent':len(b&f),
     'baselineIdsRemoved':len(removed),'newSurvivingMidAndFinal':len(survivors),'newFinalOnly':len(recent),
     'snapshotSelfBytes':[sum(h.n[i+h.nb] for i in range(0,len(h.n),h.ns)) for h in (base,mid,final)],
     'survivorsSelfBytes':sum(final.size(final.by_id[id]) for id in survivors),
     'topSelfSizeGrowth':[clean(g) for g in top],'topPersistentNewObjects':[clean(g) for g in persisted],
     'sampleStrongRootPaths':samples,
     'limitations':'self size not retained/dominator size; sampled shortest strong paths are not unique; weak/ephemeron retention not modeled; V8 internal code and inspector objects may grow without an application leak'}
def main():
    a=argparse.ArgumentParser();a.add_argument('--input',type=Path,required=True);args=a.parse_args()
    evidence=json.loads((args.input/'evidence.json').read_text())
    out={'commit':evidence['commit'],'status':'review-required','arms':[]}
    for name in ('driver','page-only','idle'):
        out['arms'].append(diff(args.input/name))
        (args.input/'heap-analysis.json').write_text(json.dumps(out,indent=2),encoding='utf-8')
    for arm in out['arms']:
        print(arm['arm'],json.dumps({'snapshotSelfBytes':arm['snapshotSelfBytes'],'newSurvivingMidAndFinal':arm['newSurvivingMidAndFinal'],'topSelfSizeGrowth':arm['topSelfSizeGrowth'][:5]}))
if __name__=='__main__':main()
