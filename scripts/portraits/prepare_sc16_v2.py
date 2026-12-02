from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageFilter
import hashlib,json,numpy as np,shutil
R=Path(__file__).resolve().parents[2]; A=R/'assets/portraits/species/human/male'; O=R/'_bmad-output/test-artifacts/portraits/production/SC16-v2'; S=A/'sources/markings/scars/SC16-v2'; L=A/'parts/markings/scars/candidates/SC16-v2'; M=A/'masks/markings/scars/candidates/SC16-v2'
for p in (O,S,L,M):p.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
source=S/'source.png'
if not source.exists():shutil.copyfile('/mnt/data/a_close_up_comic_style_digital_illustration_of_a_b.png',source)
basep=A/'base/human-male-base-original.png'; assert sha(basep)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
inputs={basep:sha(basep),source:sha(source)}; base=Image.open(basep).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS); src=Image.open(source).convert('RGB'); sx=src.width/1169;sy=src.height/1279
# Individual source marks, manually located in the artistic reference. Recover only local light/shadow residual, not source RGB skin.
marks=[(326,584,25,218,230,9),(381,644,19,232,241,7),(340,692,24,219,251,8),(286,737,19,211,243,6),(341,792,16,226,260,6),(815,592,24,299,231,9),(765,644,20,283,242,7),(848,651,24,309,246,8),(766,711,18,291,255,6),(819,747,22,302,261,8)]
# White and black transparent light/shadow maps preserve underlying skin hue; source-derived relief only.
master=Image.new('RGBA',(512,512));
for j,(x,y,r,tx,ty,w) in enumerate(marks):
 box=(round((x-r)*sx),round((y-r)*sy),round((x+r)*sx),round((y+r)*sy)); crop=src.crop(box); lum=crop.convert('L'); ar=np.asarray(lum,dtype=float); smooth=np.asarray(lum.filter(ImageFilter.GaussianBlur(r*.50)),dtype=float); delta=ar-smooth; yy,xx=np.mgrid[-1:1:complex(ar.shape[0]),-1:1:complex(ar.shape[1])]; taper=np.clip((1-np.sqrt(xx*xx+yy*yy))/.30,0,1); strength=np.maximum(abs(delta)-3,0)*taper; alpha=np.clip(strength*np.where(delta<0,1.9,2.4),0,155).astype('uint8'); rgba=np.zeros((*ar.shape,4),dtype='uint8');rgba[:,:,:3]=np.where(delta[:,:,None]>0,255,0);rgba[:,:,3]=alpha; patch=Image.fromarray(rgba).resize((w,w),Image.Resampling.LANCZOS);patch.save(S/f'relief-{j+1:02}.png');master.alpha_composite(patch,(tx-w//2,ty-w//2))
master.save(S/'master-relief.png')
faces=[('E01','S02','N02','B01','C02'),('E07','S04','N06','B05','C07-v4'),('E10','S09','N08','B06','C10-v2'),('E05','S05','N03','B09','C13')];rows=[];sheet=Image.new('RGB',(1024,1064),'#ededed');d=ImageDraw.Draw(sheet);details=Image.new('RGB',(800,640),'#ededed');dd=ImageDraw.Draw(details)
for i,ids in enumerate(faces):
 layers={}
 for k,v in zip(('eyes','eyebrows','noses','mouths','hair'),ids):
  p=A/'parts'/k/(v+'-layer.png');inputs[p]=sha(p);layers[k]=Image.open(p).convert('RGBA');assert layers[k].size==(512,512)
 face=base.copy();prot=Image.new('L',(512,512))
 for k in ('eyes','eyebrows','noses','mouths'):
  face.alpha_composite(layers[k]);prot=ImageChops.lighter(prot,layers[k].getchannel('A'))
 prot=prot.point([0]+[255]*255);scar=master.copy();scar.putalpha(ImageChops.multiply(scar.getchannel('A'),ImageChops.invert(prot)));ref=face.copy();ref.alpha_composite(layers['hair']);result=face.copy();result.alpha_composite(scar);result.alpha_composite(layers['hair']);diff=ImageChops.difference(ref,result);support=scar.getchannel('A').point([0]+[255]*255);assert all(not ImageChops.multiply(ch,ImageChops.invert(support)).getbbox() for ch in diff.split());assert all(not ImageChops.multiply(ch,prot).getbbox() for ch in diff.split());changed=int(np.any(np.asarray(diff)!=0,axis=2).sum());assert changed>0
 ident=f'F{i+1:02}';scar.save(L/f'SC16-{ident}-layer.png');scar.getchannel('A').save(M/f'SC16-{ident}-alpha.png');result.save(O/f'SC16-{ident}.png');ref.save(O/f'SC16-{ident}-reference.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),' / '.join(ids),fill='black');dx=i%2*400;dy=i//2*320;details.paste(result.crop((175,150,337,300)).resize((324,300)),(dx+38,dy));dd.text((dx+38,dy+302),' / '.join(ids),fill='black');rows.append(dict(id=ident,components=ids,changed=changed,outside_changed=0,protected_changed=0))
assert all(sha(p)==v for p,v in inputs.items());sheet.save(O/'assemblages.png');details.save(O/'details.png');(O/'audit.json').write_text(json.dumps(dict(status='candidate',source_edit_conformity=False,source_note='AI altered framing; rejected as portrait. Individual crater relief extracted as local luminance residual, no source RGB skin imported. Skin-tone compatibility not homologated.',faces=rows,inputs={str(p.relative_to(R)):v for p,v in inputs.items()}),indent=2));print(rows)
