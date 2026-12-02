"""P08 candidate: extract existing artistic strands, offline registration, certified composition."""
from pathlib import Path
import argparse, hashlib, json, shutil
import numpy as np
from scipy.ndimage import label, binary_fill_holes
from PIL import Image, ImageDraw
from production_pipeline import ROOT, run, archive

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
parser=argparse.ArgumentParser();parser.add_argument('source',type=Path);args=parser.parse_args()
R=ROOT; A=R/'assets/portraits/species/human/male'; name='P08-v1'
base=A/'base/human-male-base-original.png'; digest=sha(base)
assert digest=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
src=Image.open(args.source).convert('RGB'); original=Image.open(base).convert('RGB')
assert src.size==original.size==(1254,1254)
# The proposed artistic image changed anatomy and is rejected as a portrait.
# Limit extraction to a manually traced local region, retain source RGB strands.
box=(440,485,805,665); crop=src.crop(box); rgb=np.array(crop); r,g,b=rgb.astype(float).transpose(2,0,1)
poly=[(20,144),(24,108),(39,81),(64,56),(99,37),(130,23),(152,20),(175,24),(186,30),(204,22),(230,20),(257,28),(286,42),(315,61),(336,86),(350,113),(351,143),(338,160),(317,154),(292,141),(265,132),(238,121),(213,110),(186,102),(158,115),(132,124),(103,135),(79,143),(51,157),(34,160)]
mask=Image.new('L',crop.size);ImageDraw.Draw(mask).polygon(poly,fill=255); region=np.array(mask)>0
strength=np.minimum(np.clip((182-r)/72,0,1),np.clip((135-g)/65,0,1)); strength*=region
labels,n=label(strength>.18); counts=np.bincount(labels.ravel());counts[0]=0; core=labels==counts.argmax(); filled=binary_fill_holes(core)
alpha=np.where(filled, np.maximum(strength,.90), 0);alpha[~region]=0
rgba=np.dstack((rgb,np.rint(alpha*255).astype('uint8')));rgba[rgba[:,:,3]==0]=0
native=Image.fromarray(rgba,'RGBA'); native=native.crop(native.getchannel('A').getbbox())
sd=A/'sources/facial-hair'/name;sd.mkdir(parents=True,exist_ok=False)
shutil.copyfile(args.source,sd/'P08-v1-source-rejected-as-portrait.png');native.save(sd/'P08-v1-native.png');mask.save(sd/'P08-v1-extraction-region.png')
fullmask=np.zeros((1254,1254),bool);fullmask[box[1]:box[3],box[0]:box[2]]=region
changed=np.any(np.array(src)!=np.array(original),axis=2)
profiles={'B01':(59,[272,269,266,267,266,269,272]),'B03':(75,[259,261,263,263,263,261,259]),'B07':(43,[264,260,256,256,256,260,264]),'B10':(65,None)}
cfg=json.loads((R/'scripts/portraits/production-manifests/P06-v2.json').read_text());cfg['component']=name
for f in cfg['faces']:
 ident=f['id'];w,edge=profiles[ident];patch=native.resize((w,round(native.height*w/native.width)),Image.Resampling.LANCZOS); v=Image.new('RGBA',(512,512));x=(512-w)//2
 if edge:
  for j in range(w):
   col=patch.crop((j,0,j+1,patch.height)); hits=np.flatnonzero(np.asarray(col.getchannel('A'))[:,0]>15)
   if hits.size:
    target=round(float(np.interp(j,np.linspace(0,w-1,len(edge)),edge)));v.paste(col,(x+j,target-int(hits[-1])))
 else:v.paste(patch,(x,253))
 for key,sub,im,suffix in [('component','parts',v,'layer'),('color_mask','masks',v.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{ident}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);im.save(p);f[key]=str(p.relative_to(R))
m=R/'scripts/portraits/production-manifests/P08-v1.json';m.write_text(json.dumps(cfg,indent=2)+'\n');out=R/'_bmad-output/test-artifacts/portraits/production/P08-v1';report=run(m,out)
assert sha(base)==digest
extra={'source_sha256':sha(args.source),'base_sha256':digest,'source_status':'rejected_as_portrait; isolated hair candidate BB-GFX-22; visual review required','source_rgb_preserved_native':True,'native_size':native.size,'native_sha256':sha(sd/'P08-v1-native.png'),'pixels_changed_outside_extraction_region_in_generated_source':int((changed&~fullmask).sum()),'crop':box,'polygon':poly,'profiles':profiles,'artistic_validation':'pending'}
(out/'extraction-audit.json').write_text(json.dumps(extra,indent=2)+'\n');archive(out)
print('EXTRACTION',extra);print('FACES',report['faces'])
