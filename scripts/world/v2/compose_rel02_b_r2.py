"""REL02-B-R2 local review / V2 overlay production after source publication."""
import argparse,hashlib,io,json,zipfile
from pathlib import Path
import numpy as np
from PIL import Image,ImageChops,ImageFilter,ImageDraw

def digest(data): return hashlib.sha256(data).hexdigest()

def compose(sprite,land,spec,width):
    assert sprite.mode=='RGBA' and sprite.size==(1024,1024)
    assert sprite.getchannel('A').getextrema()==(0,255)
    assert land.mode=='L' and land.size==tuple(spec['size'])
    lm=np.asarray(land)>0
    cropped=sprite.crop(sprite.getbbox()); im=cropped.resize((width,round(cropped.height*width/cropped.width)),Image.Resampling.LANCZOS)
    a=im.getchannel('A'); raw=np.asarray(a,dtype=np.float32)/255
    # Feather only the low grassy edge, not the peaks. Original RGB is preserved.
    eroded=a.filter(ImageFilter.MinFilter(13)).filter(ImageFilter.GaussianBlur(3))
    y=np.linspace(0,1,im.height,dtype=np.float32)[:,None]
    strength=np.clip((y-.30)/.60,0,1)*.92
    opacity=raw*(1-strength)+np.minimum(raw,np.asarray(eroded,dtype=np.float32)/255)*strength
    im.putalpha(Image.fromarray(np.uint8(np.rint(opacity*255))))
    cx,cy=spec['center']; x=cx-im.width//2; y0=cy-im.height//2
    assert x>=0 and y0>=0 and x+im.width<=land.width and y0+im.height<=land.height
    assert not np.any((np.asarray(im.getchannel('A'))>0)&~lm[y0:y0+im.height,x:x+im.width])
    relief=Image.new('RGBA',land.size); relief.alpha_composite(im,(x,y0))
    shade=Image.new('L',land.size); shade.paste(im.getchannel('A'),(x+3,y0+7))
    shade=shade.filter(ImageFilter.GaussianBlur(7)).point(lambda p:round(p*.10))
    shade=ImageChops.multiply(shade,land)
    shadow=Image.new('RGBA',land.size,(39,43,32,0));shadow.putalpha(shade)
    overlay=Image.alpha_composite(shadow,relief)
    oa=np.asarray(overlay.getchannel('A'))
    assert not np.any((oa>0)&~lm)
    for ax,ay in spec['anchors']:
        assert not np.any(oa[max(0,ay-12):ay+13,max(0,ax-12):ax+13]),(ax,ay)
    return overlay

def local(root,archive,out):
    spec=json.loads((root/'scripts/world/v2/manifests/rel02-b-r2.json').read_text()); cat=json.loads((root/spec['catalogue']).read_text()); res=cat['resource']; raw=(root/res['path']).read_bytes();assert digest(raw)==res['sha256']
    sprite=Image.open(io.BytesIO(raw)); out.mkdir(exist_ok=True)
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        b=z.read('chain-final.png'); mask=z.read('land-mask.png'); mountain=z.read('chain-overlay.png')
    assert digest(mountain)==spec['chainOverlaySha256']
    mountain_alpha=np.asarray(Image.open(io.BytesIO(mountain)).getchannel('A'))
    assert digest(b)==spec['baseSha256'] and digest(mask)==spec['landMaskSha256']
    base=Image.open(io.BytesIO(b)).convert('RGBA'); land=Image.open(io.BytesIO(mask))
    records=[]; views=[]
    for width in spec['widths']:
        overlay=compose(sprite,land,spec,width)
        final=Image.alpha_composite(base,overlay); f=np.asarray(final); orig=np.asarray(base); changed=np.any(f!=orig,axis=2); support=np.asarray(overlay.getchannel('A'))>0
        assert not np.any(changed & (mountain_alpha>100))
        assert not np.any(changed&~support) and not np.any(changed&(np.asarray(land)==0)) and final.getchannel('A').getextrema()==(255,255)
        overlay.save(out/f'overlay-{width}.png'); final.save(out/f'assemblage-{width}.png')
        records.append(dict(width=width,changed=int(changed.sum()),outsideAlphaChanged=0,waterChanged=0,overlaySha256=digest((out/f'overlay-{width}.png').read_bytes()),outputSha256=digest((out/f'assemblage-{width}.png').read_bytes())))
        views.append(final.crop((600,870,1140,1310)).convert('RGB'))
    final.convert('RGB').resize((1116,1080),Image.Resampling.LANCZOS).save(out/'apercu.jpg',quality=94)
    final.crop((600,870,1140,1310)).save(out/'detail.png')
    compare=Image.new('RGB',(540*len(views),472),(242,238,226)); d=ImageDraw.Draw(compare)
    for i,view in enumerate(views):
        compare.paste(view,(i*540,32)); d.text((i*540+14,11),f'REL02-B-R2 — {spec["widths"][i]} px',fill=(45,45,36))
    compare.save(out/'comparatif-echelles.jpg',quality=94)
    evidence=dict(status='LOCAL_CANDIDATE_NOT_CI_QUALIFIED',sourceSha256=res['sha256'],baseSha256=digest(b),maskSha256=digest(mask),pillow=Image.__version__,numpy=np.__version__,records=records)
    (out/'preuves.json').write_text(json.dumps(evidence,indent=2)+'\n')
    print(json.dumps(evidence,indent=2))

def remote(root,commit,out):
    # Run only from a clone with the candidate committed. Reuse actual V2 resolver.
    from scripts.world.v2.ter01 import exact_commit
    from scripts.portraits.v2.resolver import _blob,_json_blob,_resource
    from scripts.world.v2.relief_pilot import geometry
    exact_commit(root,commit)
    spec=_json_blob(root,commit,'scripts/world/v2/manifests/rel02-b-r2.json'); cat=_json_blob(root,commit,spec['catalogue']);res=cat['resource']
    _resource(root,commit,res,'RGBA',(1024,1024))
    raw=_blob(root,commit,res['path']); sprite=Image.open(io.BytesIO(raw));exact_commit(root,spec['geometryCommit'])
    land,anchors,geo_sha=geometry(root,spec)
    assert [[round(x),round(y)] for x,y in anchors]==spec['anchors']
    out.mkdir(exist_ok=False);land.save(out/'land-mask.png');assert digest((out/'land-mask.png').read_bytes())==spec['landMaskSha256']
    from scripts.world.v2.compose_rel01_chain import remote as chain_remote
    import tempfile
    with tempfile.TemporaryDirectory() as tmp:
        prior=Path(tmp)/'chain'; chain_remote(root,spec['chainExecutionCommit'],prior)
        chain_bytes=(prior/'chain-overlay.png').read_bytes(); assert digest(chain_bytes)==spec['chainOverlaySha256']
        mountain_alpha=np.asarray(Image.open(io.BytesIO(chain_bytes)).getchannel('A'))
    for width in spec['widths']:
        overlay=compose(sprite,land,spec,width)
        assert not np.any((np.asarray(overlay.getchannel('A'))>0)&(mountain_alpha>100))
        overlay.save(out/f'overlay-{width}.png')
    (out/'preuves.json').write_text(json.dumps(dict(commit=commit,sourceSha256=digest(raw),geometrySha256=geo_sha,outputs={p.name:digest(p.read_bytes()) for p in out.glob('*.png')},status='OVERLAY_CANDIDATE'),indent=2)+'\n')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path('.'));p.add_argument('--archive',type=Path);p.add_argument('--commit');p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    if bool(a.archive)==bool(a.commit):p.error('choose exactly one: --archive or --commit')
    if a.commit:remote(a.root,a.commit,a.output)
    else:local(a.root,a.archive,a.output)
