from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, cv2, hashlib,json
r=Path('/mnt/data'); out=r/'elf_hair_lot2_aligned';out.mkdir(exist_ok=True)
src=r/'grille_de_huit_coiffures_stylisées.png'; a=np.array(Image.open(src)); _,lab,stats,_=cv2.connectedComponentsWithStats((a[:,:,3]>20).astype('uint8'),8)
comps=[i for i,s in enumerate(stats) if i and s[4]>1000]; comps.sort(key=lambda i:(stats[i][1]>500,stats[i][0]));
# source index, local frontal tip, scale, vertical target, historical face
spec=[(0,(119,165),.58,160,'E01_S01_N09_B08'),(1,(126,163),.60,158,'E03_S03_N10_B09'),(2,(163,159),.53,157,'E12_S12_N10_B08'),(3,(100,154),.59,158,'E13_S13_N09_B02'),(4,(156,170),.53,159,'E06_S06_N08_B05'),(5,(130,165),.55,158,'E02_S02_N08_B03'),(7,(159,174),.58,157,'E14_S14_N03_B09')]
board=Image.new('RGB',(4*512,2*550),'#dedad7');d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20); records=[]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for j,(idx,(cx,cy),sc,ty,name) in enumerate(spec):
 k=f'H{16+j:02}';i=comps[idx];x,y,w,h,_=map(int,stats[i]); ar=a[y:y+h,x:x+w].copy();ar[:,:,3]=np.where(lab[y:y+h,x:x+w]==i,ar[:,:,3],0); im=Image.fromarray(ar)
 # shorten the upright crest only above the hairline, preserving the side sections
 if idx==0:
  cut=125; top=im.crop((0,0,w,cut)).resize((w,round(cut*.70)),Image.Resampling.LANCZOS); lower=im.crop((0,cut,w,h)); t=Image.new('RGBA',(w,top.height+lower.height));t.paste(top);t.paste(lower,(0,top.height));im=t;cy-=cut-top.height
 im=im.resize((round(im.width*sc),round(im.height*sc)),Image.Resampling.LANCZOS); hair=Image.new('RGBA',(512,512)); pos=(round(256-cx*sc),round(ty-cy*sc));dx,dy=[(0,3),(5,-4),(4,3),(-11,2),(2,-10),(0,3),(-5,0)][j]; pos=(pos[0]+dx,pos[1]+dy); hair.paste(im,pos)
 p=r/'elf_lot3_revision'/f'{name}.png';face=Image.open(p).convert('RGBA');assert face.size==(512,512)
 # Preserve visible ears using the provisional ear region used for earlier exploratory hair tests.
 ear=Image.new('L',(512,512)); ed=ImageDraw.Draw(ear);ed.polygon([(155,185),(190,207),(197,220),(201,257),(195,259),(183,246),(174,232),(168,213)],fill=255);ed.polygon([(355,185),(321,207),(314,220),(309,257),(316,259),(328,246),(337,232),(343,213)],fill=255);ha=np.array(hair);ha[:,:,3][np.asarray(ear)>0]=0;hair=Image.fromarray(ha)
 hp=out/f'{k}_hair.png';hair.save(hp); final=Image.alpha_composite(face,hair);assert np.array_equal(np.asarray(final)[ha[:,:,3]==0],np.asarray(face)[ha[:,:,3]==0]); fp=out/f'{k}.png';final.save(fp);xx=j%4*512;yy=j//4*550;board.paste(final.convert('RGB'),(xx,yy));d.text((xx+12,yy+516),f'{k}  {name}',font=font,fill='#222');records.append(dict(id=k,source_index=idx+1,source_bbox=[x,y,w,h],position=pos,scale=sc,face=name,face_sha256=sha(p),hair_sha256=sha(hp),render_sha256=sha(fp)))
board.save(r/'elf_hair_lot2_aligned.png');(out/'audit.json').write_text(json.dumps({'status':'exploratory','source_sha256':sha(src),'records':records},indent=2))
