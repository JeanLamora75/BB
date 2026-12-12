"""REL02.3 exploratory cartography: immutable sources, deterministic Pillow layers."""
import argparse, hashlib, io, json, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
MANIFEST='scripts/world/v2/manifests/rel02-landscape-r2.json'
def sha(b): return hashlib.sha256(b).hexdigest()
def read(b): return Image.open(io.BytesIO(b)).copy()
def compose(sprites,land,mountain,spec,out,variant):
    out.mkdir(parents=True,exist_ok=False)
    W,H=land.size; assert [W,H]==spec['size'] and set(np.unique(np.asarray(land)))=={0,255}
    protection=Image.new('L',land.size,255); d=ImageDraw.Draw(protection)
    for ax,ay in spec['anchors']: d.rectangle((ax-12,ay-12,ax+12,ay+12),fill=0)
    # Keep entire hill silhouettes clear of land edge, destination reserves and main mountain relief.
    allowed=ImageChops.multiply(protection,land.filter(ImageFilter.MinFilter(19)))
    allowed=ImageChops.multiply(allowed,Image.fromarray(np.uint8(np.asarray(mountain.getchannel('A'))<=100)*255))
    safe=np.asarray(allowed.filter(ImageFilter.MinFilter(5)))>0
    relief=Image.new('RGBA',land.size); shade=Image.new('L',land.size); foot=Image.new('L',land.size); records=[]
    occupied=np.zeros((H,W),dtype=bool)
    for cx,cy,width,stretch,kind in spec['variants'][variant]:
        sprite=sprites[kind]; assert sprite.mode=='RGBA' and sprite.size==(1024,1024)
        sp=sprite.crop(sprite.getbbox()); im=sp.resize((width,round(sp.height*width/sp.width*stretch)),Image.Resampling.LANCZOS)
        a=im.getchannel('A'); raw=np.asarray(a,dtype=np.float32)/255
        eroded=np.asarray(a.filter(ImageFilter.MinFilter(19)).filter(ImageFilter.GaussianBlur(4)),dtype=np.float32)/255
        yy=np.linspace(0,1,im.height,dtype=np.float32)[:,None]
        # Feather peripheral edges everywhere, more strongly at the foot.
        strength=.22+.68*np.clip((yy-.22)/.72,0,1)
        opacity=raw*(1-strength)+np.minimum(raw,eroded)*strength
        im.putalpha(Image.fromarray(np.uint8(np.rint(opacity*255))))
        ar=np.asarray(im.getchannel('A')); hh,ww=ar.shape; core=ar>100; n=int(core.sum()); candidates=[]
        offsets=sorted((dx*dx+dy*dy,dy,dx) for dy in range(-120,121,8) for dx in range(-144,145,8))
        for dist,dy,dx in offsets:
            x=cx+dx-ww//2; y=cy+dy-hh//2
            if x<0 or y<0 or x+ww>W or y+hh>H: continue
            if np.any((ar>0)&~safe[y:y+hh,x:x+ww]): continue
            overlap=int(np.count_nonzero(core&occupied[y:y+hh,x:x+ww]))/n
            if overlap>.40: continue
            # Prefer proposed center; penalize excessive overlap, but allow natural interlocking.
            score=dist+max(0,overlap-.20)*12000
            candidates.append((score,dist,y,x,overlap))
            if dist>min(t[0] for t in candidates): break
        if not candidates: raise ValueError(f'No safe placement: {kind,cx,cy,width}')
        _,_,y,x,overlap=min(candidates)
        occupied[y:y+hh,x:x+ww]|=core
        relief.alpha_composite(im,(x,y))
        one=Image.new('L',land.size); one.paste(im.getchannel('A'),(x+2,y+5))
        shade=ImageChops.lighter(shade,one.filter(ImageFilter.GaussianBlur(7)).point(lambda p:round(p*.09)))
        foot=ImageChops.lighter(foot,one.filter(ImageFilter.GaussianBlur(18)).point(lambda p:round(p*.07)))
        records.append(dict(resource=kind,target=[cx,cy],center=[x+ww//2,y+hh//2],width=ww,height=hh,overlap=round(overlap,4)))
    shadow=Image.new('RGBA',land.size,(39,43,32,0));shadow.putalpha(ImageChops.multiply(shade,allowed))
    ground=Image.new('RGBA',land.size,(66,65,41,0));ground.putalpha(ImageChops.multiply(foot,allowed))
    overlay=Image.alpha_composite(Image.alpha_composite(ground,shadow),relief)
    support=np.asarray(overlay.getchannel('A'))>0
    assert not np.any(support&(np.asarray(allowed)==0))
    for name,im in [('layer-foothills',ground),('layer-shadow',shadow),('layer-hills',relief),('hill-overlay',overlay),('land-mask',land)]: im.save(out/(name+'.png'))
    return overlay,records

def local(root,archive,out):
    spec=json.loads((root/MANIFEST).read_text()); sprites={}
    for s in spec['resources']:
        raw=(root/s['path']).read_bytes();assert sha(raw)==s['sha256'];sprites[s['id']]=read(raw)
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        b=z.read('chain-final.png'); mask=z.read('land-mask.png'); m=z.read('chain-overlay.png')
    assert [sha(x) for x in (b,mask,m)]==[spec[k] for k in ('baseSha256','landMaskSha256','chainOverlaySha256')]
    base,land,mountain=read(b).convert('RGBA'),read(mask),read(m)
    for variant in spec['variants']:
        folder=out/variant; overlay,records=compose(sprites,land,mountain,spec,folder,variant)
        final=Image.alpha_composite(base,overlay); changed=np.any(np.asarray(final)!=np.asarray(base),axis=2); support=np.asarray(overlay.getchannel('A'))>0
        assert not np.any(changed&~support) and not np.any(changed&(np.asarray(land)==0)) and not np.any(changed&(np.asarray(mountain.getchannel('A'))>100))
        for x,y in spec['anchors']:assert not np.any(changed[max(0,y-12):y+13,max(0,x-12):x+13])
        final.save(folder/'carte.png'); final.convert('RGB').resize((1116,1080),Image.Resampling.LANCZOS).save(folder/'apercu.jpg',quality=94)
        final.crop((480,720,1350,1510)).convert('RGB').save(folder/'detail.jpg',quality=95)
        proof=dict(status='LOCAL_REVIEW',placements=records,changed=int(changed.sum()),waterChanged=0,protectedChanged=0,mountainCoreChanged=0,outsideAlphaChanged=0,outputs={p.name:sha(p.read_bytes()) for p in folder.glob('*.png')})
        (folder/'preuves.json').write_text(json.dumps(proof,indent=2)+'\n');print(variant, len(records),proof['changed'],proof['outputs'])
    views=[('Sans collines',base)]+[(k,Image.open(out/k/'carte.png')) for k in spec['variants']]
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
    panel=Image.new('RGB',(870*len(views),830),(240,238,226)); d=ImageDraw.Draw(panel)
    for i,(name,im) in enumerate(views):panel.paste(im.crop((480,720,1350,1510)).convert('RGB'),(i*870,40));d.text((i*870+15,9),name,font=font,fill=(32,40,30))
    panel.save(out/'comparatif.jpg',quality=94)

def remote(root,commit,out):
    from scripts.world.v2.ter01 import exact_commit
    from scripts.portraits.v2.resolver import _blob,_json_blob,_resource
    from scripts.world.v2.relief_pilot import geometry
    from scripts.world.v2.compose_rel01_chain import remote as chain_remote
    import tempfile
    exact_commit(root,commit); spec=_json_blob(root,commit,MANIFEST);exact_commit(root,spec['sourceCommit']);exact_commit(root,spec['geometryCommit']);sprites={}
    for s in spec['resources']:
        res=_json_blob(root,spec['sourceCommit'],s['catalogue'])['resource'];assert all(res[k]==s[k] for k in ('id','path','sha256'))
        _resource(root,spec['sourceCommit'],res,'RGBA',(1024,1024));raw=_blob(root,spec['sourceCommit'],res['path']);assert sha(raw)==s['sha256'];sprites[s['id']]=read(raw)
    land,anchors,geo=geometry(root,spec);assert [[round(x),round(y)] for x,y in anchors]==spec['anchors']
    with tempfile.TemporaryDirectory() as tmp:
        prior=Path(tmp)/'chain';chain_remote(root,spec['chainExecutionCommit'],prior);m=(prior/'chain-overlay.png').read_bytes();assert sha(m)==spec['chainOverlaySha256'];mountain=read(m)
    for variant in spec['variants']:
        folder=out/variant;overlay,records=compose(sprites,land,mountain,spec,folder,variant);assert sha((folder/'land-mask.png').read_bytes())==spec['landMaskSha256']
        (folder/'preuves.json').write_text(json.dumps(dict(status='OVERLAY_CANDIDATE',executionCommit=commit,sourceCommit=spec['sourceCommit'],geometrySha256=geo,placements=records,outputs={p.name:sha(p.read_bytes()) for p in folder.glob('*.png')}),indent=2)+'\n')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path('.'));p.add_argument('--archive',type=Path);p.add_argument('--commit');p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    if bool(a.archive)==bool(a.commit):p.error('Choose exactly one mode')
    if a.commit:remote(a.root,a.commit,a.output)
    else:local(a.root,a.archive,a.output)
