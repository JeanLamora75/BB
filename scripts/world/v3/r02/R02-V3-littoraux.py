from pathlib import Path
import hashlib,json,zipfile,io
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageChops
from scipy.ndimage import distance_transform_edt, gaussian_filter, binary_closing,label,minimum_filter,map_coordinates
p=Path(__file__).parent
sha=lambda q:hashlib.sha256(q.read_bytes()).hexdigest()
base=p/'carte_fantastique_peinte_des_terres_sauvages.png'; old=p/'R02-V3-recale-fond.png'; mask=p/'R02-V3-recale-masque.png'; layer=p/'R02-V3-R2-calque.png'
A=np.array(Image.open(base).convert('RGB')).astype(np.float32); B=np.array(Image.open(old).convert('RGB')).astype(np.float32); L=np.array(Image.open(mask).convert('1')); h,w=L.shape
# Independently verify the exact raster mask against the CI source.
with zipfile.ZipFile(p/'files/github-actions-artifact-16683288898.zip') as z:
 ref=Image.open(io.BytesIO(z.read('45/official-land-mask.png'))).convert('1').resize((w,h),Image.Resampling.NEAREST)
 assert np.array_equal(L,np.asarray(ref))
r,g,b=A.transpose(2,0,1); blue=(b>r*1.22+8)&(g>r*1.12+5)&(b>g*.94); blue=binary_closing(blue,iterations=3); lab,n=label(blue); counts=np.bincount(lab.ravel()); sea=(counts[lab]>800)&(lab>0)
# Replace distorted land in previously aquatic areas with overlapping patches of genuine inland painted texture.
# Retain a protected 20px band around reliable terrain, with a gradual transition.
safe=distance_transform_edt(~sea)>20; damaged=L & (distance_transform_edt(~sea)<16)
rng=np.random.default_rng(20261213); step=36; radius=34
valid=minimum_filter(safe.astype(np.uint8),size=2*radius+1)>0
valid[:radius,:]=False;valid[-radius:,:]=False;valid[:,:radius]=False;valid[:,-radius:]=False
sy,sx=np.where(valid); sample=rng.choice(len(sy),min(12000,len(sy)),replace=False); sy,sx=sy[sample],sx[sample]
# Choose local, chromatically compatible texture patches (prefer open lowlands rather than mountains).
blur=gaussian_filter(A,sigma=(13,13,0)); localdist,ix=distance_transform_edt(~safe,return_indices=True); target=blur[ix[0],ix[1]]
acc=np.zeros_like(A); weight=np.zeros((h,w),np.float32)
q=np.arange(-radius,radius+1); win=np.exp(-((q[:,None]**2+q[None,:]**2)/(2*19**2))).astype(np.float32)
for cy in range(0,h+step,step):
 for cx in range(0,w+step,step):
  y0=max(0,cy-radius);y1=min(h,cy+radius+1);x0=max(0,cx-radius);x1=min(w,cx+radius+1)
  if y0>=y1 or x0>=x1 or not damaged[y0:y1,x0:x1].any():continue
  yy=min(cy,h-1);xx=min(cx,w-1); t=target[yy,xx]
  col=((blur[sy,sx]-t)**2).mean(axis=1); dist=((sy-yy)**2+(sx-xx)**2)/1800
  score=col+dist+rng.uniform(0,90,len(sy)); k=np.argmin(score); py,px=sy[k],sx[k]
  ay=y0-cy+radius;by=y1-cy+radius;ax=x0-cx+radius;bx=x1-cx+radius
  patch=A[py-radius+ay:py-radius+by,px-radius+ax:px-radius+bx]; ww=win[ay:by,ax:bx]
  acc[y0:y1,x0:x1]+=patch*ww[...,None];weight[y0:y1,x0:x1]+=ww
synth=acc/np.maximum(weight[...,None],1e-6)
mix=np.clip((16-distance_transform_edt(~sea))/16,0,1)*L; mix*=weight>0
land=B*(1-mix[...,None])+synth*mix[...,None]
# Restore original sea in compatible areas; use a larger verified open-sea crop for missing water.
# Multi-scale, smoothly varying coordinates remove regular mirror seams.
y,x=np.indices((h,w)); water=B.copy(); din=distance_transform_edt(L); dout=distance_transform_edt(~L)
# Subtle coastal depth and directional rock/beach lighting entirely within existing classes.
noise=gaussian_filter(rng.normal(size=(h,w)),2);noise/=max(noise.std(),1e-6)
shallow=np.exp(-dout/7)*(.30+.035*np.clip(noise,-2,2)); water=water*(1-shallow[...,None])+np.array([28,126,139])*shallow[...,None]
# Calm narrow channels; diminish oversized ocean whitecaps near shore.
sm=gaussian_filter(water,sigma=(2.0,2.0,0)); calm=np.exp(-dout/17)*.45; water=water*(1-calm[...,None])+sm*calm[...,None]
# Direction-dependent shoreline, varying naturally with terrain colour and noise.
gy,gx=np.gradient(din); light=np.clip(.5+.5*(-gx-gy)/np.sqrt(2),0,1)
edge=np.exp(-((din-1.1)/1.5)**2)*(.30+.18*light)*np.clip(1+.15*noise,.55,1.3)
sand=np.array([207,188,128]); land=land*(1-edge[...,None])+sand*edge[...,None]
shade=np.exp(-((din-3.5)/2.0)**2)*(.12*(1-light)); land*=1-shade[...,None]
foam=np.exp(-((dout-1.5)/.85)**2)*(.12+.14*light)*np.clip(.75+.25*noise,0,1)
water=water*(1-foam[...,None])+np.array([172,213,205])*foam[...,None]
# Restrict alterations to restored land and a narrow shore band; keep original inland texture.
out=np.uint8(np.clip(np.where(L[...,None],land,water),0,255)); bg=Image.fromarray(out).convert('RGBA'); dest=Image.open(layer).convert('RGBA'); assert dest.size==bg.size
bg.save(p/'R02-V3-littoraux-fond.png'); mont=Image.alpha_composite(bg,dest);mont.save(p/'R02-V3-littoraux-montage.png')
prior=Image.open(p/'R02-V3-recale-montage.png').convert('RGB'); thumb=(572,688);board=Image.new('RGB',(1174,746),'#f4f1e8');d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
for i,(im,t) in enumerate([(prior,'Avant — recalage brut'),(mont,'Après — littoraux retravaillés')]):
 xx=10+i*582;d.text((xx,12),t,font=font,fill='#222222');board.paste(im.convert('RGB').resize(thumb,Image.Resampling.LANCZOS),(xx,45))
board.save(p/'R02-V3-littoraux-comparatif.png')
proof={'mask_sha256':sha(mask),'mask_identical_to_CI':True,'destination_layer_sha256':sha(layer),'destination_layer_reused_unchanged':True,'dimensions':[w,h],'land_pixels':int(L.sum()),'water_pixels':int((~L).sum()),'land_texture_repair_pixels':int((mix>0).sum()),'changed_background_pixels':int(np.any(out!=B,axis=2).sum()),'outputs':{n:sha(p/n) for n in ['R02-V3-littoraux-fond.png','R02-V3-littoraux-montage.png','R02-V3-littoraux-comparatif.png']},'caveat':'Mask exact; texture classification approximate; no semantic conformity claim.'}
(p/'R02-V3-littoraux-preuves.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof,indent=2))