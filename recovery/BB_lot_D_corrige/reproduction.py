from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageFont
import numpy as np, cv2, shutil, json, zipfile, hashlib
D=Path('/mnt/data'); old=D/'BB_lot_D'; C=D/'BB_lot_C'; O=D/'BB_lot_D_corrige'; O.mkdir(exist_ok=True)
for f in old.glob('*.png'):
 if not f.name.startswith('portrait-'): shutil.copy2(f,O/f.name)
def mask(poly,blur=.6):
 m=Image.new('L',(512,512)); ImageDraw.Draw(m).polygon(poly,fill=255);return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)/255
blue=np.array(Image.open(old/'armure-bleue.png').convert('RGBA')); raw=np.array(Image.open(D/'BB_joueur_bleu_calques/armure.png').convert('RGBA')); red=np.array(Image.open(old/'armure-rouge.png').convert('RGBA'))
# Texture from the original blue armor, not an external/generated asset.
# Build a textured field by overlapping small patches from a clean blue shoulder.
rng=np.random.default_rng(42); donor=raw[365:397,57:113,:3].astype(float); hh,ww=donor.shape[:2]; acc=np.zeros((512,512,3)); weights=np.zeros((512,512)); sz=24; win=np.outer(np.hanning(sz+2)[1:-1],np.hanning(sz+2)[1:-1]);
for y in range(420,512,12):
 for x in range(330,476,12):
  yy=int(rng.integers(0,hh-sz+1));xx=int(rng.integers(0,ww-sz+1)); patch=donor[yy:yy+sz,xx:xx+sz]; h=min(sz,512-y);w=min(sz,512-x); a=win[:h,:w];acc[y:y+h,x:x+w]+=patch[:h,:w]*a[:,:,None];weights[y:y+h,x:x+w]+=a
tex=acc/np.maximum(weights[:,:,None],1e-8)
# Set panel illumination from adjacent original blue pixels. Preserve texture and scratches.
mean=donor.mean((0,1)); target=np.array([45,73,109]); tex=np.clip(tex-mean+target,0,255)
m=mask([(350,448),(365,438),(393,434),(423,432),(445,438),(456,459),(464,482),(452,500),(442,511),(365,511),(350,492),(342,470)],4)
m*= (weights>0)*(blue[:,:,3]>100); blue[:,:,:3]=np.clip(blue[:,:,:3]*(1-m[:,:,None])+tex*m[:,:,None],0,255).astype('uint8')
# Clear disconnected inner collar slivers and source skin, keep metal border and outer shoulders.
cut=np.maximum.reduce([mask([(155,315),(171,315),(171,333),(151,341),(147,336)]),mask([(168,344),(190,365),(200,384),(193,386),(178,375),(164,354)]),mask([(338,322),(346,321),(353,331),(358,344),(350,349),(339,337)]),mask([(350,345),(362,345),(361,360),(353,371),(348,363)]),mask([(186,383),(201,390),(217,396),(239,402),(243,408),(226,404),(208,400),(195,394)])]);blue[:,:,3]=(blue[:,:,3]*(1-cut)).astype('uint8')
# Red collar: remove exposed skin that was carried by extraction, not the garment.
cutr=np.maximum(mask([(196,339),(200,339),(202,357),(213,362),(227,369),(247,383),(246,387),(230,377),(211,368),(198,360)]),mask([(314,333),(323,333),(320,350),(311,358),(291,370),(270,382),(264,385),(265,380),(284,366),(303,355)])); red[:,:,3]=(red[:,:,3]*(1-cutr)).astype('uint8')
for name,a in [('bleue',blue),('rouge',red)]:
 a[a[:,:,3]==0,:3]=0;Image.fromarray(a).save(O/f'armure-{name}.png'); hsv=cv2.cvtColor(a[:,:,:3],cv2.COLOR_RGB2HSV);h,s,v=cv2.split(hsv); p=((h<10)|(h>170))&(s>70) if name=='rouge' else (h>=90)&(h<=135)&(s>55); q=(h>=8)&(h<=35)&(s<100)&(v>140)&~p
 for key,sel in [('primaire',p),('secondaire',q)]:Image.fromarray(np.where(sel,a[:,:,3],0).astype('uint8')).save(O/f'masque-{name}-{key}.png')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17);bg='#e5dfd6'; board=Image.new('RGB',(2048,1100),bg); d=ImageDraw.Draw(board);report={'method':'Composition alpha et transfert de texture locale; aucun générateur IA','base_identical':(O/'base.png').read_bytes()==(C/'base.png').read_bytes(),'portraits':[],'limitations':'Masques chromatiques candidats; texture reconstruite localement, pas une restauration exacte. Visages du lot C conservés.'}
for i,j in enumerate([1,6,11,8,2,5,12,7]):
 name='rouge' if i%2==0 else 'bleue';face=Image.open(C/f'portrait-{j:02}.png').convert('RGBA');arm=Image.open(O/f'armure-{name}.png').convert('RGBA'); out=Image.alpha_composite(face,arm);out.save(O/f'portrait-{i+1:02}.png'); x=i%4*512;y=i//4*550;board.paste(out,(x,y),out);d.text((x+12,y+520),f'{i+1:02} · {name}',font=font,fill='#222');report['portraits'].append({'id':i+1,'source_lot_C':j,'armure':name,'pixels_visage_y0_280_identiques':bool(np.array_equal(np.array(face)[:280],np.array(out)[:280]))})
board.save(D/'BB_lot_D_corrige_portraits.png'); compare=Image.new('RGB',(1024,520),bg);d=ImageDraw.Draw(compare)
for row,name in enumerate(['rouge','bleue']):
 for col,folder in enumerate([old,O]):
  im=Image.open(folder/f'armure-{name}.png').convert('RGBA').crop((0,280,512,512));compare.paste(im,(col*512,row*260+25),im);d.text((col*512+10,row*260+3),f'{name} — '+('avant' if col==0 else 'corrigé'),font=font,fill='#222')
compare.save(D/'BB_lot_D_corrige_armures.png');(O/'rapport.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));shutil.copy2('/tmp/fixd.py',O/'reproduction.py')
with zipfile.ZipFile(D/'BB_lot_D_corrige.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in O.iterdir():z.write(f,f.name)
 for f in ['BB_lot_D_corrige_armures.png','BB_lot_D_corrige_portraits.png']:z.write(D/f,f)
print(report)
