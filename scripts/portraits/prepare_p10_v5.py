import json, shutil
from PIL import Image, ImageChops, ImageDraw
from production_pipeline import ROOT, run, archive, sha
A=ROOT/'assets/portraits/species/human/male'; name='P10-v5'
prev=A/'sources/facial-hair/P10-v4'; sdir=A/'sources/facial-hair'/name; sdir.mkdir(parents=True,exist_ok=True)
source=prev/'P10-v4-native.png'; im=Image.open(source); assert im.mode=='RGBA'
base=A/'base/human-male-base-original.png'; assert sha(base)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
# Original jaw landmarks: image-left angle (200,290), halfway (231,307); mirrored right.
master=Image.new('RGBA',(512,512)); positions=[]
for i,x in enumerate((193,280)):
 half=im.crop((i*im.width//2,0,(i+1)*im.width//2,im.height)); patch=half.crop(half.getchannel('A').getbbox()).resize((39,96),Image.Resampling.LANCZOS)
 master.alpha_composite(patch,(x,210)); positions.append((x,210,39,96))
master.save(sdir/f'{name}-master.png')
cfg=json.loads((ROOT/'scripts/portraits/production-manifests/P10-v4.json').read_text());cfg['component']=name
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
(out/'extraction-audit.json').write_text(json.dumps({'source_sha256':sha(source),'source_path':str(source.relative_to(ROOT)),'source_status':'isolated V4 source, not direct template edit','placement':positions,'jaw_landmarks':[[200,290],[231,307],[312,290],[281,307]],'upper_trim_pixels':{'B01':0,'B03':0,'B07':8,'B10':8},'artistic_validation':'pending'},indent=2));archive(out)
