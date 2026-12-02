from pathlib import Path
import hashlib,json,shutil
from PIL import Image,ImageDraw,ImageChops
from production_pipeline import ROOT,run,archive,sha
A=ROOT/'assets/portraits/species/human/male'; name='P10-v2'
sdir=A/'sources/facial-hair'/name;sdir.mkdir(parents=True,exist_ok=True)
source=sdir/'P10-v2-source-rejected.png'
if not source.exists(): shutil.copyfile('/mnt/data/grille_comic_des_favoris_ajustés.png',source)
im=Image.open(source).convert('RGBA')
# Recover only the approved sideburn texture from face 1; full source is rejected as a portrait.
# Coordinates traced on a 4x inspection crop (210,205,410,335).
polys4=[[(90,36),(137,36),(135,75),(115,135),(132,205),(158,268),(177,325),(182,394),(180,432),(193,474),(165,457),(135,422),(109,376),(94,327),(91,290),(103,257),(108,217),(97,177),(92,125)],[(660,36),(736,36),(740,78),(722,124),(708,178),(711,220),(729,260),(742,305),(738,348),(724,397),(699,435),(661,468),(652,437),(660,389),(660,340),(645,294),(631,255),(641,217),(655,175),(669,120),(666,78)]]
polys=[[(210+round(x/4),205+round(y/4)) for x,y in p] for p in polys4]
native=Image.new('RGBA',im.size); patches=[]
for poly in polys:
 mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon(poly,fill=255)
 pix=im.load(); m=mask.load(); box=mask.getbbox()
 for y in range(box[1],box[3]):
  for x in range(box[0],box[2]):
   if m[x,y]:
    r,g,b,a=pix[x,y];m[x,y]=min(255,max(0,round((178-r)*255/45))) if g<113 else 0
 part=im.copy();part.putalpha(mask);native.alpha_composite(part)
 patch=part.crop(mask.getbbox()).resize((23,76),Image.Resampling.LANCZOS);patches.append(patch)
native.save(sdir/'P10-v2-native.png')
master=Image.new('RGBA',(512,512));master.alpha_composite(patches[0],(190,205));master.alpha_composite(patches[1],(299,205));master.save(sdir/'P10-v2-master.png')
cfg=json.loads((ROOT/'scripts/portraits/production-manifests/P09-v1.json').read_text());cfg.update(component=name)
for f in cfg['faces']:
 layer=master.copy(); cut=12 if f['id'] in ('B07','B10') else 0
 if cut:
  alpha=layer.getchannel('A'); gate=Image.new('L',(512,512),255);d=ImageDraw.Draw(gate);d.rectangle((0,0,511,205+cut-1),fill=0)
  for y in range(205+cut,205+cut+3):d.line((0,y,511,y),fill=round(255*(y-205-cut+1)/4))
  layer.putalpha(ImageChops.multiply(alpha,gate))
 for key,sub,im2,suffix in [('component','parts',layer,'layer'),('color_mask','masks',layer.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{f["id"]}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);im2.save(p);f[key]=str(p.relative_to(ROOT))
m=ROOT/'scripts/portraits/production-manifests'/f'{name}.json';m.write_text(json.dumps(cfg,indent=2)+'\n');out=ROOT/'_bmad-output/test-artifacts/portraits/production'/name;report=run(m,out)
base=A/'base/human-male-base-original.png';diff=ImageChops.difference(Image.open(base).convert('RGBA'),im);delta=Image.new('L',im.size)
for c in diff.split():delta=ImageChops.lighter(delta,c)
mask=Image.new('L',im.size,255);d=ImageDraw.Draw(mask)
for p in polys:d.polygon(p,fill=0)
audit={'source_sha256':sha(source),'source_status':'rejected full generated sheet; only isolated sideburns recovered under BB-GFX-22; original template edit not certified','outside_selection_changed_pixels':sum(ImageChops.multiply(delta,mask).histogram()[1:]),'selection_polygons':polys,'placement':[[190,205,23,76],[299,205,23,76]],'upper_trim_pixels':{'B01':0,'B03':0,'B07':12,'B10':12},'base_sha256':sha(base),'artistic_validation':'pending'}
(out/'extraction-audit.json').write_text(json.dumps(audit,indent=2));archive(out)
print(report['faces'],audit)
