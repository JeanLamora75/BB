from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageFilter
import hashlib,json,numpy as np,shutil
R=Path(__file__).resolve().parents[2]; A=R/'assets/portraits/species/human/male'; O=R/'_bmad-output/test-artifacts/portraits/production/SC16-v3'; S=A/'sources/markings/scars/SC16-v3'; L=A/'parts/markings/scars/candidates/SC16-v3'; M=A/'masks/markings/scars/candidates/SC16-v3'
for p in (O,S,L,M):p.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
previous=A/'sources/markings/scars/SC16-v2'
basep=A/'base/human-male-base-original.png'; assert sha(basep)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
inputs={basep:sha(basep)}; base=Image.open(basep).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
# Source-derived relief stamps, deliberately irregular spacing and varied dimensions.
points=[(218,230,10),(232,241,8),(219,251,9),(211,243,7),(226,260,7),(299,231,10),(283,242,8),(309,246,9),(291,255,7),(302,261,9),
(204,222,6),(211,232,7),(223,239,5),(205,254,8),(216,263,7),(230,270,6),(238,252,5),(200,239,5),(215,276,6),(225,282,5),(239,234,5),(206,267,5),
(312,225,7),(305,238,6),(294,242,5),(315,256,7),(302,272,8),(289,268,6),(280,253,5),(318,237,5),(309,281,6),(294,284,5),(279,233,6),(316,269,5),
(208,181,6),(216,170,7),(205,193,5),(223,182,5),(233,161,7),(244,174,6),(255,155,8),(267,165,5),(278,177,7),(288,160,6),(300,174,8),(310,185,6),(307,196,5),(289,189,5),(237,187,5),(263,184,6),(251,195,5),(277,151,5),(226,151,5),(292,148,5)]
master=Image.new('RGBA',(512,512));
for j,(x,y,w) in enumerate(points):
 p=previous/f'relief-{j%10+1:02}.png'; inputs[p]=sha(p); patch=Image.open(p).convert('RGBA').resize((w,w),Image.Resampling.LANCZOS); patch.putalpha(patch.getchannel('A').point(lambda a:min(220,round(a*1.35)))); master.alpha_composite(patch,(x-w//2,y-w//2))
master.save(S/'master-relief.png')
faces=[('E02','S04','N05','B04','C01'),('E04','S03','N07','B03','C06-v2'),('E06','S08','N09','B08','C11'),('E11','S10','N01','B10','C12-v6')];rows=[];sheet=Image.new('RGB',(1024,1064),'#ededed');d=ImageDraw.Draw(sheet);details=Image.new('RGB',(800,640),'#ededed');dd=ImageDraw.Draw(details)
for i,ids in enumerate(faces):
 layers={}
 for k,v in zip(('eyes','eyebrows','noses','mouths','hair'),ids):
  p=A/'parts'/k/(v+'-layer.png');inputs[p]=sha(p);layers[k]=Image.open(p).convert('RGBA');assert layers[k].size==(512,512)
 face=base.copy();prot=Image.new('L',(512,512))
 for k in ('eyes','eyebrows','noses','mouths'):
  face.alpha_composite(layers[k]);prot=ImageChops.lighter(prot,layers[k].getchannel('A'))
 prot=prot.point([0]+[255]*255);scar=master.copy();scar.putalpha(ImageChops.multiply(scar.getchannel('A'),ImageChops.invert(prot)));ref=face.copy();ref.alpha_composite(layers['hair']);result=face.copy();result.alpha_composite(scar);result.alpha_composite(layers['hair']);diff=ImageChops.difference(ref,result);support=scar.getchannel('A').point([0]+[255]*255);assert all(not ImageChops.multiply(ch,ImageChops.invert(support)).getbbox() for ch in diff.split());assert all(not ImageChops.multiply(ch,prot).getbbox() for ch in diff.split());changed=int(np.any(np.asarray(diff)!=0,axis=2).sum());assert changed>0
 ident=f'F{i+1:02}';scar.save(L/f'SC16-{ident}-layer.png');scar.getchannel('A').save(M/f'SC16-{ident}-alpha.png');result.save(O/f'SC16-{ident}.png');ref.save(O/f'SC16-{ident}-reference.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),' / '.join(ids),fill='black');dx=i%2*400;dy=i//2*320;details.paste(result.crop((175,150,337,300)).resize((324,300)),(dx+38,dy));dd.text((dx+38,dy+302),' / '.join(ids),fill='black');rows.append(dict(id=ident,components=ids,changed=changed,outside_changed=0,protected_changed=0))
assert all(sha(p)==v for p,v in inputs.items());sheet.save(O/'assemblages.png');details.save(O/'details.png');(O/'audit.json').write_text(json.dumps(dict(status='candidate',source_edit_conformity=False,source_note='Reuses ten source-derived SC16-v2 relief patches; 54 placements, no new AI, no source RGB skin imported. Original source edit nonconforming. Skin-tone compatibility not homologated.',faces=rows,inputs={str(p.relative_to(R)):v for p,v in inputs.items()}),indent=2));print(rows)
