from pathlib import Path
import json, hashlib, shutil
from PIL import Image
from production_pipeline import ROOT, run, archive
from adaptive_v2 import compose
R=ROOT; A=R/'assets/portraits/species/human/male'; name='P07-v2'
source=Path('/mnt/data/P07-v2-native-extraction.png')
source_dir=A/'sources/facial-hair'/name;source_dir.mkdir(parents=True,exist_ok=True)
native=source_dir/'P07-v2-native.png';shutil.copyfile(source,native)
shutil.copyfile('/mnt/data/homme_musclé_chauve_à_moustache_classique.png',source_dir/'P07-v2-source-rejected-as-portrait.png')
crop=Image.open(native).convert('RGBA');crop=crop.crop(crop.getchannel('A').getbbox())
cfg=json.loads((R/'scripts/portraits/production-manifests/P06-v2.json').read_text());cfg['component']=name
profiles={'B01':(59,[272,269,266,267,266,269,272]),'B03':(75,[259,261,263,263,263,261,259]),'B07':(43,[264,260,256,256,256,260,264]),'B10':(65,None)}
for f in cfg['faces']:
 b=f['id'];w,edge=profiles[b];patch=crop.resize((w,round(crop.height*w/crop.width)),Image.Resampling.LANCZOS); v=Image.new('RGBA',(512,512));x=(512-w)//2
 if edge:
  for j in range(w):
   col=patch.crop((j,0,j+1,patch.height)); hits=[i for i,a in enumerate(col.getchannel('A').getdata()) if a>15]
   if hits:
    t=j*6/(w-1); k=min(5,int(t));target=round(edge[k]+(edge[k+1]-edge[k])*(t-k));v.paste(col,(x+j,target-hits[-1]))
 else:v.paste(patch,(x,253))
 for key,sub,im,suffix in [('component','parts',v,'layer'),('color_mask','masks',v.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{b}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);im.save(p);f[key]=str(p.relative_to(R))
m=R/'scripts/portraits/production-manifests/P07-v2.json';m.write_text(json.dumps(cfg,indent=2));out=R/'_bmad-output/test-artifacts/portraits/production/P07-v2';report=run(m,out);archive(out)
print(report['faces'])
