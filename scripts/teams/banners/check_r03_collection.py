from pathlib import Path
import sys, json, zipfile, hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
import os
D=Path(os.environ.get('BB_INPUT_DIR','/mnt/data'));ROOT=D/'BB-R03-COLLECTION';BASE='assets/teams/banners';EV='_bmad-output/test-artifacts/teams/banners';E=ROOT/EV;S=ROOT/'scripts/teams/banners'; work=D/'r03-pilot02-input'
sys.path.insert(0,str(S));from recolor_emblems_r03 import colorize,apply_painted,paste
sys.path.insert(0,str(work/'scripts/teams/banners'));import motifs
z=zipfile.ZipFile(D/'BB-bannieres-sauvegarde-complete-2026-12-07.zip');assert (work/'scripts/teams/banners/motifs.py').read_bytes()==z.read('scripts/teams/banners/motifs.py')
combos=[('b01','m01','#78302e','#dac39a'),('b02','m03','#304e75','#d4ad54'),('b04','m09','#3c5a3d','#ded3b6')];banners=[]
for b,m,c1,c2 in combos:
 folder=work/BASE/'shapes'/b
 for name in ['base.png','fabric-mask.png','trim-mask.png','lighting.png','hardware.png','wear-mask.png']:assert (folder/name).read_bytes()==z.read(f'{BASE}/shapes/{b}/{name}')
 assert (work/BASE/'motifs'/f'{m}.json').read_bytes()==z.read(f'{BASE}/motifs/{m}.json')
 sh=motifs.load_shape(folder);wear=np.array(Image.open(folder/'wear-mask.png').convert('L'));geo=motifs.geometry(sh[0],sh[3],sh[2],b);ban=motifs.render(sh,motifs.load_motif(work/BASE/'motifs'/f'{m}.json'),c1,c2,geo=geo,wear=wear,shape_id=b);banners.append((b,m,c1,c2,sh,wear,geo,ban))
records=json.loads((E/'batch-records.json').read_text()) if (E/'batch-records.json').exists() else json.loads((E/'rapport-r03-collection.json').read_text())['results']; font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',27)
for plate in map(int,sys.argv[1:]):
 subset=[q for q in records if q['plate']==plate]; subset=subset if plate<=2 else [subset[0],subset[len(subset)//2],subset[-1]];cols=4 if len(subset)==16 else 5;rows=(len(subset)+cols-1)//cols;c=Image.new('RGB',(cols*300,rows*340+55),'#26282c');dr=ImageDraw.Draw(c);dr.text((15,12),f'BB — R03 | P{plate:02} — assemblages Pillow',font=title,fill='white')
 for i,q in enumerate(subset):
  folder=ROOT/q['path']; neutral=np.array(Image.open(folder/'emblem-neutral.png').convert('RGBA'));masks=[np.array(Image.open(folder/f'mask-{k}.png').convert('L')) for k in ['primary','secondary','protected']]
  b,m,c1,c2,sh,wear,geo,ban=banners[i%3]; paint=colorize(neutral,masks,c2,c1);im,changed=apply_painted(ban,sh,wear,paint,geo,(c1,c2));arr=np.array(im);before=np.array(ban);assert changed>0 and np.array_equal(arr[:,:,3],before[:,:,3]) and np.array_equal(arr[sh[0]==0],before[sh[0]==0]);q['assembly']={'shape':b,'motif':m,'changed_pixels':changed,'alpha_exact':True,'nontextile_exact':True};(folder/'meta.json').write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n')
  x=i%cols*300;y=55+i//cols*340;dr.text((x+150,y+8),q['id']+' · '+q['label'],font=font,fill='white',anchor='mt');paste(c,im.crop(im.getchannel('A').getbbox()),x+3,y+32,294,278);dr.text((x+150,y+323),b.upper()+' / '+m.upper(),font=font,fill='white',anchor='mm')
 c.save(E/f'r03-p{plate:02}-assemblages.jpg',quality=94,subsampling=0); print('rendered',plate,flush=True)
