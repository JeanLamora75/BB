from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np, cv2, hashlib,json,shutil
r=Path('/mnt/data'); old=r/'elf_hair_lot2_aligned'; out=r/'elf_hair_lot2_revision2';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
records=json.loads((old/'audit.json').read_text())['records']; src=r/'grille_de_huit_coiffures_stylisées.png'; a=np.array(Image.open(src)); _,lab,stats,_=cv2.connectedComponentsWithStats((a[:,:,3]>20).astype('uint8'),8)
comps=[i for i,s in enumerate(stats) if i and s[4]>1000];comps.sort(key=lambda i:(stats[i][1]>500,stats[i][0]));
# trace original ear outline at 4x, including black ink; no modification to anatomy
mask=Image.new('L',(2048,2048)); d=ImageDraw.Draw(mask)
for pts in [[(155,186),(158,186),(188,205),(193,215),(198,235),(200,251),(201,258),(194,259),(188,254),(183,246),(177,239),(173,230),(169,216),(164,205)],[(355,186),(352,186),(322,205),(317,215),(312,235),(310,251),(309,258),(316,259),(322,254),(327,246),(333,239),(337,230),(341,216),(346,205)]]: d.polygon([(x*4,y*4) for x,y in pts],fill=255)
mask=mask.resize((512,512),Image.Resampling.LANCZOS); mask=mask.point(lambda x:255 if x>=128 else 0)
changes={'H16':(0,0),'H17':(25,0),'H18':(0,0),'H19':(0,0),'H20':(25,0),'H21':(0,8),'H22':(0,0)}
tracked=[src]+list(old.glob('*.png'))+[r/'elf_lot3_revision'/f"{v['face']}.png" for v in records];before={str(p):sha(p) for p in tracked}
board=Image.new('RGB',(2048,1100),'#dedad7'); compare=Image.new('RGB',(1024,6*440),'#dedad7');font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);bd=ImageDraw.Draw(board);cd=ImageDraw.Draw(compare);results=[]
for j,v in enumerate(records):
 k=v['id']; dx,dy=changes[k]; p=r/'elf_lot3_revision'/f"{v['face']}.png"; face=Image.open(p).convert('RGBA'); hp=out/f'{k}_hair.png';fp=out/f'{k}.png'
 if k=='H22':
  shutil.copyfile(old/hp.name,hp);shutil.copyfile(old/fp.name,fp); final=Image.open(fp).convert('RGBA')
 else:
  i=comps[v['source_index']-1];x,y,w,h,_=map(int,stats[i]); ar=a[y:y+h,x:x+w].copy();ar[:,:,3]=np.where(lab[y:y+h,x:x+w]==i,ar[:,:,3],0); im=Image.fromarray(ar)
  if k=='H16':
   cut=125; top=im.crop((0,0,w,cut)).resize((w,round(cut*.70)),Image.Resampling.LANCZOS); lower=im.crop((0,cut,w,h)); t=Image.new('RGBA',(w,top.height+lower.height));t.paste(top);t.paste(lower,(0,top.height));im=t
  if k=='H18':
   # retain the drawn crest, shorten the long sideburns and raise crest volume above the frontal root
   cut=170; top=im.crop((0,0,w,cut)).resize((w,round(cut*1.16)),Image.Resampling.LANCZOS); lower=im.crop((0,cut,w,h)); lower=lower.resize((w,round(lower.height*.78)),Image.Resampling.LANCZOS); t=Image.new('RGBA',(w,top.height+lower.height));t.paste(top);t.paste(lower,(0,top.height));im=t;dy=-round((top.height-cut)*v['scale'])
  sc=v['scale'];im=im.resize((round(im.width*sc),round(im.height*sc)),Image.Resampling.LANCZOS);hair=Image.new('RGBA',(512,512));hair.paste(im,(v['position'][0]+dx,v['position'][1]+dy));ha=np.array(hair);ha[:,:,3][np.asarray(mask)>0]=0;hair=Image.fromarray(ha);hair.save(hp);final=Image.alpha_composite(face,hair);final.save(fp);assert np.array_equal(np.asarray(final)[ha[:,:,3]==0],np.asarray(face)[ha[:,:,3]==0]);assert np.array_equal(np.asarray(final)[np.asarray(mask)>0],np.asarray(face)[np.asarray(mask)>0])
 xx=j%4*512;yy=j//4*550;board.paste(final.convert('RGB'),(xx,yy));bd.text((xx+15,yy+517),k+(' — inchangée' if k=='H22' else ' — corrigée'),font=font,fill='#222')
 if j<6:
  for col,img in enumerate([Image.open(old/fp.name),final]):
   crop=img.crop((85,35,427,320)).convert('RGB').resize((512,426),Image.Resampling.LANCZOS);compare.paste(crop,(col*512,j*440+14));cd.text((col*512+8,j*440),k+(' avant' if col==0 else ' après'),font=font,fill='#222')
 results.append({'id':k,'dx':dx,'dy':dy,'hair_sha256':sha(hp),'render_sha256':sha(fp),'face_sha256':sha(p),'source_unchanged':True})
assert before=={str(p):sha(p) for p in tracked};assert sha(out/'H22.png')==sha(old/'H22.png') and sha(out/'H22_hair.png')==sha(old/'H22_hair.png');board.save(r/'elf_hair_lot2_revision2.png');compare.save(r/'elf_hair_lot2_revision2_compare.png');(out/'audit.json').write_text(json.dumps({'status':'exploratory','records':results,'tracked_sources':before,'ear_mask':'hand traced provisional from original template','H18':'source crest upper 116%, lower 78%, approximate model'},indent=2));print('OK',len(results))
