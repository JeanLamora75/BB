from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy.ndimage import map_coordinates
import json,hashlib,zipfile
r=Path(__file__).parent;o=r/'beard_anatomy_candidates';o.mkdir(exist_ok=True)
face=Image.open(r/'P02_favoris_v4/face-temoin.png').convert('RGBA');face.save(o/'face-temoin.png')
Y,X=np.mgrid[:512,:512]; smooth=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
# Anatomical boundaries manually traced on the original witness, not on beard source.
left=[(178,216),(179,229),(180,241),(180,254),(180,265),(179,274),(175,280),(170,281),(165,277),(159,265),(151,250),(151,234),(156,222),(165,215)]
right=[(334,216),(332,230),(331,242),(331,254),(331,265),(332,274),(337,280),(342,281),(347,275),(355,263),(361,250),(360,233),(355,222),(346,215)]
mask=Image.new('L',(512,512));d=ImageDraw.Draw(mask);d.polygon(left,fill=255);d.polygon(right,fill=255);mask.save(o/'ear-protection.png');ear=np.array(mask)>0
ref=Image.open(r/'P02_favoris_v4/P02-layer.png').convert('RGBA');ref.getchannel('A').save(o/'P02-reference-alpha.png')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',19)
records={}; sheet=Image.new('RGB',(1536,3*490),'#eeeae6');draw=ImageDraw.Draw(sheet)
for i,(id,folder,shift,up) in enumerate([('P04','P04_P09_finition',12,0),('P08','P02_P11_candidats',4,7),('P09','P04_P09_finition',10,0)]):
 p=r/folder; orig=Image.open(p/f'{id}-layer.png').convert('RGBA');a=np.array(orig).astype(float)/255;a[:,:,:3]*=a[:,:,3:4]
 # local shift inward near upper ear, tapered to unchanged central and lower beard
 vl=smooth((Y-235)/13)*smooth((306-Y)/24); leftw=smooth((222-X)/25)*vl;rightw=smooth((X-290)/25)*vl
 dx=shift*(leftw-rightw);dy=-up*(leftw+rightw)
 coords=[Y-dy,X-dx];b=np.stack([map_coordinates(a[:,:,k],coords,order=1,mode='constant',cval=0) for k in range(4)],2)
 b[:,:,:3]=np.divide(b[:,:,:3],b[:,:,3:4],out=np.zeros_like(b[:,:,:3]),where=b[:,:,3:4]>1e-8)
 arr=np.uint8(np.clip(b*255+.5,0,255));old=np.array(orig);zone=(leftw+rightw)>0;arr[~zone]=old[~zone];arr[ear,3]=0
 layer=Image.fromarray(arr);alpha=layer.getchannel('A');comp=Image.alpha_composite(face,layer);before=Image.alpha_composite(face,orig)
 assert np.array_equal(np.array(comp)[ear],np.array(face)[ear]);assert np.array_equal(arr[~(zone|ear)],old[~(zone|ear)])
 metal=np.array(Image.open(p/f'{id}-metal-candidate.png').convert('L'));m=np.minimum(np.uint8(map_coordinates(metal.astype(float),coords,order=1,mode='constant',cval=0)),arr[:,:,3]);m[~zone]=np.minimum(metal[~zone],arr[:,:,3][~zone]);m[ear]=0
 for n,im in [('layer',layer),('support-alpha',alpha),('metal-candidate',Image.fromarray(m)),('recolor-candidate',Image.fromarray(arr[:,:,3]-m)),('assemblage',comp),('layer-avant',orig)]:im.save(o/f'{id}-{n}.png')
 for j,(label,im) in enumerate([('P02 V4 — référence',Image.alpha_composite(face,ref)),('Avant — '+id,before),('Après — '+id,comp)]):
  x=j*512;y=i*490;draw.text((x+12,y+8),label,font=font,fill='black');sheet.paste(im.crop((130,180,382,440)).resize((340,350)),(x+86,y+35));sheet.paste(im.crop((150,240,201,290)).resize((115,100)),(x+120,y+385));sheet.paste(im.crop((310,240,361,290)).resize((115,100)),(x+277,y+385))
 records[id]={'ear_pixels_before':int(np.count_nonzero(old[ear,3])),'ear_pixels_after':int(np.count_nonzero(arr[ear,3])),'changed_pixels':int(np.count_nonzero(np.any(arr!=old,axis=2)))}
sheet.save(r/'nains_barbes_ancrage_oreilles.png');(o/'inventaire.json').write_text(json.dumps(records,indent=2));
with zipfile.ZipFile(r/'nains_barbes_ancrage_oreilles.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in o.iterdir():z.write(p,p.name)
 z.write(__file__,Path(__file__).name);z.write(r/'nains_barbes_ancrage_oreilles.png','comparatif.png')
print(records)
