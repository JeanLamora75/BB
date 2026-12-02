from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageOps
import hashlib,json
R=Path(__file__).resolve().parents[2]; A=R/'assets/portraits/species/human/male'; O=R/'_bmad-output/test-artifacts/portraits/production/SC15-v1'; S=A/'sources/markings/scars/SC15-v1'; L=A/'parts/markings/scars/candidates/SC15-v1'; M=A/'masks/markings/scars/candidates/SC15-v1'
for p in (O,S,L,M):p.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
basep=A/'base/human-male-base-original.png'; assert sha(basep)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
source=A/'sources/markings/scars/SC03-v2/native.png'; source2=A/'sources/markings/scars/SC01-v1/native.png'; inputs={basep:sha(basep),source:sha(source),source2:sha(source2)}
base=Image.open(basep).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
def patch(path,size,mirror=False):
 im=Image.open(path).convert('RGBA'); im=im.crop(im.getchannel('A').getbbox()).resize(size,Image.Resampling.LANCZOS);return ImageOps.mirror(im) if mirror else im
# Reuse approved SC01 texture as a longer off-centre forehead scar.
main=patch(source2,(12,41)).rotate(-8,Image.Resampling.BICUBIC,expand=True)
patches=[(main,(268,145))]
for j,(im,pos) in enumerate(patches):im.save(S/f'texture-{j+1}.png')
faces=[('E02','S06','N07','B08','C01'),('E06','S10','N05','B03','C07-v4'),('E10','S02','N09','B07','C09'),('E11','S07','N04','B05','C05')]; rows=[]; sheet=Image.new('RGB',(1024,1064),'#ededed'); d=ImageDraw.Draw(sheet); details=Image.new('RGB',(800,640),'#ededed');dd=ImageDraw.Draw(details)
for i,ids in enumerate(faces):
 layers={};
 for k,v in zip(('eyes','eyebrows','noses','mouths','hair'),ids):
  p=A/'parts'/k/(v+'-layer.png');p=A/'parts/mouths/candidates/corrections/B07-v2-layer.png' if v=='B07' else p;inputs[p]=sha(p);layers[k]=Image.open(p).convert('RGBA');assert layers[k].size==(512,512)
 face=base.copy()
 for k in ('eyes','eyebrows','noses','mouths'):face.alpha_composite(layers[k])
 # Independent healed marks, positioned in the original 512 coordinate system.
 scar=Image.new('RGBA',(512,512))
 for im,pos in patches:scar.alpha_composite(im,pos)
 prot=ImageChops.lighter(ImageChops.lighter(layers['eyes'].getchannel('A'),layers['mouths'].getchannel('A')),layers['eyebrows'].getchannel('A')).point([0]+[255]*255);scar.putalpha(ImageChops.multiply(scar.getchannel('A'),ImageChops.invert(prot)))
 ref=face.copy();ref.alpha_composite(layers['hair']);result=face.copy();result.alpha_composite(scar);result.alpha_composite(layers['hair']);diff=ImageChops.difference(ref,result);support=scar.getchannel('A').point([0]+[255]*255);assert all(not ImageChops.multiply(ch,ImageChops.invert(support)).getbbox() for ch in diff.split());assert all(not ImageChops.multiply(ch,prot).getbbox() for ch in diff.split());delta=ImageChops.lighter(ImageChops.lighter(diff.getchannel('R'),diff.getchannel('G')),ImageChops.lighter(diff.getchannel('B'),diff.getchannel('A')));changed=sum(delta.histogram()[1:]);assert changed>0; visible=[sum(delta.crop((x,y,x+im.width,y+im.height)).histogram()[1:]) for im,(x,y) in patches]; assert all(v>0 for v in visible), (ids,visible)
 ident=f'F{i+1:02}';scar.save(L/f'SC15-{ident}-layer.png');scar.getchannel('A').save(M/f'SC15-{ident}-alpha.png');result.save(O/f'SC15-{ident}.png');ref.save(O/f'SC15-{ident}-reference.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),' / '.join(ids),fill='black');dx=i%2*400;dy=i//2*320;details.paste(result.crop((175,117,337,277)).resize((310,306)),(dx+40,dy));dd.text((dx+40,dy+306),' / '.join(ids),fill='black');rows.append(dict(id=ident,components=ids,changed=changed,visible_marks=visible,outside_changed=0,protected_changed=0))
assert all(sha(p)==v for p,v in inputs.items());sheet.save(O/'assemblages.png');details.save(O/'details.png');(O/'audit.json').write_text(json.dumps(dict(status='candidate',source_note='SC01 approved texture resized and rotated offline into a forehead scar; fixed anchor; hair naturally occludes; no new AI; inherited source-edit exception and pending skin-tone/detouring homologation',faces=rows,inputs={str(p.relative_to(R)):v for p,v in inputs.items()}),indent=2));print(rows)
