import io,zipfile,hashlib,json,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageFilter,ImageOps
import numpy as np
z=zipfile.ZipFile(sys.argv[1]); out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
p='assets/portraits/species/dwarf/male/'
expected='840d1daa79164cf1caf7670e5b557b7bb7e4e4d1 4b21846dc53b237d10e420120e28a3529dead4f0 1de330ecef69e3f39e054a35897376b26fef51c2 04398aa7ac4863ff2edca7c13ecfb80bb4f3bcc7 eb0c141b74ada7abdd5dac5782a729d6fbbeb7bf 4a75113c335d1dc2062f201a260492d2d1018051 a640761f0e05fbf165706b5cf8d325307490fbef 56af1755654e5f552a7a8d1843e6d84eab30837c dec5c8824a06f3c4b7977d6d5caac3492eb26b5e 9384f6eab13b2cdf92142757537712b0f6b79c89 290b15ee1c7a4ab01808ff6efc3f04fca038eed9 82ec0d358a4afd0a42657864ffd860586985aa96'.split()
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def load(path):return Image.open(io.BytesIO(z.read(p+path))).convert('RGBA')
base=load('base/dwarf-male-base-512-v1.png');assert git(z.read(p+'base/dwarf-male-base-512-v1.png'))=='ccc1919bf0da3eebfb8850408e89d22e20063f5b'
face=base.copy()
for family,id in [('eyes','E02'),('eyebrows','S01'),('noses','N01'),('mouths','B01')]:face=Image.alpha_composite(face,load(f'parts/{family}/{id}-layer.png'))
reports=[]; boards=[]
for i in range(1,13):
 id=f'H{i:02}'; raw=z.read(p+f'parts/hair/{id}-layer.png');assert git(raw)==expected[i-1]; im=Image.open(io.BytesIO(raw)).convert('RGBA');assert im.size==(512,512); a=np.array(im); alpha=a[:,:,3]; prot=np.zeros_like(alpha)
 # Protect the visible hair tie on H04; manually bounded region in original canvas coordinates.
 if i==4:
  m=Image.new('L',(512,512)); d=ImageDraw.Draw(m);d.polygon([(243,98),(249,94),(258,94),(266,97),(272,103),(271,108),(263,106),(253,105),(244,109),(239,106)],fill=255);prot=np.minimum(np.array(m.filter(ImageFilter.GaussianBlur(.6))),alpha)
 # Candidate masks: all remaining support, no destructive corrections to imported edge pixels.
 mask=(alpha.astype(np.int16)-prot.astype(np.int16)).clip(0,255).astype('uint8'); assert np.array_equal(mask.astype(int)+prot.astype(int),alpha)
 folder=out/p/'masks/hair';folder.mkdir(parents=True,exist_ok=True)
 for suffix,arr in [('recolor-candidate',mask),('protection-candidate',prot)]:Image.fromarray(arr).save(folder/f'{id}-{suffix}.png')
 original=Image.alpha_composite(face,im)
 overlay=a.copy();overlay[:,:,:3]=np.where((prot>0)[:,:,None],np.array([230,70,200]),np.array([40,220,110]));overlay[:,:,3]=np.maximum(mask,prot)*.75
 viz=Image.alpha_composite(original,Image.fromarray(overlay.astype('uint8')))
 renders=[original,viz]; lum=np.array(ImageOps.grayscale(im),dtype=float)/255
 for colors in [[(24,18,16),(79,49,32),(173,132,90)],[(24,27,34),(100,109,127),(225,232,240)],[(39,12,10),(151,40,22),(255,161,75)]]:
  t=np.stack([np.interp(lum,[0,.45,1],[colors[0][j],colors[1][j],colors[2][j]]) for j in range(3)],axis=-1); w=np.divide(mask,alpha,out=np.zeros_like(lum),where=alpha>0)[:,:,None]; b=a.copy();b[:,:,:3]=np.rint(a[:,:,:3]*(1-w)+t*w).clip(0,255).astype('uint8');assert np.array_equal(b[:,:,3],alpha);assert np.array_equal(a[mask==0],b[mask==0]);renders.append(Image.alpha_composite(face,Image.fromarray(b)))
 reports.append({'id':id,'git_blob':git(raw),'source_sha256':hashlib.sha256(raw).hexdigest(),'recolor_pixels':int(np.count_nonzero(mask)),'protection_pixels':int(np.count_nonzero(prot)),'alpha_preserved':True,'outside_mask_unchanged':True})
 boards.append(renders)
for k in range(2):
 board=Image.new('RGB',(1400,6*242+42),'#e9e6e2');d=ImageDraw.Draw(board);d.text((12,8),'NAIN-02E | Original / masque (vert: cheveux, violet: protection) / brun / argent / cuivre',fill='black')
 for row,renders in enumerate(boards[k*6:k*6+6]):
  y=42+row*242;d.text((5,y+5),f'H{k*6+row+1:02}',fill='black')
  for col,im in enumerate(renders):
   crop=im.crop((60,45,450,365));crop.thumbnail((260,225));board.paste(crop,(65+col*266,y),crop)
 board.save(out/f'NAIN-02E-comparatifs-{k+1}.png')
(out/'audit.json').write_text(json.dumps(reports,indent=2));print(json.dumps(reports))
