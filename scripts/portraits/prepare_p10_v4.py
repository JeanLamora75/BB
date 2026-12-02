from pathlib import Path
import json, shutil
from PIL import Image, ImageChops, ImageDraw
from production_pipeline import ROOT, run, archive, sha
A=ROOT/'assets/portraits/species/human/male'; name='P10-v4'
sdir=A/'sources/facial-hair'/name; sdir.mkdir(parents=True,exist_ok=True)
source=sdir/'P10-v4-source.png'
if not source.exists(): shutil.copyfile('/mnt/data/a_transparent_background_png_art_image_checkerboa.png',source)
im=Image.open(source); assert im.mode=='RGBA'
base=A/'base/human-male-base-original.png'; assert sha(base)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
# Remove only negligible alpha noise; no RGB threshold, no manual contour cutting.
native=im.copy(); native.putalpha(im.getchannel('A').point(lambda a: a if a>5 else 0)); native.save(sdir/f'{name}-native.png')
patches=[]; boxes=[]
for half in (native.crop((0,0,native.width//2,native.height)),native.crop((native.width//2,0,native.width,native.height))):
 box=half.getchannel('A').getbbox(); boxes.append(box); patch=half.crop(box); patches.append(patch.resize((33,round(patch.height*33/patch.width)),Image.Resampling.LANCZOS))
master=Image.new('RGBA',(512,512)); positions=[]
for patch,x in zip(patches,(190,289)):
 y=269-patch.height; master.alpha_composite(patch,(x,y)); positions.append([x,y,patch.width,patch.height])
master.save(sdir/f'{name}-master.png')
cfg=json.loads((ROOT/'scripts/portraits/production-manifests/P09-v1.json').read_text());cfg.update(component=name,slot='sideburns')
for f in cfg['faces']:
 layer=master.copy(); cut=8 if f['id'] in ('B07','B10') else 0
 if cut:
  gate=Image.new('L',(512,512),255); d=ImageDraw.Draw(gate)
  for x,y,w,h in positions:
   d.rectangle((x,y,x+w-1,y+cut-1),fill=0)
   for dy in range(3): d.line((x,y+cut+dy,x+w-1,y+cut+dy),fill=round(255*(dy+1)/4))
  layer.putalpha(ImageChops.multiply(layer.getchannel('A'),gate))
 for key,sub,img,suffix in [('component','parts',layer,'layer'),('color_mask','masks',layer.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{f["id"]}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);img.save(p);f[key]=str(p.relative_to(ROOT))
m=ROOT/'scripts/portraits/production-manifests'/f'{name}.json';m.write_text(json.dumps(cfg,indent=2)+'\n');out=ROOT/'_bmad-output/test-artifacts/portraits/production'/name;report=run(m,out)
(out/'extraction-audit.json').write_text(json.dumps({'source_sha256':sha(source),'source_status':'new isolated artistic source inspired by supplied photo; not direct template edit, candidate exception requiring approval','alpha_cleanup_max':5,'RGB_threshold':False,'placement':positions,'upper_trim_pixels':{'B01':0,'B03':0,'B07':8,'B10':8},'artistic_validation':'pending'},indent=2));archive(out)
print(positions,report['faces'])
