from pathlib import Path
from PIL import Image,ImageDraw,ImageChops
import hashlib,json,shutil
R=Path(__file__).resolve().parents[2]; A=R/'assets/portraits/species/human/male'; O=R/'_bmad-output/test-artifacts/portraits/production/SC01-v1'; S=A/'sources/markings/scars/SC01-v1'; L=A/'parts/markings/scars/candidates/SC01-v1'; M=A/'masks/markings/scars/candidates/SC01-v1'
for p in (O,S,L,M):p.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
source=S/'source.png'
if not source.exists():shutil.copyfile('/mnt/data/a_comic_book_style_illustration_on_a_flat_light_gr.png',source)
basep=A/'base/human-male-base-original.png'; assert sha(basep)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(basep).convert('RGBA'); original=Image.open(source).convert('RGBA'); assert base.size==original.size==(1254,1254)
# Hand-traced boundary of the actual scar, not a painted replacement.
pts=[(230,64),(226,108),(209,190),(211,218),(200,252),(203,306),(185,320),(174,353),(153,401),(126,465),(80,552),(72,572),(87,509),(103,450),(108,424),(121,365),(129,319),(126,291),(116,280),(139,263),(153,242),(165,214),(181,196),(196,151),(213,100)]
mask=Image.new('L',(70,150));ImageDraw.Draw(mask).polygon([(round(x/4),round(y/4)) for x,y in pts],fill=255)
native=original.crop((710,305,780,455));native.putalpha(mask);native=native.crop(mask.getbbox());native.save(S/'native.png')
patch=native.resize((9,25),Image.Resampling.LANCZOS); cfg=json.loads((R/'scripts/portraits/production-manifests/P06-v2.json').read_text()); inputs={basep:sha(basep),source:sha(source)}; rows=[]; sheet=Image.new('RGB',(1024,1064),'#ededed');d=ImageDraw.Draw(sheet); details=Image.new('RGB',(800,420),'#ededed')
for i,f in enumerate(cfg['faces']):
 layers={}
 for k in ('eyes','eyebrows','nose','mouth','hair'):
  p=R/f[k]; inputs[p]=sha(p);layers[k]=Image.open(p).convert('RGBA')
 face=base.resize((512,512),Image.Resampling.LANCZOS)
 for k in ('eyes','eyebrows','nose','mouth'):face.alpha_composite(layers[k])
 # Placement anchored at outer half of subject's left eyebrow. Protect entire eye alpha.
 brow=layers['eyebrows'].getchannel('A'); box=brow.crop((256,0,512,512)).getbbox(); x=256+round(box[0]+.70*(box[2]-box[0])); y=round((box[1]+box[3])/2)
 scar=Image.new('RGBA',(512,512));scar.paste(patch,(x-4,y-15)); prot=layers['eyes'].getchannel('A').point([0]+[255]*255);scar.putalpha(ImageChops.multiply(scar.getchannel('A'),ImageChops.invert(prot)))
 ref=face.copy();ref.alpha_composite(layers['hair']); result=face.copy();result.alpha_composite(scar);result.alpha_composite(layers['hair']); diff=ImageChops.difference(ref,result); support=scar.getchannel('A').point([0]+[255]*255); assert all(not ImageChops.multiply(ch,ImageChops.invert(support)).getbbox() for ch in diff.split());assert all(not ImageChops.multiply(ch,prot).getbbox() for ch in diff.split());delta=ImageChops.lighter(ImageChops.lighter(diff.getchannel('R'),diff.getchannel('G')),ImageChops.lighter(diff.getchannel('B'),diff.getchannel('A'))); changed=sum(delta.histogram()[1:]);assert changed>0
 ident=f['id'];scar.save(L/f'SC01-{ident}-layer.png');scar.getchannel('A').save(M/f'SC01-{ident}-alpha.png');result.save(O/f'SC01-{ident}.png');ref.save(O/f'SC01-{ident}-reference.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),ident,fill='black');details.paste(result.crop((180,175,330,245)).resize((400,187)),(i%2*400,i//2*210));rows.append(dict(id=ident,anchor=[x,y],changed=changed,outside_changed=0,protected_changed=0))
assert all(sha(p)==v for p,v in inputs.items());sheet.save(O/'assemblages.png');details.save(O/'details.png');(O/'audit.json').write_text(json.dumps(dict(status='candidate',source_edit_conformity=False,source_note='Anatomy changed; only manually traced scar reused; skin residue and color adaptation not homologated',faces=rows,inputs={str(p.relative_to(R)):v for p,v in inputs.items()}),indent=2));print(rows)
