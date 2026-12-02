from pathlib import Path
import hashlib,json,shutil
from PIL import Image,ImageDraw,ImageChops,ImageOps
from production_pipeline import ROOT,run,archive
A=ROOT/'assets/portraits/species/human/male'; name='P09-v1'
sdir=A/'sources/facial-hair'/name;sdir.mkdir(parents=True,exist_ok=True)
source=sdir/'P09-v1-source.png'
if not source.exists(): shutil.copyfile('/mnt/data/a_highly_detailed_comic_style_illustration_identic.png',source)
im=Image.open(source).convert('RGBA'); base=Image.open(A/'base/human-male-base-original.png').convert('RGBA')
# Local hand-traced selection of visible hair only; exclude ears and head outline.
polys=[[(378,325),(393,309),(410,321),(425,351),(425,390),(421,429),(427,469),(423,491),(411,484),(402,458),(397,418),(393,386),(384,361)],[(874,325),(859,309),(842,321),(827,351),(827,390),(831,429),(825,469),(829,491),(841,484),(850,458),(855,418),(859,386),(868,361)]]
layer=Image.new('RGBA',(512,512)); native=Image.new('RGBA',im.size)
for i,poly in enumerate(polys):
 mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon(poly,fill=255)
 # Keep dark illustrated strands; exclude bright orange skin. Preserve source RGB.
 pix=im.load(); m=mask.load(); box=mask.getbbox()
 for y in range(box[1],box[3]):
  for x in range(box[0],box[2]):
   if m[x,y]:
    r,g,b,a=pix[x,y]; m[x,y]=min(255,max(0,round((155-r)*255/65))) if g<105 else 0
 part=im.copy();part.putalpha(mask); native.alpha_composite(part)
 patch=part.crop(mask.getbbox()); patch=patch.resize((13,35),Image.Resampling.LANCZOS)
 layer.alpha_composite(patch,(190 if i==0 else 309,211))
native.save(sdir/'P09-v1-native.png');layer.save(sdir/'P09-v1-master.png')
cfg=json.loads((ROOT/'scripts/portraits/production-manifests/P06-v2.json').read_text());cfg.update(component=name,slot='sideburns')
for f in cfg['faces']:
 for key,sub,im2,suffix in [('component','parts',layer,'layer'),('color_mask','masks',layer.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{f["id"]}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);im2.save(p);f[key]=str(p.relative_to(ROOT))
m=ROOT/'scripts/portraits/production-manifests'/f'{name}.json';m.write_text(json.dumps(cfg,indent=2)+'\n');out=ROOT/'_bmad-output/test-artifacts/portraits/production'/name;report=run(m,out)
comparison=ImageChops.difference(base,Image.open(source).convert('RGBA')); outside=Image.new('L',base.size,255);d=ImageDraw.Draw(outside)
for poly in polys:d.polygon(poly,fill=0)
changed=Image.new('L',base.size)
for c in comparison.split():changed=ImageChops.lighter(changed,c)
audit={'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'source_outside_selection_changed_pixels':sum(ImageChops.multiply(changed,outside).histogram()[1:]),'source_status':'rejected as portrait; isolated hair candidate only','selection_polygons':polys,'placement':[[190,211,13,35],[309,211,13,35]],'artistic_validation':'pending'}
(out/'extraction-audit.json').write_text(json.dumps(audit,indent=2));archive(out);print(report['faces'],audit)
