"""CT24 supplemental Standard trials: world resolution and optional Gulf frame.
All inputs are pinned, no lower Q than 80, no replacement of approved PNGs."""
import argparse, importlib.util, io, json
from pathlib import Path
from PIL import Image,ImageDraw,features
import PIL
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('opt',HERE/'optimize.py')
o=importlib.util.module_from_spec(spec);spec.loader.exec_module(o)

def run(root,base,out):
    cfg=o.load(HERE/'manifest.json')
    e=o.load(base/'evidence.json')
    o.require(e['approvalCommit']==cfg['approvalCommit'],'Incorrect baseline')
    out.mkdir(parents=True,exist_ok=False)
    images={}
    for rid in ('R00','R05'):
        for suffix in ('candidate','frame'):
            n=rid+'-'+suffix+'.png'
            p=root/('pilots' if rid=='R00' else 'gulf')/n
            o.require(o.sha(p)==cfg['inputs'][n],'Source mismatch '+n)
            with Image.open(p) as im: images[n]=im.copy()
    rows=[]; blobs={}
    for rid,limits in [('R00',(2048,1920,1792,1664,1536)),('R05',(2048,))]:
        for limit in limits:
            for suffix in ('candidate','frame'):
                n=rid+'-'+suffix+'.png'
                ref,s,dy=o.resize(images[n],limit)
                o.require(max(ref.size)<=limit and s<=1,'Upscale')
                for k in ('lossless','q95','q90','q85','q80'):
                    if suffix=='candidate' and limit!=2048 and k=='lossless':continue
                    blob=o.encode(ref,k);met=o.metrics(ref,blob,k)
                    if limit==2048:
                        old=e['records'][n]['profiles']['standard']['trials'][k]
                        o.require(met['bytes']==old['bytes'],'Baseline encoding byte count drift '+n+' '+k)
                    row={'id':rid,'kind':suffix,'limit':limit,'encoding':k,'dimensions':list(ref.size),'scale':s,**met}
                    rows.append(row);blobs[(rid,suffix,limit,k)]=blob
    rank={k:i for i,k in enumerate(('lossless','q95','q90','q85','q80'))}
    eligible=lambda r:r['eligible'] and r['alphaExact']
    fund=sorted((r for r in rows if r['id']=='R00' and r['kind']=='candidate' and eligible(r) and r['bytes']<=600000),key=lambda r:(-r['limit'],rank[r['encoding']]))
    o.require(bool(fund),'No Standard world candidate')
    pairs={}
    for rid,budget in [('R00',600000),('R05',800000)]:
        choices=[]
        for a in rows:
            if a['id']!=rid or a['kind']!='candidate' or not eligible(a):continue
            for b in rows:
                if b['id']==rid and b['kind']=='frame' and b['limit']==a['limit'] and eligible(b) and a['bytes']+b['bytes']<=budget:
                    choices.append((a,b))
        o.require(bool(choices),'No paired candidate '+rid)
        pairs[rid]=min(choices,key=lambda ab:(-ab[0]['limit'],rank[ab[0]['encoding']],rank[ab[1]['encoding']]))
    chosen={'R00-fund-only':[fund[0]],'R00-with-frame':list(pairs['R00']),'R05-with-frame':list(pairs['R05'])}
    for key,rs in chosen.items():
        for r in rs:
            b=blobs[(r['id'],r['kind'],r['limit'],r['encoding'])]
            p=out/(key+'-'+r['kind']+'.webp');p.write_bytes(b)
            r['export']={'path':p.name,'sha256':o.sha(p)}
            n=r['id']+'-'+r['kind']+'.png'
            old=e['records'][n]['profiles']['standard']
            factor=r['scale']/old['scale']
            r['transform']=[v*factor for v in old['transform']]
            r['viewBounds']=old['viewBounds']
            r['sourceSha256']=cfg['inputs'][n]
    canvas=Image.new('RGB',(1260,1040),'#e9dfcb');draw=ImageDraw.Draw(canvas)
    draw.text((20,12),'CT24 Standard supplementary: PNG | WebP (same resolution)',fill='black')
    for i,(name,rs) in enumerate(chosen.items()):
        r=rs[0];ref,_,_=o.resize(images[r['id']+'-candidate.png'],r['limit'])
        with Image.open(out/r['export']['path']) as im:dec=im.convert('RGB')
        x=max(0,(ref.width-600)//2);y=max(0,(ref.height-290)//2);box=(x,y,x+600,y+290)
        yy=40+i*330;draw.text((20,yy),name+' PNG '+str(ref.size),fill='black');draw.text((640,yy),r['encoding']+' '+str(r['bytes'])+' bytes',fill='black')
        canvas.paste(ref.crop(box),(20,yy+22));canvas.paste(dec.crop(box),(640,yy+22))
    canvas.save(out/'standard-supplement-comparison.png')
    result={'sourceCommit':cfg['sourceCommit'],'approvalCommit':cfg['approvalCommit'],'pillow':PIL.__version__,'libwebp':features.version('webp'),'trials':rows,'selected':chosen,'proofSha256':o.sha(out/'standard-supplement-comparison.png'),'status':'candidate-review-required','policy':'Maximum tested side first, then best fund quality, then best frame quality. Frame optional. No profile activation.'}
    (out/'evidence.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps(chosen,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--input',type=Path,required=True);a.add_argument('--baseline',type=Path,required=True);a.add_argument('--output',type=Path,required=True);v=a.parse_args();run(v.input,v.baseline,v.output)
