from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageOps
import hashlib,json
R=Path(__file__).resolve().parents[2]; A=R/'assets/portraits/species/human/male'; O=R/'_bmad-output/test-artifacts/portraits/production/SC06-v1'; S=A/'sources/markings/scars/SC06-v1'; L=A/'parts/markings/scars/candidates/SC06-v1'; M=A/'masks/markings/scars/candidates/SC06-v1'
for p in (O,S,L,M):p.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
basep=A/'base/human-male-base-original.png'; assert sha(basep)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
source=A/'sources/markings/scars/SC01-v1/native.png'; inputs={basep:sha(basep),source:sha(source)}
base=Image.open(basep).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
patch=Image.open(source).convert('RGBA').resize((19,79),Image.Resampling.LANCZOS);patch=ImageOps.mirror(patch);patch.save(S/'native-scaled.png')
faces=[('E10','S05','N03','B06','C04'),('E11','S10','N07','B08','C05'),('E05','S01','N10','B10','C08-v8'),('E01','S06','N01','B01','C13')]; rows=[]; sheet=Image.new('RGB',(1024,1064),'#ededed'); d=ImageDraw.Draw(sheet); details=Image.new('RGB',(800,640),'#ededed');dd=ImageDraw.Draw(details)
for i,ids in enumerate(faces):
 layers={};
 for k,v in zip(('eyes','eyebrows','noses','mouths','hair'),ids):
  p=A/'parts'/k/(v+'-layer.png');inputs[p]=sha(p);layers[k]=Image.open(p).convert('RGBA');assert layers[k].size==(512,512)
 face=base.copy()
 for k in ('eyes','eyebrows','noses','mouths'):face.alpha_composite(layers[k])
 # Scar crosses outer portion of right eye, preserving the entire eye layer.
 scar=Image.new('RGBA',(512,512));scar.paste(patch,(211,174));prot=ImageChops.lighter(layers['eyes'].getchannel('A'),layers['mouths'].getchannel('A')).point([0]+[255]*255);scar.putalpha(ImageChops.multiply(scar.getchannel('A'),ImageChops.invert(prot)))
 ref=face.copy();ref.alpha_composite(layers['hair']);result=face.copy();result.alpha_composite(scar);result.alpha_composite(layers['hair']);diff=ImageChops.difference(ref,result);support=scar.getchannel('A').point([0]+[255]*255);assert all(not ImageChops.multiply(ch,ImageChops.invert(support)).getbbox() for ch in diff.split());assert all(not ImageChops.multiply(ch,prot).getbbox() for ch in diff.split());delta=ImageChops.lighter(ImageChops.lighter(diff.getchannel('R'),diff.getchannel('G')),ImageChops.lighter(diff.getchannel('B'),diff.getchannel('A')));changed=sum(delta.histogram()[1:]);assert changed>0
 assert delta.crop((192,150,256,201)).getbbox() and delta.crop((192,230,256,260)).getbbox(),ids
 ident=f'F{i+1:02}';scar.save(L/f'SC06-{ident}-layer.png');scar.getchannel('A').save(M/f'SC06-{ident}-alpha.png');result.save(O/f'SC06-{ident}.png');ref.save(O/f'SC06-{ident}-reference.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),' / '.join(ids),fill='black');dx=i%2*400;dy=i//2*320;details.paste(result.crop((180,155,332,300)).resize((320,305)),(dx+40,dy));dd.text((dx+40,dy+306),' / '.join(ids),fill='black');rows.append(dict(id=ident,components=ids,changed=changed,outside_changed=0,protected_changed=0))
assert all(sha(p)==v for p,v in inputs.items());sheet.save(O/'assemblages.png');details.save(O/'details.png');(O/'audit.json').write_text(json.dumps(dict(status='candidate',source_note='SC01 validated scar texture reused, resized and mirrored offline; inherited source-edit exception and pending skin-tone/detouring homologation',faces=rows,inputs={str(p.relative_to(R)):v for p,v in inputs.items()}),indent=2));print(rows)
