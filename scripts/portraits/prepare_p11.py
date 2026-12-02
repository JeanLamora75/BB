import json, hashlib, shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops, ImageFilter
from production_pipeline import ROOT, run, archive
A=ROOT/'assets/portraits/species/human/male'; name='P11-v1'
sdir=A/'sources/facial-hair'/name;sdir.mkdir(parents=True,exist_ok=True)
src=sdir/(name+'-source.png'); shutil.copyfile('/mnt/data/a_detailed_comic_style_illustration_matching_the_p.png',src)
im=Image.open(src).convert('RGBA'); base=Image.open(A/'base/human-male-base-original.png').convert('RGBA'); print('size',im.size)
# Manually traced local boundary of the goatee, exclude jaw outline and neck hatch marks.
poly=[(540,715),(544,704),(560,695),(582,689),(602,678),(613,673),(625,670),(638,675),(650,685),(673,690),(693,699),(704,710),(709,725),(704,746),(694,766),(677,785),(658,803),(641,823),(627,839),(617,832),(605,817),(590,800),(570,783),(555,764),(546,742)]
mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon(poly,fill=255)
pix=im.load(); m=mask.load(); box=mask.getbbox()
for y in range(box[1],box[3]):
 for x in range(box[0],box[2]):
  if m[x,y]:
   r,g,b,a=pix[x,y];m[x,y]=min(255,max(0,round((190-r)*255/65))) if g<135 else 0
native=im.copy();native.putalpha(mask);native.save(sdir/(name+'-native.png'))
patch=native.crop(mask.getbbox());patch=patch.resize((46,45),Image.Resampling.LANCZOS)
layer=Image.new('RGBA',(512,512));layer.alpha_composite(patch,(233,284));layer.save(sdir/(name+'-master.png'))
cfg=json.loads((ROOT/'scripts/portraits/production-manifests/P06-v2.json').read_text());cfg.update(component=name,slot='beard')
for f in cfg['faces']:
 for key,sub,im2,suffix in [('component','parts',layer,'layer'),('color_mask','masks',layer.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{f["id"]}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);im2.save(p);f[key]=str(p.relative_to(ROOT))
m=ROOT/'scripts/portraits/production-manifests'/f'{name}.json';m.write_text(json.dumps(cfg,indent=2)+'\n');out=ROOT/'_bmad-output/test-artifacts/portraits/production'/name;report=run(m,out)
comparison=ImageChops.difference(base,im.resize(base.size));outside=Image.new('L',im.size,255);ImageDraw.Draw(outside).polygon(poly,fill=0);outside=outside.resize(base.size,Image.Resampling.NEAREST);changed=Image.new('L',base.size)
for c in comparison.split():changed=ImageChops.lighter(changed,c)
audit={'source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'source_outside_selection_changed_pixels':sum(ImageChops.multiply(changed,outside).histogram()[1:]),'source_status':'rejected as portrait; isolated hair candidate only','selection_polygon':poly,'placement':[233,284,46,45],'artistic_validation':'pending'}
(out/'extraction-audit.json').write_text(json.dumps(audit,indent=2));archive(out);print(report['faces'],audit)
