"""VEG01 forest R2: remote adaptation of the approved local Pillow recipe.
Only immutable inputs and transparent layers are produced remotely.
The locally qualified WM-UX03 background is not reconstructed or substituted.
"""
import argparse, hashlib, io, json, tempfile
from pathlib import Path
import numpy as np
from PIL import Image,ImageChops,ImageFilter,ImageDraw
from scripts.world.v2.ter01 import exact_commit, resolve_terrain
from scripts.portraits.v2.resolver import _blob,_json_blob,_resource
from scripts.world.v2.relief_pilot import geometry
from scripts.world.v2.compose_rel01_chain import remote as chain_remote
from scripts.world.v2.compose_rel02_landscape import remote as landscape_remote
MANIFEST='scripts/world/v2/manifests/veg01-forest-abc-r2.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def read(b):return Image.open(io.BytesIO(b)).copy()

def compose(sprites,texture,land,mountain,hills,spec,targets,out):
 W,H=land.size
 protection=Image.new('L',land.size,255);dr=ImageDraw.Draw(protection)
 for x,y in spec['anchors']:dr.rectangle((x-12,y-12,x+12,y+12),fill=0)
 allowed=ImageChops.multiply(protection,land.filter(ImageFilter.MinFilter(19)))
 for r in (mountain,hills):allowed=ImageChops.multiply(allowed,Image.fromarray(np.uint8(np.asarray(r.getchannel('A'))<=100)*255))
 safe=np.asarray(allowed.filter(ImageFilter.MinFilter(5)))>0
 # The approved local placement, scaling and blending algorithms are unchanged.
 def scaled(k,w):
  s=sprites[k].crop(sprites[k].getbbox());im=s.resize((w,round(s.height*w/s.width)),Image.Resampling.LANCZOS);a=im.getchannel('A');raw=np.asarray(a,dtype=np.float32)/255;rgb=np.asarray(im,dtype=np.float32)[:,:,:3];grass=np.clip((rgb[:,:,0]-65)/75,0,1)*np.clip((rgb[:,:,1]-rgb[:,:,2]-8)/45,0,1);yy=np.linspace(0,1,im.height,dtype=np.float32)[:,None];inner=np.asarray(a.filter(ImageFilter.MinFilter(11)).filter(ImageFilter.GaussianBlur(2)),dtype=np.float32)/255;strength=.9*grass*np.clip((yy-.55)/.45,0,1);im.putalpha(Image.fromarray(np.uint8(np.rint((raw*(1-strength)+np.minimum(raw,inner)*strength)*255))));return im
 occ=np.zeros((H,W),bool);placements=[];skipped=[]; offsets=sorted((dx*dx+dy*dy,dy,dx) for dy in range(-96,97,8) for dx in range(-96,97,8))
 for k,cx,cy,w in targets:
  found=None
  for width in sorted({max(60,round(w*f)) for f in (1,.85,.72,.58)},reverse=True):
   im=scaled(k,width);a=np.asarray(im.getchannel('A'));hh,ww=a.shape;core=a>100;n=core.sum();candidates=[]
   for dist,dy,dx in offsets:
    x=cx+dx-ww//2;y=cy+dy-hh//2
    if x<0 or y<0 or x+ww>W or y+hh>H or np.any((a>0)&~safe[y:y+hh,x:x+ww]):continue
    overlap=float(np.count_nonzero(core&occ[y:y+hh,x:x+ww])/n)
    if overlap>.50:continue
    score=dist+max(0,overlap-.36)*16000 - min(overlap,.23)*4500
    candidates.append((score,dist,y,x,overlap))
    if dist>min(t[0] for t in candidates):break
   if candidates:
    _,_,y,x,ov=min(candidates);occ[y:y+hh,x:x+ww]|=core;found=(k,x,y,im,ov,[cx,cy,w]);break
  if found:placements.append(found)
  else:skipped.append([k,cx,cy,w]);print('SKIPPED',k,cx,cy,w,flush=True)
 forest=Image.new('RGBA',land.size); shade=Image.new('L',land.size);groundmask=Image.new('L',land.size);records=[]
 for k,x,y,im,ov,target in sorted(placements,key=lambda p:p[2]+p[3].height):
  forest.alpha_composite(im,(x,y))
  pad=64; bx=max(0,x+3-pad);by=max(0,y+6-pad);ex=min(W,x+3+im.width+pad);ey=min(H,y+6+im.height+pad)
  box=(bx,by,ex,ey);one=Image.new('L',(ex-bx,ey-by));one.paste(im.getchannel('A'),(x+3-bx,y+6-by))
  sh=one.filter(ImageFilter.GaussianBlur(6)).point(lambda p:round(p*.13));shade.paste(ImageChops.lighter(shade.crop(box),sh),(bx,by))
  gm=one.filter(ImageFilter.MaxFilter(19)).filter(ImageFilter.GaussianBlur(15)).point(lambda p:round(p*(.31 if k=='A' else .22 if k=='B' else .09)));groundmask.paste(ImageChops.lighter(groundmask.crop(box),gm),(bx,by))
  records.append(dict(resource=k,target=target,center=[x+im.width//2,y+im.height//2],width=im.width,height=im.height,overlap=ov))
 shadow=Image.new('RGBA',land.size,(30,40,28,0));shadow.putalpha(ImageChops.multiply(shade,allowed)); tex=texture.convert('RGB').resize((512,512),Image.Resampling.LANCZOS);ground=Image.new('RGBA',land.size)
 for y in range(0,H,512):
  for x in range(0,W,512):ground.paste(tex,(x,y))
 ground.putalpha(ImageChops.multiply(groundmask,allowed));overlay=Image.alpha_composite(Image.alpha_composite(ground,shadow),forest)
 support=np.asarray(overlay.getchannel('A'))>0
 assert not np.any(support&(np.asarray(allowed)==0));assert not np.any(support&(np.asarray(land)==0))
 for r in (mountain,hills):assert not np.any(support&(np.asarray(r.getchannel('A'))>100))
 for x,y in spec['anchors']:assert not np.any(support[max(0,y-12):y+13,max(0,x-12):x+13])
 out.mkdir(parents=True,exist_ok=False)
 for n,im in [('forest',forest),('shadow',shadow),('understory',ground),('overlay',overlay),('land-mask',land)]:im.save(out/(n+'.png'))
 assert np.array_equal(np.asarray(Image.alpha_composite(Image.alpha_composite(Image.open(out/'understory.png'),Image.open(out/'shadow.png')),Image.open(out/'forest.png'))),np.asarray(overlay))
 return records,skipped

def remote(root,commit,out):
 exact_commit(root,commit);m=_json_blob(root,commit,MANIFEST);source=m['sourceCommit'];exact_commit(root,source)
 spec=_json_blob(root,source,m['geometryManifest'])
 sprites={}
 for k in 'ABC':
  res=_json_blob(root,source,f'scripts/world/v2/catalogues/veg01-{k.lower()}-r2.json')['resource']
  assert res['id']==f'VEG01-{k}-R2' and res['sha256']==m['refs'][k]
  _resource(root,source,res,'RGBA',(1024,1024));raw=_blob(root,source,res['path']);assert sha(raw)==m['refs'][k];sprites[k]=read(raw).convert('RGBA')
 _,_,raw,texture=resolve_terrain(root,source,'TER02-A');assert sha(raw)==m['refs']['TER02']
 land,anchors,geo=geometry(root,spec);assert [[round(x),round(y)] for x,y in anchors]==spec['anchors']
 assert list(land.size)==spec['size']
 with tempfile.TemporaryDirectory() as tmp:
  p=Path(tmp);chain_remote(root,spec['chainExecutionCommit'],p/'chain');mb=(p/'chain/chain-overlay.png').read_bytes();assert sha(mb)==spec['chainOverlaySha256']
  landscape_remote(root,spec['landscapeExecutionCommit'],p/'landscape');hb=(p/'landscape'/spec['landscapeVariant']/'hill-overlay.png').read_bytes();assert sha(hb)==spec['hillOverlaySha256']
 records,skipped=compose(sprites,texture,land,read(mb),read(hb),spec,m['targets'],out)
 assert len(records)==40 and [sum(r['resource']==k for r in records) for k in 'ABC']==[10,11,19]
 assert skipped==[['B',520,376,125]]
 hashes={p.name:sha(p.read_bytes()) for p in out.glob('*.png')}
 assert hashes['land-mask.png']==spec['landMaskSha256']
 for n,h in m['outputs'].items():assert hashes[n]==h,(n,hashes[n],h)
 proof=dict(status='OVERLAY_CANDIDATE',executionCommit=commit,sourceCommit=source,geometrySha256=geo,sources=m['refs'],placements=records,skipped=skipped,outputs=hashes,waterSupport=0,destinationsProtected=35,reliefCoreSupport=0)
 (out/'preuves.json').write_text(json.dumps(proof,indent=2)+'\n')
 print(json.dumps(proof,indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path('.'));p.add_argument('--commit',required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();remote(a.root,a.commit,a.output)
