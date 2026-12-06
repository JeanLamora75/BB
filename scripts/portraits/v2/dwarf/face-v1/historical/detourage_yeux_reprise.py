from PIL import Image,ImageDraw,ImageFilter,ImageFont
from pathlib import Path
import numpy as np,zipfile,io,hashlib,json,shutil
p=Path('/mnt/data'); out=p/'reprise_yeux_lot';out.mkdir(exist_ok=True)
base=Image.open(p/'reprise_E02/base-512.png').convert('RGBA'); original=p/'nain_musclé_sans_visage_en_gros_plan.png';assert np.array_equal(np.array(base),np.array(Image.open(original).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)))
# Individual contours follow upper eyelid, lower orbit and lateral creases, excluding brow and nose.
polys={
'E05_A09':[[(9,16),(15,12),(21,8),(30,6),(39,7),(47,9),(54,13),(55,18),(50,24),(43,28),(31,31),(20,28),(12,23)],[(76,15),(82,10),(91,6),(102,6),(112,9),(119,12),(125,16),(124,22),(116,27),(104,30),(93,28),(83,24),(77,20)]],
'E07_B03':[[(10,17),(17,13),(25,9),(34,9),(43,12),(50,14),(55,17),(53,22),(47,27),(38,31),(27,31),(17,27),(10,22)],[(77,17),(84,13),(92,10),(101,9),(111,11),(119,14),(124,18),(122,23),(115,28),(104,31),(94,29),(85,26),(78,22)]],
'E09_B11':[[(10,16),(17,13),(26,11),(35,11),(44,12),(51,14),(55,17),(52,22),(45,27),(35,30),(23,29),(15,25),(10,21)],[(77,17),(84,14),(92,12),(102,11),(112,12),(120,14),(124,17),(122,23),(113,27),(103,29),(93,28),(83,24),(77,21)]],
'E10_C02':[[(9,17),(15,12),(23,8),(32,6),(41,7),(48,10),(54,15),(55,20),(50,25),(43,30),(32,33),(21,30),(13,25),(9,21)],[(76,16),(83,11),(92,7),(101,6),(112,8),(120,12),(125,17),(124,22),(116,28),(105,32),(94,31),(84,27),(77,22)]]}
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
records=[]; images=[]
with zipfile.ZipFile(p/'nains_selection_morphologique.zip') as z:
 for name,ps in polys.items():
  id=name.split('_')[0]; data=z.read('fragments/'+name+'.png'); src=Image.open(io.BytesIO(data)).convert('RGB'); m=Image.new('L',src.size);d=ImageDraw.Draw(m)
  for poly in ps:d.polygon(poly,fill=255)
  m=m.filter(ImageFilter.GaussianBlur(2));a=np.array(m);a[:6]=0;a[6:9]=(a[6:9]*np.array([.35,.65,.9])[:,None]).astype('uint8');m=Image.fromarray(a)
  rgba=src.convert('RGBA');rgba.putalpha(m);rgba=rgba.resize((148,44),Image.Resampling.LANCZOS);layer=Image.new('RGBA',(512,512));layer.paste(rgba,(182,207));arr=np.array(layer);arr[arr[:,:,3]==0,:3]=0;layer=Image.fromarray(arr);comp=Image.alpha_composite(base,layer);assert np.array_equal(np.array(base)[arr[:,:,3]==0],np.array(comp)[arr[:,:,3]==0]);
  (out/('source-'+name+'.png')).write_bytes(data); layer.save(out/(id+'-layer.png'));layer.getchannel('A').save(out/(id+'-support-alpha.png'));comp.save(out/(id+'-assemblage.png'));records.append(dict(id=id,source=name,source_sha256=hashlib.sha256(data).hexdigest(),layer_sha256=sha(out/(id+'-layer.png')),bbox=layer.getbbox(),outside_unchanged=True));images.append((id,src,layer,comp))
for f in (p/'reprise_E02').glob('E02-*.png'):shutil.copy2(f,out/f.name);assert sha(f)==sha(out/f.name)
base.save(out/'base-512.png');
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
board=Image.new('RGB',(1080,1100),'#e9e7e4');d=ImageDraw.Draw(board)
for i,(id,src,layer,comp) in enumerate(images):
 x=(i%2)*540;y=(i//2)*550;d.text((x+14,y+8),id+' — assemblage Pillow',font=font,fill='#202020');board.paste(comp.convert('RGB'),(x+14,y+36));
board.save(p/'nains_4_yeux_pillow.png')
board=Image.new('RGB',(850,4*220),'#eeeae5');d=ImageDraw.Draw(board)
for i,(id,src,layer,comp) in enumerate(images):
 y=i*220;d.text((12,y+6),id+'  |  Source',font=small,fill='black');d.text((440,y+6),'Calque isolé (fond gris)',font=small,fill='black');board.paste(src.resize((390,117),Image.Resampling.LANCZOS),(12,y+45));bg=Image.new('RGBA',(512,512),'#b6b6b6');bg.alpha_composite(layer);crop=bg.crop((182,207,330,251)).resize((390,116));board.paste(crop.convert('RGB'),(440,y+45));
board.save(p/'nains_4_yeux_detourage.png');(out/'inventaire.json').write_text(json.dumps({'base_original_sha256':sha(original),'E02_preserved':True,'candidates':records},indent=2));shutil.copy2(__file__,out/'detourage_yeux_reprise.py')
with zipfile.ZipFile(p/'nains_reprise_yeux_5.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in out.iterdir():z.write(f,f.name)
 for n in ['nains_4_yeux_pillow.png','nains_4_yeux_detourage.png']:z.write(p/n,n)
print(records)
