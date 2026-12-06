from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy.ndimage import map_coordinates
import hashlib,json,zipfile
r=Path(__file__).resolve().parent; o=r/'P02_favoris_v4';o.mkdir(exist_ok=True)
s=r/'P02_favoris_v3'; old=Image.open(s/'P02-layer.png').convert('RGBA'); face=Image.open(s/'face-temoin.png').convert('RGBA'); a=np.asarray(old); Y,X=np.mgrid[:512,:512]
def smooth(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
# Shift only the tips towards the ear attachment, taper to zero before lower beard.
v=smooth((Y-226)/15)*smooth((282-Y)/22)
l=smooth((X-150)/20)*smooth((217-X)/19)*v
rr=smooth((362-X)/20)*smooth((X-295)/19)*v
w=l+rr; dx=14*(rr-l)
p=a.astype(float)/255;p[:,:,:3]*=p[:,:,3:4]
b=np.stack([map_coordinates(p[:,:,i],[Y,X-dx],order=1,mode='constant',cval=0) for i in range(4)],2)
b[:,:,:3]=np.divide(b[:,:,:3],b[:,:,3:4],out=np.zeros_like(b[:,:,:3]),where=b[:,:,3:4]>1e-8)
new=np.uint8(np.clip(b*255+.5,0,255));new[w==0]=a[w==0]
layer=Image.fromarray(new); before=Image.alpha_composite(face,old); after=Image.alpha_composite(face,layer)
assert np.array_equal(np.asarray(before)[w==0],np.asarray(after)[w==0]);assert np.array_equal(new[Y>=282],a[Y>=282]);assert np.array_equal(np.asarray(after)[new[:,:,3]==0],np.asarray(face)[new[:,:,3]==0])
for name,img in [('P02-layer',layer),('P02-support-alpha',layer.getchannel('A')),('P02-recolor-candidate',layer.getchannel('A')),('P02-metal-candidate',Image.new('L',(512,512))),('P02-assemblage',after),('P02-layer-avant',old),('face-temoin',face)]:img.save(o/(name+'.png'))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22);sheet=Image.new('RGB',(1024,840),'#eeeae6');d=ImageDraw.Draw(sheet)
for i,(label,img) in enumerate([('P02 V3 — avant',before),('P02 V4 — favoris rapprochés',after)]):
 x=i*512;d.text((x+15,12),label,font=f,fill='black');sheet.paste(img.convert('RGB'),(x,45));sheet.paste(img.crop((145,210,365,330)).resize((484,264),Image.Resampling.LANCZOS).convert('RGB'),(x+14,570))
sheet.save(r/'P02_favoris_v4_comparatif.png');meta={'status':'candidate','changed_pixels':int(np.any(new!=a,axis=2).sum()),'outside_region_unchanged':True,'files':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in o.glob('*.png')}};(o/'inventaire.json').write_text(json.dumps(meta,indent=2));print(meta['changed_pixels'])
with zipfile.ZipFile(r/'P02_favoris_v4.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in o.iterdir():z.write(p,p.name)
 z.write(__file__,'p02_favoris_v4.py');z.write(r/'P02_favoris_v4_comparatif.png','comparatif.png')
