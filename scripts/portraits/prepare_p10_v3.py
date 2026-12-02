from pathlib import Path
import json,shutil
from PIL import Image,ImageDraw,ImageFilter,ImageChops
from production_pipeline import ROOT,run,archive,sha
A=ROOT/'assets/portraits/species/human/male'; name='P10-v3'
sdir=A/'sources/facial-hair'/name;sdir.mkdir(parents=True,exist_ok=True)
source=A/'sources/facial-hair/P10-v2/P10-v2-source-rejected.png'
im=Image.open(source).convert('RGBA')
# Trace both complete hair silhouettes on the approved crop, no RGB threshold.
polys4=[[(100,100),(142,100),(139,147),(126,183),(139,222),(160,267),(174,314),(178,360),(174,398),(177,439),(193,474),(165,457),(135,429),(110,390),(96,347),(91,307),(93,269),(104,236),(109,210),(100,181),(95,143)],[(657,100),(715,100),(711,143),(700,180),(690,210),(702,247),(717,284),(731,322),(731,362),(722,399),(702,430),(679,453),(650,475),(659,438),(665,403),(665,367),(657,328),(647,290),(641,255),(641,220),(651,184),(660,145)]]
polys=[[(210+round(x/4),205+round(y/4)) for x,y in p] for p in polys4]
native=Image.new('RGBA',im.size); patches=[]
for poly in polys:
 mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon(poly,fill=255); mask=mask.filter(ImageFilter.GaussianBlur(.45)); part=im.copy();part.putalpha(mask);native.alpha_composite(part);patch=part.crop(mask.getbbox());patches.append(patch.resize((31,87),Image.Resampling.LANCZOS))
native.save(sdir/f'{name}-native.png');shutil.copyfile(source,sdir/f'{name}-source-rejected.png')
master=Image.new('RGBA',(512,512));master.alpha_composite(patches[0],(190,210));master.alpha_composite(patches[1],(291,210));master.save(sdir/f'{name}-master.png')
cfg=json.loads((ROOT/'scripts/portraits/production-manifests/P10-v2.json').read_text());cfg.update(component=name)
for f in cfg['faces']:
 layer=master.copy();cut=10 if f['id'] in ('B07','B10') else 0
 if cut:
  gate=Image.new('L',(512,512),255);d=ImageDraw.Draw(gate);d.rectangle((0,0,511,210+cut-1),fill=0)
  for y in range(210+cut,210+cut+3):d.line((0,y,511,y),fill=round(255*(y-210-cut+1)/4))
  layer.putalpha(ImageChops.multiply(layer.getchannel('A'),gate))
 for key,sub,im2,suffix in [('component','parts',layer,'layer'),('color_mask','masks',layer.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{f["id"]}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);im2.save(p);f[key]=str(p.relative_to(ROOT))
m=ROOT/'scripts/portraits/production-manifests'/f'{name}.json';m.write_text(json.dumps(cfg,indent=2)+'\n');out=ROOT/'_bmad-output/test-artifacts/portraits/production'/name;report=run(m,out)
(out/'extraction-audit.json').write_text(json.dumps({'source_sha256':sha(source),'source_status':'rejected generated portrait sheet; hair recovery candidate only','selection_polygons':polys,'placement':[[190,210,31,87],[291,210,31,87]],'upper_trim_pixels':{'B01':0,'B03':0,'B07':10,'B10':10},'RGB_threshold':False,'artistic_validation':'pending'},indent=2));archive(out)
