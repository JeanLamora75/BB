from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, cv2, hashlib,json,shutil
r=Path('/mnt/data');old=r/'elf_hair_lot2_revision2';out=r/'elf_hair_lot2_revision3';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
records=json.loads((r/'elf_hair_lot2_aligned/audit.json').read_text())['records']; src=r/'grille_de_huit_coiffures_stylisées.png'; a=np.array(Image.open(src)); _,lab,stats,_=cv2.connectedComponentsWithStats((a[:,:,3]>20).astype('uint8'),8);comps=[i for i,s in enumerate(stats) if i and s[4]>1000];comps.sort(key=lambda i:(stats[i][1]>500,stats[i][0]));
mask=Image.new('L',(512,512)); d=ImageDraw.Draw(mask)
for pts in [[(155,186),(158,186),(188,205),(193,215),(198,235),(200,251),(201,258),(194,259),(188,254),(183,246),(177,239),(173,230),(169,216),(164,205)],[(355,186),(352,186),(322,205),(317,215),(312,235),(310,251),(309,258),(316,259),(322,254),(327,246),(333,239),(337,230),(341,216),(346,205)]]:d.polygon(pts,fill=255)
tracked=[src]+list(old.glob('*.png'))+[r/'elf_lot3_revision'/f"{v['face']}.png" for v in records];before={str(p):sha(p) for p in tracked}
params={'H17':(.68,.61,150,64),'H18':(.60,.59,158,66),'H20':(.53,.43,161,75)}
board=Image.new('RGB',(4*512,2*540),'#dedad7'); compare=Image.new('RGB',(2*450,4*410),'#dedad7');bd=ImageDraw.Draw(board);cd=ImageDraw.Draw(compare);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);results=[];j2=0
for j,v in enumerate(records):
 k=v['id'];p=r/'elf_lot3_revision'/f"{v['face']}.png";face=Image.open(p).convert('RGBA');hp=out/f'{k}_hair.png';fp=out/f'{k}.png'
 if k in ['H16','H19','H22']:
  shutil.copyfile(old/hp.name,hp);shutil.copyfile(old/fp.name,fp); final=Image.open(fp).convert('RGBA'); assert sha(hp)==sha(old/hp.name) and sha(fp)==sha(old/fp.name)
 else:
  hair=Image.new('RGBA',(512,512))
  if k=='H21': hair.paste(Image.open(old/hp.name).convert('RGBA'),(0,5))
  else:
   i=comps[v['source_index']-1];x,y,w,h,_=map(int,stats[i]);ar=a[y:y+h,x:x+w].copy();ar[:,:,3]=np.where(lab[y:y+h,x:x+w]==i,ar[:,:,3],0);im=Image.fromarray(ar)
   if k=='H18':
    cut=225; top=im.crop((0,0,w,cut));lower=im.crop((0,cut,w,h)).resize((w,round((h-cut)*.55)),Image.Resampling.LANCZOS);im=Image.new('RGBA',(w,top.height+lower.height));im.paste(top);im.paste(lower,(0,cut))
   sx,sy,px,py=params[k];im=im.resize((round(im.width*sx),round(im.height*sy)),Image.Resampling.LANCZOS);hair.paste(im,(px,py))
  ha=np.array(hair);ha[:,:,3][np.asarray(mask)>0]=0;hair=Image.fromarray(ha);hair.save(hp);final=Image.alpha_composite(face,hair);final.save(fp);assert np.array_equal(np.asarray(final)[ha[:,:,3]==0],np.asarray(face)[ha[:,:,3]==0]);assert np.array_equal(np.asarray(final)[np.asarray(mask)>0],np.asarray(face)[np.asarray(mask)>0])
  for col,img in enumerate([Image.open(old/fp.name),final]):
   crop=img.crop((85,35,427,340)).convert('RGB').resize((450,390),Image.Resampling.LANCZOS);compare.paste(crop,(col*450,j2*410+20));cd.text((col*450+8,j2*410),k+(' avant' if col==0 else ' après'),font=font,fill='#222')
  j2+=1
 xx=j%4*512;yy=j//4*540;board.paste(final.convert('RGB'),(xx,yy));bd.text((xx+15,yy+514),k+(' — conservée' if k in ['H16','H19','H22'] else ' — corrigée'),font=font,fill='#222');results.append({'id':k,'hair_sha256':sha(hp),'render_sha256':sha(fp),'face_sha256':sha(p),'parameters':params.get(k,'dy +5' if k=='H21' else 'unchanged')})
assert before=={str(p):sha(p) for p in tracked};board.save(r/'elf_hair_lot2_revision3.png');compare.save(r/'elf_hair_lot2_revision3_compare.png');(out/'audit.json').write_text(json.dumps({'status':'exploratory','records':results,'tracked_sources':before,'limitations':'historical face renders, provisional ear masks, geometry adjusted before composition'},indent=2));print('OK',len(results))
