"""VEG02-B-R2: exploratory cartographic composition with immutable V2 inputs."""
import argparse,hashlib,io,json,zipfile,tempfile
from pathlib import Path
import numpy as np
from PIL import Image,ImageChops,ImageDraw,ImageFilter
MANIFEST='scripts/world/v2/manifests/veg02-b-r2.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def read(b):return Image.open(io.BytesIO(b)).copy()
def compose(sprite,land,mountain,hills,conifers,spec,out):
    assert sprite.mode=='RGBA' and sprite.size==(1024,1024) and sprite.getchannel('A').getextrema()==(0,255)
    assert land.mode=='L' and land.size==tuple(spec['size']) and set(np.unique(np.asarray(land)))=={0,255}
    protection=Image.new('L',land.size,255);d=ImageDraw.Draw(protection)
    for x,y in spec['anchors']:d.rectangle((x-12,y-12,x+12,y+12),fill=0)
    allowed=ImageChops.multiply(protection,land.filter(ImageFilter.MinFilter(19)))
    for relief in (mountain,hills):allowed=ImageChops.multiply(allowed,Image.fromarray(np.uint8(np.asarray(relief.getchannel('A'))<=100)*255))
    allowed=ImageChops.multiply(allowed,Image.fromarray(np.uint8(np.asarray(conifers.getchannel('A'))==0)*255))
    safe=np.asarray(allowed.filter(ImageFilter.MinFilter(5)))>0
    W,H=land.size
    def scaled(width):
        sp=sprite.crop(sprite.getbbox());im=sp.resize((width,round(sp.height*width/sp.width)),Image.Resampling.LANCZOS)
        a=im.getchannel('A');raw=np.asarray(a,dtype=np.float32)/255; rgb=np.asarray(im,dtype=np.float32)[:,:,:3]
        # Fade grassy floor only, preserve tree crowns and leaf silhouettes.
        grass=np.clip((rgb[:,:,0]-65)/75,0,1)*np.clip((rgb[:,:,1]-rgb[:,:,2]-8)/45,0,1)
        yy=np.linspace(0,1,im.height,dtype=np.float32)[:,None]
        inner=np.asarray(a.filter(ImageFilter.MinFilter(11)).filter(ImageFilter.GaussianBlur(2)),dtype=np.float32)/255
        strength=.9*grass*np.clip((yy-.55)/.45,0,1)
        im.putalpha(Image.fromarray(np.uint8(np.rint((raw*(1-strength)+np.minimum(raw,inner)*strength)*255))))
        return im
    def fit(cx,cy,im):
        ar=np.asarray(im.getchannel('A'))>0;hh,ww=ar.shape
        for _,dy,dx in sorted((dx*dx+dy*dy,dy,dx) for dy in range(-120,121,4) for dx in range(-120,121,4)):
            x=cx+dx-ww//2;y=cy+dy-hh//2
            if x>=0 and y>=0 and x+ww<=W and y+hh<=H and not np.any(ar&~safe[y:y+hh,x:x+ww]):return x+ww//2,y+hh//2
        raise ValueError(f'No safe placement: {cx,cy,im.width}')
    common=fit(*spec['center'],scaled(max(spec['widths'])))
    variants={str(w):[(common[0],common[1],w)] for w in spec['widths']}
    variants['groupe']=[(common[0],common[1],max(spec['widths']))]+spec['groupTargets'][1:]
    out.mkdir(parents=True,exist_ok=False);land.save(out/'land-mask.png');records={}
    for name,targets in variants.items():
        forest=Image.new('RGBA',land.size);shades=Image.new('L',land.size);placements=[]
        for cx,cy,width in sorted(targets,key=lambda t:t[1]):
            im=scaled(width);cx,cy=fit(cx,cy,im);x=cx-im.width//2;y=cy-im.height//2
            forest.alpha_composite(im,(x,y));one=Image.new('L',land.size);one.paste(im.getchannel('A'),(x+3,y+6));shades=ImageChops.lighter(shades,one.filter(ImageFilter.GaussianBlur(6)).point(lambda p:round(p*.13)))
            placements.append(dict(center=[cx,cy],width=width,height=im.height))
        shadow=Image.new('RGBA',land.size,(30,40,28,0));shadow.putalpha(ImageChops.multiply(shades,allowed));overlay=Image.alpha_composite(shadow,forest)
        support=np.asarray(overlay.getchannel('A'))>0;assert not np.any(support&(np.asarray(allowed)==0))
        for k,im in [('forest',forest),('shadow',shadow),('overlay',overlay)]:im.save(out/f'{k}-{name}.png')
        records[name]=placements
    return records

def local(root,archive,chain_archive,conifer_archive,dense_archive,out):
    spec=json.loads((root/MANIFEST).read_text());cat=json.loads((root/spec['catalogue']).read_text())['resource'];raw=(root/cat['path']).read_bytes();assert sha(raw)==cat['sha256']
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None;p='review/'+spec['landscapeVariant']+'/';b=z.read(p+'carte.png');mask=z.read(p+'land-mask.png');h=z.read(p+'hill-overlay.png')
    with zipfile.ZipFile(chain_archive) as z:
        assert z.testzip() is None;m=z.read('chain-overlay.png')
    assert [sha(x) for x in (b,mask,h,m)]==[spec[k] for k in ('baseSha256','landMaskSha256','hillOverlaySha256','chainOverlaySha256')]
    base,land,hills,mountain=read(b).convert('RGBA'),read(mask),read(h),read(m)
    with zipfile.ZipFile(conifer_archive) as z:
        assert z.testzip() is None; c=z.read('overlay.png')
    assert sha(c)==spec['coniferOverlaySha256'];conifers=read(c)
    base=Image.alpha_composite(base,conifers)
    with zipfile.ZipFile(dense_archive) as z:
        assert z.testzip() is None; dense_raw=z.read('overlay-groupe.png')
    assert sha(dense_raw)==spec['denseOverlaySha256'];dense=read(dense_raw)
    base=Image.alpha_composite(base,dense)
    buf=io.BytesIO();base.save(buf,format='PNG');assert sha(buf.getvalue())==spec['denseBaseSha256']
    conifers=Image.alpha_composite(conifers,dense)
    records=compose(read(raw),land,mountain,hills,conifers,spec,out);result={}
    for name,placements in records.items():
        overlay=Image.open(out/f'overlay-{name}.png');reconstructed=Image.alpha_composite(Image.open(out/f'shadow-{name}.png'),Image.open(out/f'forest-{name}.png'));assert np.array_equal(np.asarray(overlay),np.asarray(reconstructed))
        final=Image.alpha_composite(base,overlay);changed=np.any(np.asarray(final)!=np.asarray(base),axis=2);support=np.asarray(overlay.getchannel('A'))>0
        assert not np.any(changed&~support) and not np.any(support&(np.asarray(land)==0))
        for r in (mountain,hills):assert not np.any(support&(np.asarray(r.getchannel('A'))>100))
        assert not np.any(support&(np.asarray(conifers.getchannel('A'))>0))
        for x,y in spec['anchors']:assert not np.any(support[max(0,y-12):y+13,max(0,x-12):x+13])
        final.save(out/f'carte-{name}.png');final.convert('RGB').resize((1116,1080),Image.Resampling.LANCZOS).save(out/f'apercu-{name}.jpg',quality=94)
        result[name]=dict(placements=placements,changed=int(changed.sum()),waterChanged=0,protectedChanged=0,mountainCoreChanged=0,hillCoreChanged=0,outsideAlphaChanged=0,previousForestSupportChanged=0)
    proof=dict(status='LOCAL_CANDIDATE',referenceCommit=spec['referenceCommit'],sourceSha256=sha(raw),records=result,outputs={p.name:sha(p.read_bytes()) for p in out.glob('*.png')})
    (out/'preuves.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof,indent=2))

def remote(root,commit,out):
    from scripts.world.v2.ter01 import exact_commit
    from scripts.portraits.v2.resolver import _blob,_json_blob,_resource
    from scripts.world.v2.relief_pilot import geometry
    from scripts.world.v2.compose_rel01_chain import remote as chain_remote
    from scripts.world.v2.compose_rel02_landscape import remote as landscape_remote
    from scripts.world.v2.compose_veg01_forest_abc_r2 import remote as conifer_remote
    from scripts.world.v2.compose_veg02_a_r2 import remote as dense_remote
    exact_commit(root,commit);spec=_json_blob(root,commit,MANIFEST);res=_json_blob(root,commit,spec['catalogue'])['resource'];_resource(root,commit,res,'RGBA',(1024,1024));raw=_blob(root,commit,res['path']);assert sha(raw)==res['sha256']
    land,anchors,geo=geometry(root,spec);assert [[round(x),round(y)] for x,y in anchors]==spec['anchors']
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp);chain_remote(root,spec['chainExecutionCommit'],p/'chain');m=(p/'chain/chain-overlay.png').read_bytes();assert sha(m)==spec['chainOverlaySha256']
        landscape_remote(root,spec['landscapeExecutionCommit'],p/'landscape');h=(p/'landscape'/spec['landscapeVariant']/'hill-overlay.png').read_bytes();assert sha(h)==spec['hillOverlaySha256']
        conifer_remote(root,spec['coniferExecutionCommit'],p/'conifers');c=(p/'conifers/overlay.png').read_bytes();assert sha(c)==spec['coniferOverlaySha256']
        dense_remote(root,spec['denseExecutionCommit'],p/'dense');dense_raw=(p/'dense/overlay-groupe.png').read_bytes();assert sha(dense_raw)==spec['denseOverlaySha256']
    protected_forest=Image.alpha_composite(read(c),read(dense_raw))
    records=compose(read(raw),land,read(m),read(h),protected_forest,spec,out);assert sha((out/'land-mask.png').read_bytes())==spec['landMaskSha256']
    (out/'preuves.json').write_text(json.dumps(dict(status='OVERLAY_CANDIDATE',executionCommit=commit,geometrySha256=geo,sourceSha256=sha(raw),records=records,outputs={p.name:sha(p.read_bytes()) for p in out.glob('*.png')}),indent=2)+'\n')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path('.'));p.add_argument('--archive',type=Path);p.add_argument('--chain-archive',type=Path);p.add_argument('--conifer-archive',type=Path);p.add_argument('--dense-archive',type=Path);p.add_argument('--commit');p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    if a.commit:remote(a.root,a.commit,a.output)
    elif a.archive and a.chain_archive and a.conifer_archive and a.dense_archive:local(a.root,a.archive,a.chain_archive,a.conifer_archive,a.dense_archive,a.output)
    else:p.error('Choose --commit or all four local archives')
