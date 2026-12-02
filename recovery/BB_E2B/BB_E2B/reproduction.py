from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageFont
import numpy as np,json,hashlib
R=Path(__file__).parent; S=R/'sources'; C=R/'calques'; P=R/'portraits'; C.mkdir(exist_ok=True); P.mkdir(exist_ok=True)
src=Image.open(S/'planche.png').convert('RGB'); base=Image.open(S/'base.png').convert('RGBA')
# Polygones repérés sur les bandes de la planche, sans sourcils intentionnellement.
# Coordonnées locales de chaque œil, extrémités, paupière haute et basse.
settings=[(1,'Neutre',[(22,45),(47,26),(76,17),(116,16),(149,30),(174,58),(160,69),(108,78),(67,75),(37,60)],[(285,58),(304,31),(334,18),(375,16),(410,26),(438,43),(422,63),(390,77),(340,77),(302,69)]),
(3,'Déterminé',[(23,23),(59,12),(104,12),(137,23),(171,49),(177,60),(152,67),(110,65),(65,60),(38,42)],[(282,53),(300,33),(334,18),(373,13),(410,17),(444,28),(422,49),(395,62),(348,69),(302,65)]),
(4,'Rond',[(23,33),(48,24),(76,5),(117,2),(147,17),(176,45),(173,56),(143,68),(105,69),(69,60),(44,46)],[(290,46),(308,21),(334,5),(374,3),(404,14),(431,31),(446,38),(422,56),(392,69),(351,70),(312,62)]),
(5,'Amande',[(17,29),(44,20),(80,16),(118,18),(149,35),(179,67),(158,75),(112,81),(64,74),(37,56)],[(288,66),(311,41),(337,22),(373,16),(412,18),(449,29),(428,55),(400,74),(355,81),(311,76)]),
(6,'Plissé',[(17,40),(43,32),(80,33),(116,34),(150,42),(177,56),(150,62),(110,59),(64,57),(34,52)],[(282,53),(310,42),(345,34),(381,32),(416,35),(443,42),(419,54),(382,60),(340,59),(305,62)]),
(7,'Fatigué',[(12,45),(40,35),(79,21),(118,15),(149,25),(169,40),(166,52),(128,67),(84,72),(44,60)],[(280,40),(302,23),(337,15),(373,23),(415,38),(444,47),(421,63),(384,72),(340,69),(302,56)]),
(8,'Méfiant',[(15,35),(44,26),(76,22),(111,26),(141,34),(163,48),(157,61),(121,69),(76,70),(43,58)],[(281,48),(300,33),(334,25),(370,25),(410,30),(438,39),(417,61),(380,70),(335,68),(300,60)]),
(10,'Paupières tombantes',[(13,47),(44,37),(77,24),(113,16),(143,25),(169,42),(165,56),(129,72),(84,76),(42,64)],[(282,44),(301,25),(335,17),(373,26),(414,40),(444,47),(421,65),(381,76),(336,73),(300,59)])]
records=[]; layers=[]; portraits=[]; armed=[]; crops=[]
for j,(i,name,*polys) in enumerate(settings,3):
 c=(i-1)//5;r=(i-1)%5; y=[194,365,534,702,873][r]-8;x=235+c*770
 strip=src.crop((x,y,x+480,y+90)); layer=Image.new('RGBA',(512,512));
 for poly,target in zip(polys,[(222,212),(290,212)]):
  m=Image.new('L',strip.size);ImageDraw.Draw(m).polygon(poly,fill=255);m=m.filter(ImageFilter.GaussianBlur(2.2)); b=m.getbbox(); patch=strip.convert('RGBA');patch.putalpha(m);patch=patch.crop(b); scale=0.265; patch=patch.resize((round(patch.width*scale),round(patch.height*scale)),Image.Resampling.LANCZOS);layer.alpha_composite(patch,(round(target[0]-patch.width/2),round(target[1]-patch.height/2)))
 a=np.array(layer);rgb=a[:,:,:3].astype(float);blue=np.clip((rgb[:,:,2]-rgb[:,:,0]-8)/40,0,1)*np.clip((rgb[:,:,2]-rgb[:,:,1]+5)/30,0,1);mask=np.round(blue*a[:,:,3]).astype('uint8');id=f'human-male-eyes-{j:04d}';layer.save(C/(id+'.png'));Image.fromarray(mask).save(C/(id+'-iris-mask.png'));layers.append(layer)
 for b in [1,2]:
  face=base.copy();
  for n in ['nez-0001','bouche-0001']:face.alpha_composite(Image.open(S/(n+'.png')).convert('RGBA'))
  face.alpha_composite(layer); brow=Image.open(S/f'sourcils-{b:04d}.png').convert('RGBA');face.alpha_composite(brow);face.save(P/f'{j:04d}-sourcils-{b:02d}.png');portraits.append(face)
  if b==1:
   face=face.copy();face.alpha_composite(Image.open(S/'armure.png').convert('RGBA'));face.alpha_composite(Image.open(S/'coiffure.png').convert('RGBA'));face.save(P/f'{j:04d}-armure.png');armed.append(face)
 records.append({'id':id,'nom':name,'source_panel':i,'crop':[x,y,x+480,y+90],'bbox':layer.getbbox(),'iris_mask_pixels':int((mask>32).sum()),'sha256_rgba':hashlib.sha256(layer.tobytes()).hexdigest()})
def board(ims,names,cols,path,crop=None,tile=240):
 rows=(len(ims)+cols-1)//cols; page=Image.new('RGB',(cols*tile,rows*(tile+26)), '#eee9e2');d=ImageDraw.Draw(page);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
 for i,(im,name) in enumerate(zip(ims,names)):
  x=i%cols*tile;y=i//cols*(tile+26);v=im.crop(crop) if crop else im.copy();v=v.resize((tile,round(tile*v.height/v.width)),Image.Resampling.LANCZOS) if crop else v.resize((tile,tile),Image.Resampling.LANCZOS);page.paste(v,(x,y+(tile-v.height)//2),v);d.text((x+tile/2,y+tile+4),name,font=font,fill='#28242a',anchor='mt')
 page.save(path)
names=[s[1] for s in settings];board(armed,names,4,R/'armures.png');board(portraits,[f'{n} / S{b}' for n in names for b in [1,2]],4,R/'regards.png',(185,175,327,317));board(layers,names,4,R/'calques.png',(190,185,322,245));
(R/'rapport.json').write_text(json.dumps({'base_sha256_rgba':hashlib.sha256(base.tobytes()).hexdigest(),'nouveaux_calques':8,'assemblages':len(portraits)+len(armed),'source':'planche graphique générée précédemment','note':'Extraction et assemblage Pillow réels; masques iris candidats; sourcils et raccords à contrôler visuellement. Le regard méfiant conserve son décalage pupillaire intentionnel. Aucun changement de source ni génération IA pendant le traitement.','composants':records},ensure_ascii=False,indent=2))
