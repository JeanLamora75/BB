"""REL01 chain: immutable source sprites, no alteration of geographical geometry."""
import argparse, hashlib, io, json, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, __version__ as pillow_version
MANIFEST='scripts/world/v2/manifests/rel01-chain-final.json'
def sha(b): return hashlib.sha256(b).hexdigest()
def read(b): return Image.open(io.BytesIO(b)).copy()
def compose(sprites,land,spec,out):
    out.mkdir(exist_ok=False,parents=True)
    W,H=land.size; assert [W,H]==spec['size']
    assert set(np.unique(np.asarray(land)))=={0,255}
    protection=Image.new('L',land.size,255); d=ImageDraw.Draw(protection)
    for ax,ay in spec['anchors']: d.rectangle((ax-12,ay-12,ax+12,ay+12),fill=0)
    allowed=ImageChops.multiply(protection,land); safe=np.asarray(allowed.filter(ImageFilter.MinFilter(9)))>0
    relief=Image.new('RGBA',land.size); shadow=Image.new('L',land.size); support=Image.new('L',land.size); placements=[]
    # Broad, soft shared foot of the ridge; never drawn on water or destination reserves.
    for j in spec['placements']:
        cx,cy,width,stretch,kind=j
        sprite=sprites[kind]; assert sprite.mode=='RGBA' and sprite.size==(1024,1024)
        sp=sprite.crop(sprite.getbbox()); im=sp.resize((width,round(sp.height*width/sp.width*stretch)),Image.Resampling.LANCZOS)
        ar=np.array(im); a=ar[:,:,3].astype(np.float32)/255; hh,ww=a.shape
        rgb=ar[:,:,:3].astype(np.float32); yy=np.linspace(0,1,hh,dtype=np.float32)[:,None]
        grass=np.clip((rgb[:,:,1]-rgb[:,:,2]-8)/40,0,1)*np.clip((rgb[:,:,1]-rgb[:,:,0]+25)/40,0,1)
        inner=np.asarray(im.getchannel('A').filter(ImageFilter.MinFilter(17)).filter(ImageFilter.GaussianBlur(3)),dtype=np.float32)/255
        blend=np.clip((yy-.32)/.62,0,1)*(.35+.65*grass)
        a=a*(1-blend)+np.minimum(a,inner)*blend
        ar[:,:,3]=np.uint8(np.rint(a*255)); a=ar[:,:,3]
        # Search in increasing displacement order; never cut a silhouette to fit.
        offsets=sorted(((dx*dx+dy*dy,dy,dx) for dy in range(-96,97,8) for dx in range(-128,129,8)))
        for _,dy,dx in offsets:
            x=cx+dx-ww//2; y=cy+dy-hh//2
            if x<0 or y<0 or x+ww>W or y+hh>H: continue
            if not np.any((a>0)&~safe[y:y+hh,x:x+ww]): break
        else: raise ValueError(f'No safe placement: {j}')
        # No reflection/rotation: preserve common lighting. Low grass chroma only.
        mix=(.16*grass*np.clip((yy-.45)/.55,0,1))[...,None]
        ar[:,:,:3]=np.uint8(np.rint(rgb*(1-mix)+np.array([115,124,75],np.float32)*mix))
        im=Image.fromarray(ar,'RGBA'); relief.alpha_composite(im,(x,y))
        one=Image.new('L',land.size); one.paste(im.getchannel('A'),(x+3,y+8))
        shadow=ImageChops.lighter(shadow,one.filter(ImageFilter.GaussianBlur(8)).point(lambda p:round(p*.23)))
        support=ImageChops.lighter(support,one)
        placements.append(dict(resource=kind,center=[x+ww//2,y+hh//2],width=ww,height=hh))
    # Low, diffuse shading links adjacent foothills instead of individual oval shadows.
    foot=ImageChops.multiply(support.filter(ImageFilter.GaussianBlur(27)).point(lambda p:round(p*.15)),allowed)
    shadow=ImageChops.multiply(shadow,allowed)
    sh=Image.new('RGBA',land.size,(39,43,32,0)); sh.putalpha(shadow)
    ground=Image.new('RGBA',land.size,(66,65,41,0)); ground.putalpha(foot)
    overlay=Image.alpha_composite(Image.alpha_composite(ground,sh),relief)
    oa=np.asarray(overlay.getchannel('A'))>0; assert not np.any(oa & (np.asarray(allowed)==0))
    for name,im in [('land-mask',land),('layer-foothills',ground),('layer-shadow',sh),('layer-relief',relief),('chain-overlay',overlay)]: im.save(out/(name+'.png'))
    return overlay,placements

def local(root,archive,out):
    spec=json.loads((root/MANIFEST).read_text()); sprites={}
    for s in spec['resources']:
        raw=(root/s['path']).read_bytes(); assert sha(raw)==s['sha256']; sprites[s['id']]=read(raw)
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None; b=z.read('inland-r2.png'); mask=z.read('land-mask.png')
    assert sha(b)==spec['baseSha256'] and sha(mask)==spec['landMaskSha256']
    base=read(b).convert('RGBA'); land=read(mask); overlay,placements=compose(sprites,land,spec,out)
    final=Image.alpha_composite(base,overlay); changed=np.any(np.asarray(final)!=np.asarray(base),axis=2); oa=np.asarray(overlay.getchannel('A'))>0
    assert not np.any(changed & ~oa) and not np.any(changed & (np.asarray(land)==0))
    final.save(out/'chain-final.png'); final.convert('RGB').resize((1116,1080),Image.Resampling.LANCZOS).save(out/'apercu.jpg',quality=94)
    final.crop((670,100,1410,1180)).convert('RGB').save(out/'detail.jpg',quality=95)
    evidence=dict(status='LOCAL_REVIEW',placements=placements,changed=int(changed.sum()),waterChanged=0,protectedChanged=0,outsideAlphaChanged=0,pillow=pillow_version,numpy=np.__version__,outputs={p.name:sha(p.read_bytes()) for p in out.glob('*.png')})
    (out/'preuves.json').write_text(json.dumps(evidence,indent=2)+'\n'); print(json.dumps(evidence,indent=2))

def remote(root,commit,out):
    from scripts.world.v2.ter01 import exact_commit
    from scripts.portraits.v2.resolver import _blob,_json_blob,_resource
    from scripts.world.v2.relief_pilot import geometry
    exact_commit(root,commit); spec=_json_blob(root,commit,MANIFEST); exact_commit(root,spec['sourceCommit']); exact_commit(root,spec['geometryCommit']); sprites={}
    for s in spec['resources']:
        res=_json_blob(root,spec['sourceCommit'],s['catalogue'])['resource']; assert all(res[k]==s[k] for k in ('id','path','sha256'))
        _resource(root,spec['sourceCommit'],res,'RGBA',(1024,1024)); raw=_blob(root,spec['sourceCommit'],res['path']); assert sha(raw)==s['sha256']; sprites[s['id']]=read(raw)
    land,anchors,geo=geometry(root,spec); assert [[round(x),round(y)] for x,y in anchors]==spec['anchors']
    overlay,placements=compose(sprites,land,spec,out); assert sha((out/'land-mask.png').read_bytes())==spec['landMaskSha256']
    proof=dict(status='OVERLAY_CANDIDATE',executionCommit=commit,sourceCommit=spec['sourceCommit'],geometrySha256=geo,manifest=MANIFEST,placements=placements,pillow=pillow_version,numpy=np.__version__,outputs={p.name:sha(p.read_bytes()) for p in out.glob('*.png')})
    (out/'preuves.json').write_text(json.dumps(proof,indent=2)+'\n')
if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--root',type=Path,default=Path('.')); p.add_argument('--archive',type=Path); p.add_argument('--commit'); p.add_argument('--output',type=Path,required=True); a=p.parse_args()
    if bool(a.archive)==bool(a.commit): p.error('Choose exactly one mode')
    if a.commit: remote(a.root,a.commit,a.output)
    else: local(a.root,a.archive,a.output)
