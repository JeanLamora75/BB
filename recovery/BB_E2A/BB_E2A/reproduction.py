from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,shutil
ROOT=Path(__file__).parent
S=ROOT/'sources'; S.mkdir(exist_ok=True)
OUT=ROOT/'calques'; OUT.mkdir(exist_ok=True)
P=ROOT/'portraits'; P.mkdir(exist_ok=True)
source=Image.open(S/'planche.png').convert('RGBA'); base=Image.open(S/'base.png').convert('RGBA')
# positions choisies sur la silhouette réelle, mise à l'échelle isotrope.
settings=[('Crâne rasé',0,0,512,440,148,116),('Brosse',512,0,1024,440,163,105),('Raie latérale',1024,0,1536,440,165,103),('Boucles courtes',0,440,512,1024,177,106),('Crête',512,440,1024,1024,145,67),('Cheveux longs',1024,440,1536,1024,206,102)]
face=base.copy()
for name in ['rides-0001','yeux-0002','sourcils-0001','nez-0001','bouche-0001']:
 face.alpha_composite(Image.open(S/(name+'.png')).convert('RGBA'))
armor=Image.open(S/'armure-rouge.png').convert('RGBA')
records=[]; layers=[]; portraits=[]
for i,(name,x,y,x2,y2,width,top) in enumerate(settings,3):
 im=source.crop((x,y,x2,y2)); a=np.array(im); a[a[:,:,3]<24,3]=0; im=Image.fromarray(a); bbox=im.getbbox(); im=im.crop(bbox); h=round(im.height*width/im.width); im=im.resize((width,h),Image.Resampling.LANCZOS); layer=Image.new('RGBA',(512,512)); left=round((512-width)/2);layer.alpha_composite(im,(left,top)); layer.save(OUT/f'human-male-hair-{i:04d}.png'); layers.append(layer)
 # mask of visible hair pixels, excludes shaved skin via low saturation / dark luminance heuristic only for shaved designs
 aa=np.array(layer); rgb=aa[:,:,:3].astype(float); mask=aa[:,:,3].copy();
 if i in (3,7):
  weight=np.clip((125-rgb.mean(axis=2))/75,0,1); mask=np.round(mask*weight).astype('uint8')
 Image.fromarray(mask).save(OUT/f'human-male-hair-{i:04d}-mask.png')
 for equipped in [False,True]:
  p=face.copy();
  if equipped:p.alpha_composite(armor)
  p.alpha_composite(layer);p.save(P/(f'{i:04d}-'+('armure' if equipped else 'visage')+'.png'));portraits.append(p)
 records.append({'id':i,'nom':name,'source_crop':[x,y,x2,y2],'source_alpha_bbox':bbox,'size':[width,h],'position':[left,top],'alpha_bbox':layer.getbbox(),'sha256':hashlib.sha256(layer.tobytes()).hexdigest()})
def board(ims,names,cols,path,crop=None):
 tile=256; label=30; rows=(len(ims)+cols-1)//cols; page=Image.new('RGB',(cols*tile,rows*(tile+label)), '#eee9e2'); d=ImageDraw.Draw(page); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
 for i,(im,name) in enumerate(zip(ims,names)):
  x=i%cols*tile;y=i//cols*(tile+label); v=im.crop(crop) if crop else im.copy();v.thumbnail((tile,tile),Image.Resampling.LANCZOS);page.paste(v,(x+(tile-v.width)//2,y+(tile-v.height)//2),v); d.text((x+tile/2,y+tile+6),name,font=font,fill='#28242a',anchor='mt')
 page.save(path)
board(layers,[x[0] for x in settings],3,ROOT/'calques.png', (145,55,367,315))
board(portraits[::2],[x[0] for x in settings],3,ROOT/'visages.png')
board(portraits[1::2],[x[0] for x in settings],3,ROOT/'armures.png')
board(portraits[::2],[x[0] for x in settings],3,ROOT/'detail.png',(145,55,367,330))
(ROOT/'rapport.json').write_text(json.dumps({'base_sha256_rgba':hashlib.sha256(base.tobytes()).hexdigest(),'source_dimensions':source.size,'assemblages':len(portraits),'calques':records,'note':'Masques de recoloration candidats; pas de validation artistique automatique. Aucune génération IA pendant le traitement.'},ensure_ascii=False,indent=2))
