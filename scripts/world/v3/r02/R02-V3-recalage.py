from pathlib import Path
import hashlib, json, zipfile, io, collections
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFont
from scipy.ndimage import distance_transform_edt, binary_fill_holes, binary_closing, label, gaussian_filter
p=Path(__file__).parent
sha=lambda b:hashlib.sha256(b).hexdigest()
zpath=p/'files/github-actions-artifact-16684468299.zip'
assert sha(zpath.read_bytes())=='a9d983c1f679a7aebf0bad63cbb9085d4896f1b4310d89a626c5e827231f2a00'
with zipfile.ZipFile(zpath) as z:
 raw=z.read('lab/world/assets/geometry/pilot.mjs'); mr=z.read('lab/world/assets/manifest.json')
g=json.loads(raw.decode().split('export const pilot = ',1)[1].split(';',1)[0]); m=json.loads(mr)['assets']['RUN-R02-standard-map-default']; W,H=m['width'],m['height']; a,b,c,d,e,f=m['transform']
pt=lambda q:(a*q['x']+c*q['y']+e,b*q['x']+d*q['y']+f)
mask=Image.new('1',(W,H))
for s in g['surfaces']:
 shape=Image.new('1',(W,H))
 for ring in s['rings']:
  r=Image.new('1',(W,H)); ImageDraw.Draw(r).polygon([pt(q) for q in ring],fill=1); shape=ImageChops.logical_xor(shape,r)
 mask=ImageChops.logical_or(mask,shape)
with zipfile.ZipFile(p/'files/github-actions-artifact-16683288898.zip') as z:
 ref=Image.open(io.BytesIO(z.read('45/official-land-mask.png'))).convert('1'); assert np.array_equal(np.asarray(mask),np.asarray(ref)); ev=json.loads(z.read('45/composition-evidence.json')); assert ev['geometrySha256']==sha(raw)
basepath=p/'carte_fantastique_peinte_des_terres_sauvages.png'; base=Image.open(basepath).convert('RGB'); w,h=base.size
mask=mask.resize((w,h),Image.Resampling.NEAREST); L=np.asarray(mask); A=np.asarray(base); r,gg,bb=A.astype(float).transpose(2,0,1)
# Estimate natural sea from chromaticity, retaining only sizeable blue connected areas.
blue=(bb>r*1.22+8)&(gg>r*1.12+5)&(bb>gg*.94)
blue=binary_closing(blue,iterations=3); labs,n=label(blue); counts=np.bincount(labs.ravel()); sea=(counts[labs]>800)&(labs>0); source_land=~sea
# Keep unchanged artwork in compatible interiors. Extend nearest safe land by reflection into new land.
y,x=np.indices((h,w)); dl,il=distance_transform_edt(~(source_land & (distance_transform_edt(source_land)>8)),return_indices=True)
ry=np.clip(2*il[0]-y,0,h-1); rx=np.clip(2*il[1]-x,0,w-1); safe=source_land[ry,rx]; ry=np.where(safe,ry,il[0]); rx=np.where(safe,rx,il[1]); landfill=A[ry,rx]
# Pure open-sea crop, mirrored to avoid hard joins. No land from old coastline enters water layer.
# Select a sea-only patch automatically from the upper region using distance-to-land.
from scipy.ndimage import uniform_filter
score=uniform_filter(sea.astype(float),size=140); score[220:]=0; score[:70]=0; score[:,:70]=0; score[:,-70:]=0
cy,cx=np.unravel_index(score.argmax(),score.shape); patch=A[cy-65:cy+65,cx-65:cx+65]; assert sea[cy-65:cy+65,cx-65:cx+65].mean()>.995
# mirror periodic indexing, preserve texture; retain original sea far from coast where possible
idx=lambda q,n: np.minimum(q%(2*n),2*n-1-q%(2*n))
water=patch[idx(y+17,patch.shape[0]),idx(x+43,patch.shape[1])].astype(float)
ds=distance_transform_edt(sea); weight=np.clip((ds-12)/35,0,1)[...,None]; water=water*(1-weight)+A*weight
# Preserve existing land away from old shoreline, blend the reflected land near old coastline.
weight=np.clip(distance_transform_edt(source_land)/12,0,1)[...,None]; land=landfill*(1-weight)+A*weight
# Exact selection by official raster mask; subtle shore lighting on correct side only.
din=distance_transform_edt(L); dout=distance_transform_edt(~L)
coast=np.exp(-((din-1)/2.0)**2)[...,None]*.20; land=land*(1-coast)+np.array([210,193,131])*coast
shallow=np.exp(-dout/7)[...,None]*.32; water=water*(1-shallow)+np.array([37,130,142])*shallow
out=np.uint8(np.clip(np.where(L[...,None],land,water),0,255)); bg=Image.fromarray(out).convert('RGBA'); bg.save(p/'R02-V3-recale-fond.png'); mask.save(p/'R02-V3-recale-masque.png')
layerpath=p/'R02-V3-R2-calque.png'; layer=Image.open(layerpath).convert('RGBA'); assert layer.size==bg.size
proof0=json.loads((p/'R02-V3-R2-preuves.json').read_text()); assert proof0['geometrySha256']==sha(raw); assert proof0['backgroundSha256']==sha(basepath.read_bytes())
positions=[]
for q in g['destinations']:
 xx,yy=pt(q); xx*=w/W; yy*=h/H
 if 0<=xx<w and 0<=yy<h and q['category'] in ['M','V','P']: positions.append({'id':q['id'],'category':q['category'],'official':[q['x'],q['y']],'anchor':[xx,yy]})
assert len(positions)==len(proof0['destinations']) and all(q['id']==t['id'] and q['official']==t['official'] and q['category']==t['category'] and np.allclose(q['anchor'],t['anchor'],rtol=0,atol=1e-9) for q,t in zip(positions,proof0['destinations'])); bad=[q['id'] for q in positions if not L[min(h-1,int(q['anchor'][1])),min(w-1,int(q['anchor'][0]))]]
mont=Image.alpha_composite(bg,layer); mont.save(p/'R02-V3-recale-montage.png'); before=Image.alpha_composite(base.convert('RGBA'),layer)
# comparison made only from actual pixel data
thumb=(572,688); board=Image.new('RGB',(1184,748),'#f5f2e9'); D=ImageDraw.Draw(board); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
for i,(im,title) in enumerate([(before,'AVANT — paysage validé'),(mont,'APRÈS — masque officiel')]):
 xx=12+i*590; D.text((xx,13),title,font=font,fill='#222222'); board.paste(im.convert('RGB').resize(thumb,Image.Resampling.LANCZOS),(xx,45))
board.save(p/'R02-V3-recale-comparatif.png')
# quantify estimated mismatch before; exact compositing class after, not semantic guarantee
proof={'archive_sha256':sha(zpath.read_bytes()),'geometry_sha256':sha(raw),'manifest_sha256':sha(mr),'native_mask_matches_CI_45_official_mask':True,'native_dimensions':[W,H],'output_dimensions':[w,h],'official_land_pixels':int(L.sum()),'official_water_pixels':int((~L).sum()),'estimated_source_water_on_official_land':int((sea&L).sum()),'estimated_source_land_on_official_water':int((source_land&~L).sum()),'mask_selection_mismatch_pixels':int(np.count_nonzero(np.any(out!=np.uint8(np.clip(np.where(L[...,None],land,water),0,255)),axis=2))),'destinations':dict(collections.Counter(q['category'] for q in positions)),'anchors_identical':len(positions),'anchors_outside_official_land':bad,'destination_layer_sha256':sha(layerpath.read_bytes()),'sea_patch_fraction':float(sea[cy-65:cy+65,cx-65:cx+65].mean()),'caveat':'Source sea classification is heuristic; exact mask selection is not semantic or artistic validation.'}
(p/'R02-V3-recale-preuves.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False)); print(json.dumps(proof,indent=2))