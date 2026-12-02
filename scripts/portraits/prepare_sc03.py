from pathlib import Path
from PIL import Image,ImageDraw,ImageChops
import hashlib,json,shutil
R=Path(__file__).resolve().parents[2]; A=R/'assets/portraits/species/human/male'; O=R/'_bmad-output/test-artifacts/portraits/production/SC03-v2'; S=A/'sources/markings/scars/SC03-v2'; L=A/'parts/markings/scars/candidates/SC03-v2'; M=A/'masks/markings/scars/candidates/SC03-v2'
for p in (O,S,L,M):p.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
source=S/'source.png'
if not source.exists():shutil.copyfile(next(Path('/mnt/data').glob('planche_2_2*')),source)
basep=A/'base/human-male-base-original.png'; assert sha(basep)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(basep).convert('RGBA'); original=Image.open(source).convert('RGBA')
# Extract only the visible scar from the upper-left artistic reference.
native=original.crop((335,250,385,288));mask=Image.new('L',native.size)
pts=[(11,28),(15,26),(21,24),(27,21),(33,17),(39,12),(42,10),(41,15),(37,20),(31,25),(25,28),(19,30),(13,30),(10,29)]
ImageDraw.Draw(mask).polygon(pts,fill=255);native.putalpha(mask);native=native.crop(mask.getbbox());native.save(S/'native.png')
patch=native.resize((23,13),Image.Resampling.LANCZOS).rotate(16,resample=Image.Resampling.BICUBIC,expand=True);patch=patch.crop(patch.getchannel('A').getbbox())
cfg=json.loads((R/'scripts/portraits/production-manifests/P06-v2.json').read_text()); inputs={basep:sha(basep),source:sha(source)}; rows=[]; sheet=Image.new('RGB',(1024,1064),'#ededed');d=ImageDraw.Draw(sheet); details=Image.new('RGB',(800,420),'#ededed')
for i,f in enumerate(cfg['faces']):
 layers={}
 for k in ('eyes','eyebrows','nose','mouth','hair'):
  p=R/f[k]; inputs[p]=sha(p);layers[k]=Image.open(p).convert('RGBA')
 face=base.resize((512,512),Image.Resampling.LANCZOS)
 for k in ('eyes','eyebrows','nose','mouth'):face.alpha_composite(layers[k])
 # Fixed cheek anchor on the original template; below cheekbone, clear of eyes and lips.
 x,y=293,240
 scar=Image.new('RGBA',(512,512));scar.paste(patch,(x-patch.width//2,y-patch.height//2)); prot=ImageChops.lighter(layers['eyes'].getchannel('A'),layers['mouth'].getchannel('A')).point([0]+[255]*255);scar.putalpha(ImageChops.multiply(scar.getchannel('A'),ImageChops.invert(prot)))
 ref=face.copy();ref.alpha_composite(layers['hair']); result=face.copy();result.alpha_composite(scar);result.alpha_composite(layers['hair']); diff=ImageChops.difference(ref,result); support=scar.getchannel('A').point([0]+[255]*255); assert all(not ImageChops.multiply(ch,ImageChops.invert(support)).getbbox() for ch in diff.split());assert all(not ImageChops.multiply(ch,prot).getbbox() for ch in diff.split());delta=ImageChops.lighter(ImageChops.lighter(diff.getchannel('R'),diff.getchannel('G')),ImageChops.lighter(diff.getchannel('B'),diff.getchannel('A'))); changed=sum(delta.histogram()[1:]);assert changed>0
 ident=f['id'];scar.save(L/f'SC03-{ident}-layer.png');scar.getchannel('A').save(M/f'SC03-{ident}-alpha.png');result.save(O/f'SC03-{ident}.png');ref.save(O/f'SC03-{ident}-reference.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),ident,fill='black');details.paste(result.crop((170,165,342,285)).resize((400,187)),(i%2*400,i//2*210));rows.append(dict(id=ident,anchor=[x,y],changed=changed,outside_changed=0,protected_changed=0))
assert all(sha(p)==v for p,v in inputs.items());sheet.save(O/'assemblages.png');details.save(O/'details.png');(O/'audit.json').write_text(json.dumps(dict(status='candidate',source_edit_conformity=False,source_note='AI reference grid rejected as final assembly; only traced scar texture reused; skin residue and color adaptation not homologated',faces=rows,inputs={str(p.relative_to(R)):v for p,v in inputs.items()}),indent=2));print(rows)
