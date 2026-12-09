"""CT24 benchmark of pinned World Lab PNGs. No runtime promotion."""
import argparse, concurrent.futures, hashlib, io, json, math, shutil, tempfile
from pathlib import Path
import PIL
from PIL import Image, ImageChops, ImageDraw, features
KINDS=('png','lossless','q95','q90','q85','q80')
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p): return json.loads(p.read_text(encoding='utf-8'))
def resize(im,limit,bottom=False):
    w,h=im.size; L=max(w,h); n=min(limit,L); s=n/L
    W=(w*n+L-1)//L; H=(h*n+L-1)//L
    if n==L:return im.copy(),s,0.
    bw,bh=W/s,H/s
    right=max(0,math.ceil(bw-1e-10)-w); extra=max(0,math.ceil(bh-1e-10)-h)
    top=extra if bottom else 0
    canvas=Image.new(im.mode,(w+right,h+extra));canvas.paste(im,(0,top))
    if im.mode=='RGB':
        if right:canvas.paste(im.crop((w-1,0,w,h)).resize((right,h)),(w,0))
        if extra:canvas.paste(canvas.crop((0,h-1,w+right,h)).resize((w+right,extra)),(0,h))
    y=max(0.,h+extra-bh) if bottom else 0.
    out=canvas.resize((W,H),Image.Resampling.LANCZOS,box=(0,y,min(canvas.width,bw),min(canvas.height,y+bh)))
    return out,s,H-h*s if bottom else 0.
def encode(im,k):
    b=io.BytesIO()
    if k=='png':im.save(b,format='PNG',compress_level=6)
    elif k=='lossless':im.save(b,format='WEBP',lossless=True,quality=100,method=3,exact=True)
    else:im.save(b,format='WEBP',quality=int(k[1:]),method=3,alpha_quality=100,exact=True)
    return b.getvalue()
def diff(a,b):
    h=ImageChops.difference(a,b).histogram(); n=a.width*a.height*3
    mse=sum((i%256)**2*v for i,v in enumerate(h))/n
    return {'psnrDb':None if mse==0 else 10*math.log10(255**2/mse),'mae':sum((i%256)*v for i,v in enumerate(h))/n,'maxChannelError':max(i%256 for i,v in enumerate(h) if v)}
def metrics(ref,blob,k):
    with Image.open(io.BytesIO(blob)) as dec:
        require(dec.size==ref.size,'Dimension changed');out=dec.convert(ref.mode);out.load()
    exact=ref.tobytes()==out.tobytes();alpha=True
    if ref.mode=='RGBA':
        alpha=ref.getchannel('A').tobytes()==out.getchannel('A').tobytes()
        vals=[]
        for c in ('#182b36','#e9d8b8'):
            bg=Image.new('RGBA',ref.size,c);vals.append(diff(Image.alpha_composite(bg,ref).convert('RGB'),Image.alpha_composite(bg,out).convert('RGB')))
        stats=min(vals,key=lambda v:float('inf') if v['psnrDb'] is None else v['psnrDb'])
    else:stats=diff(ref,out)
    require(k!='png' or exact,'PNG pixel mismatch')
    return {'bytes':len(blob),'pixelExact':exact,'alphaExact':alpha,'eligible':alpha and (k not in ('png','lossless') or exact),**stats}
def inputs(root,cfg):
    rows={}
    for ev in sorted(root.rglob('evidence.json')):
        e=load(ev);require(e['sourceCommit']==cfg['sourceCommit'],'Source mismatch')
        for r in e.get('maps',e.get('markers',[])):
            for k in (('candidate','frame') if 'maps' in e else ('candidate',)):
                n=r['id']+'-'+k+'.png';p=ev.parent/n
                require(n not in rows and n in cfg['inputs'],'Duplicate or unexpected '+n)
                digest=sha(p);require(digest==cfg['inputs'][n]==e['files'][n],'Digest mismatch '+n)
                rows[n]={'path':str(p),'record':r,'sha256':digest,'buildCommit':e['buildCommit']}
    require(set(rows)==set(cfg['inputs']),'Incomplete inputs');return rows
def bench(task):
    name,row,cfg,tmp=task;r=row['record'];rid=r['id'];marker=rid.startswith('B04-');frame=name.endswith('-frame.png')
    with Image.open(row['path']) as src:im=src.copy();im.load()
    require(im.mode==('RGBA' if marker or frame else 'RGB'),'Mode mismatch')
    expect=(r['dimensions'][0],r['dimensions'][1]+sum(r['frame'])) if frame else tuple(r['dimensions']);require(im.size==expect,'Native dimensions mismatch')
    profiles={};cache={}
    for key,b in cfg['profiles'].items():
        limit=cfg['markerCssWidths'][rid[4]]*b['dpr'] if marker else b['longSide'];effective=min(limit,max(im.size))
        if effective not in cache:
            ref,s,dy=resize(im,limit,marker);folder=Path(tmp)/name/str(effective);folder.mkdir(parents=True,exist_ok=True);trials={}
            for k in KINDS:
                blob=encode(ref,k);trials[k]=metrics(ref,blob,k);(folder/(k+('.png' if k=='png' else '.webp'))).write_bytes(blob)
            v={'dimensions':list(ref.size),'nativeDimensions':list(im.size),'scale':s,'offset':[0,dy],'decodedRgbaBytes':ref.width*ref.height*4,'trials':trials,'trialDir':str(folder)}
            if marker:
                v['anchorPixels']=[r['anchorPixels'][0]*s,r['anchorPixels'][1]*s+dy]
                require(abs(v['anchorPixels'][0]-ref.width/2)<1e-8 and abs(v['anchorPixels'][1]-ref.height)<1e-8,'Marker anchor drift')
            else:
                a,b_,c,d,e,f=r['transform'];f+=r['frame'][0] if frame else 0
                require(a==d and b_==c==0 and a>0,'Invalid uniform source transform')
                v['transform']=[a*s,b_*s,c*s,d*s,e*s,f*s];v['viewBounds']=r['viewBounds']
                require(v['transform'][0]==v['transform'][3] and v['transform'][0]>0,'Invalid derived transform')
            require(s<=1 and max(ref.size)<=limit,'Upscale/cap violation');cache[effective]=v
        profiles[key]=dict(cache[effective])
    print('BENCH',name,flush=True)
    return name,{'id':rid,'kind':'marker' if marker else 'frame' if frame else 'map','sourceSha256':row['sha256'],'sourceBuildCommit':row['buildCommit'],'sourceAssetIds':[rid] if marker else [x['id'] for x in r.get('sourceAssets',[])],'profiles':profiles}
def choose(trials,budget):return next((k for k in KINDS[1:] if trials[k]['eligible'] and trials[k]['bytes']<=budget),None)
def export(rec,profile,k,out,budget,optional=False):
    v=rec['profiles'][profile];v['budgetBytes']=budget;v['selected']=None;v['budgetPass']=k is not None and v['trials'][k]['bytes']<=budget
    if k is None:return
    p=out/'candidates'/profile/({'map':'maps','frame':'frames','marker':'markers'}[rec['kind']])/(rec['id']+'.webp');p.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(Path(v['trialDir'])/(k+'.webp'),p)
    v['selected']={'encoding':k,'path':p.relative_to(out).as_posix(),'sha256':sha(p),**v['trials'][k],'optional':optional}
def proof(records,rows,out):
    # Same-resolution crops; the selected image is decoded, not an illustrative mock.
    canvas=Image.new('RGB',(1260,1040),'#e9dfcb');d=ImageDraw.Draw(canvas)
    d.text((20,12),'CT24 Standard: resized PNG | selected WebP (same native pixel crop)',fill='black')
    for i,rid in enumerate(('R00','R10','R11')):
        name=rid+'-candidate.png';v=records[name]['profiles']['standard'];sel=v['selected']
        if not sel:continue
        with Image.open(rows[name]['path']) as src:ref,_,_=resize(src,2048)
        with Image.open(out/sel['path']) as dec:dst=dec.convert('RGB')
        x=max(0,(ref.width-600)//2);y=max(0,(ref.height-290)//2);box=(x,y,x+600,y+290)
        yy=40+i*330;d.text((20,yy),rid+' PNG',fill='black');d.text((640,yy),rid+' '+sel['encoding']+' '+str(sel['bytes'])+' bytes',fill='black')
        canvas.paste(ref.crop(box),(20,yy+22));canvas.paste(dst.crop(box),(640,yy+22))
    canvas.save(out/'standard-detail-comparison.png')
def run(cfgpath,root,out,workers):
    cfg=load(cfgpath);require(cfg['status']=='candidate-only' and len(cfg['inputs'])==30,'Manifest mismatch');rows=inputs(root,cfg);out.mkdir(parents=True,exist_ok=False)
    with tempfile.TemporaryDirectory(prefix='world-webp-') as tmp:
        tasks=[(n,r,cfg,tmp) for n,r in sorted(rows.items())]
        with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as pool:records=dict(pool.map(bench,tasks))
        summary={}
        for profile,b in cfg['profiles'].items():
            markers=[r for r in records.values() if r['kind']=='marker'];mk=next((k for k in KINDS[1:] if all(r['profiles'][profile]['trials'][k]['eligible'] for r in markers) and sum(r['profiles'][profile]['trials'][k]['bytes'] for r in markers)<=b['symbols']),None)
            for r in markers:export(r,profile,mk,out,b['symbols'])
            symbols=sum(r['profiles'][profile]['selected']['bytes'] for r in markers) if mk else None;maps=[]
            for rid in [f'R{i:02}' for i in range(13)]:
                r=records[rid+'-candidate.png'];f=records[rid+'-frame.png'];v=r['profiles'][profile];fv=f['profiles'][profile];budget=b['world'] if rid=='R00' else b['region']
                k=choose(v['trials'],budget);export(r,profile,k,out,budget);remaining=budget-v['selected']['bytes'] if k else 0
                fk=choose(fv['trials'],remaining)
                valid=[t for t in KINDS[1:] if fv['trials'][t]['eligible']]
                export(f,profile,fk or (min(valid,key=lambda t:fv['trials'][t]['bytes']) if valid else None),out,remaining,True)
                maps.append({'id':rid,'fundBytes':v['selected']['bytes'] if k else None,'fundPass':v['budgetPass'],'frameBytes':fv['selected']['bytes'] if fv['selected'] else None,'fundAndFramePass':bool(k and fv['budgetPass']),'fundEncoding':k,'frameEncoding':fv['selected']['encoding'] if fv['selected'] else None,'decodedFundRgbaBytes':v['decodedRgbaBytes'],'decodedFrameRgbaBytes':fv['decodedRgbaBytes']})
            summary[profile]={'maps':maps,'symbolBytes':symbols,'symbolBudget':b['symbols'],'symbolEncoding':mk,'fundBudgetPassCount':sum(x['fundPass'] for x in maps),'withOptionalFramePassCount':sum(x['fundAndFramePass'] for x in maps),'startupEstimatedFundPlus300k':maps[0]['fundBytes']+300000 if maps[0]['fundBytes'] is not None else None}
        proof(records,rows,out)
        for r in records.values():
            for v in r['profiles'].values():v.pop('trialDir')
        report={'sourceCommit':cfg['sourceCommit'],'approvalCommit':cfg['approvalCommit'],'pillow':PIL.__version__,'libwebp':features.version('webp'),'encoderMethod':3,'records':records,'summary':summary,'proofSha256':sha(out/'standard-detail-comparison.png'),'status':'candidate-review-required','limitations':['Fidelity vs uniformly resized reference; no visual acceptance threshold.','Frames optional; no startup claim for frames.','RGBA estimates, not measured browser memory.','No CT06/CT07 promotion or browser qualification.']}
        (out/'evidence.json').write_text(json.dumps(report,indent=2),encoding='utf-8');(out/'manifest.json').write_bytes(cfgpath.read_bytes())
    print(json.dumps(summary,indent=2),flush=True);return report
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--manifest',type=Path,required=True);a.add_argument('--input',type=Path,required=True);a.add_argument('--output',type=Path,required=True);a.add_argument('--workers',type=int,default=2);v=a.parse_args();run(v.manifest,v.input,v.output,v.workers)
