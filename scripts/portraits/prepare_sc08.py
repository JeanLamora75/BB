from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageOps
import hashlib,json
R=Path(__file__).resolve().parents[2]; A=R/'assets/portraits/species/human/male'; O=R/'_bmad-output/test-artifacts/portraits/production/SC08-v1'; S=A/'sources/markings/scars/SC08-v1'; L=A/'parts/markings/scars/candidates/SC08-v1'; M=A/'masks/markings/scars/candidates/SC08-v1'
for p in (O,S,L,M):p.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
basep=A/'base/human-male-base-original.png'; assert sha(basep)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
source=A/'sources/markings/scars/SC03-v2/native.png'; inputs={basep:sha(basep),source:sha(source)}
base=Image.open(basep).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
patch=Image.open(source).convert('RGBA').resize((26,14),Image.Resampling.LANCZOS).rotate(16,resample=Image.Resampling.BICUBIC,expand=True);patch=ImageOps.flip(patch.crop(patch.getchannel('A').getbbox())); second=patch.resize((patch.width-4,patch.height-3),Image.Resampling.LANCZOS);third=patch.resize((patch.width-7,patch.height-4),Image.Resampling.LANCZOS);patch.save(S/'native-scaled.png')
faces=[('E02','S04','N08','B04','C12-v6'),('E09','S09','N02','B06','C03'),('E11','S10','N07','B08','C05'),('E05','S05','N03','B10','C13')]; rows=[]; sheet=Image.new('RGB',(1024,1064),'#ededed'); d=ImageDraw.Draw(sheet); details=Image.new('RGB',(800,640),'#ededed');dd=ImageDraw.Draw(details)
for i,ids in enumerate(faces):
 layers={};
 for k,v in zip(('eyes','eyebrows','noses','mouths','hair'),ids):
  p=A/'parts'/k/(v+'-layer.png');inputs[p]=sha(p);layers[k]=Image.open(p).convert('RGBA');assert layers[k].size==(512,512)
 face=base.copy()
 for k in ('eyes','eyebrows','noses','mouths'):face.alpha_composite(layers[k])
 # Three cheek scars descend outward from nose toward jaw.
 scar=Image.new('RGBA',(512,512));scar.paste(patch,(282,235));scar.alpha_composite(second,(285,246));scar.alpha_composite(third,(288,257));prot=ImageChops.lighter(layers['eyes'].getchannel('A'),layers['mouths'].getchannel('A')).point([0]+[255]*255);scar.putalpha(ImageChops.multiply(scar.getchannel('A'),ImageChops.invert(prot)))
 ref=face.copy();ref.alpha_composite(layers['hair']);result=face.copy();result.alpha_composite(scar);result.alpha_composite(layers['hair']);diff=ImageChops.difference(ref,result);support=scar.getchannel('A').point([0]+[255]*255);assert all(not ImageChops.multiply(ch,ImageChops.invert(support)).getbbox() for ch in diff.split());assert all(not ImageChops.multiply(ch,prot).getbbox() for ch in diff.split());delta=ImageChops.lighter(ImageChops.lighter(diff.getchannel('R'),diff.getchannel('G')),ImageChops.lighter(diff.getchannel('B'),diff.getchannel('A')));changed=sum(delta.histogram()[1:]);assert changed>0
 ident=f'F{i+1:02}';scar.save(L/f'SC08-{ident}-layer.png');scar.getchannel('A').save(M/f'SC08-{ident}-alpha.png');result.save(O/f'SC08-{ident}.png');ref.save(O/f'SC08-{ident}-reference.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),' / '.join(ids),fill='black');dx=i%2*400;dy=i//2*320;details.paste(result.crop((180,155,332,300)).resize((320,305)),(dx+40,dy));dd.text((dx+40,dy+306),' / '.join(ids),fill='black');rows.append(dict(id=ident,components=ids,changed=changed,outside_changed=0,protected_changed=0))
assert all(sha(p)==v for p,v in inputs.items());sheet.save(O/'assemblages.png');details.save(O/'details.png');(O/'audit.json').write_text(json.dumps(dict(status='candidate',source_note='SC03 validated scar texture reused three times with different lengths; direction and low placement inherited from approved SC07-v3; inherited source-edit exception and pending skin-tone/detouring homologation',faces=rows,inputs={str(p.relative_to(R)):v for p,v in inputs.items()}),indent=2));print(rows)
