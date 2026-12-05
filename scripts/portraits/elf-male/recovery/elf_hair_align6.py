from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, cv2, json, hashlib, shutil
r=Path('/mnt/data'); prior=r/'elf_hair_varied'; last=r/'elf_hair_fix6'; out=r/'elf_hair_align6';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=json.loads((r/'elf_hair_candidates/audit.json').read_text()); rev=json.loads((r/'elf_hair_reposition/audit.json').read_text()); prev=json.loads((prior/'audit.json').read_text()); lastaudit=json.loads((last/'audit.json').read_text()); src=r/'a_clean_graphic_asset_sheet_on_a_transparent_chec.png';assert sha(src)==old['source_sha256']; a=np.array(Image.open(src).convert('RGBA'));_,labels,stats,_=cv2.connectedComponentsWithStats((a[:,:,3]>12).astype('uint8'),8)
comps=[i for i,s in enumerate(stats) if i and s[4]>10000];comps.sort(key=lambda i:(0 if stats[i][1]<330 else 1 if stats[i][1]<665 else 2,stats[i][0]));assert len(comps)==15
fix={'H05':(1.05,0,17),'H06':(1.0,0,18),'H07':(1.13,-4,-3),'H10':(1.08,0,5),'H11':(1.12,0,-3),'H15':(1.09,0,5)}
# Visual measurements from previous comparison, converted from 280px crop of 312px to native pixels.
shifts={'H05':(4,5),'H06':(-11,5),'H07':(-2,5),'H10':(13,5),'H11':(12,3),'H15':(8,5)}
ear=Image.new('L',(512,512));d=ImageDraw.Draw(ear);d.polygon([(155,185),(190,207),(197,220),(201,257),(195,259),(183,246),(174,232),(168,213)],fill=255);d.polygon([(355,185),(321,207),(314,220),(309,257),(316,259),(328,246),(337,232),(343,213)],fill=255);ear=np.asarray(ear)
def clip(h):
 ar=np.array(h);ar[:,:,3][ear>0]=0;return Image.fromarray(ar)
tracked={p:sha(p) for p in [src,*prior.glob('*.png'),*last.glob('*.png'),*(r/v['historical_face'] for v in prev['records'])]}
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19);board=Image.new('RGB',(1800,1170),'#e9e5e2');d=ImageDraw.Draw(board);compare=Image.new('RGB',(1200,1230),'#e9e5e2');cd=ImageDraw.Draw(compare);records=[];idx=0
for j,(lab,v,w,p,q) in enumerate(zip(comps,old['records'],rev['records'],prev['records'],lastaudit['records'])):
 k=v['id']; facepath=r/p['historical_face'];assert sha(facepath)==p['face_sha256'];face=Image.open(facepath).convert('RGBA');previous=Image.open(last/f'{k}.png').convert('RGBA');assert sha(last/f'{k}.png')==q['render_sha256'];assert sha(last/f'{k}_hair.png')==q['hair_sha256']
 if k in shifts:
  x,y,ww,hh,_=map(int,stats[lab]);crop=a[y:y+hh,x:x+ww].copy();crop[:,:,3]=np.where(labels[y:y+hh,x:x+ww]==lab,crop[:,:,3],0);im=Image.fromarray(crop);scale=v['scale'];px,py=v['position'];im=im.resize((round(ww*scale),round(hh*scale)),Image.Resampling.LANCZOS);h=Image.new('RGBA',(512,512));h.paste(im,(px,py))
  if w['adjustment']:
   sx,sy,dx,dy=w['adjustment'];iw,ih=im.size;split=max(1,min(ih-1,158-py));nw=round(iw*sx);upper=im.crop((0,0,iw,split)).resize((nw,split),Image.Resampling.LANCZOS);lower=im.crop((0,split,iw,ih)).resize((nw,round((ih-split)*sy)),Image.Resampling.LANCZOS);xx=round(256+(px-256)*sx+dx);yy=py+dy;h=Image.new('RGBA',(512,512));h.paste(upper,(xx,yy));h.paste(lower,(xx,yy+split))
  dx,dy=p['shift'];m=Image.new('RGBA',(512,512));m.paste(h,(dx,dy));assert np.array_equal(np.array(clip(m)),np.array(Image.open(prior/f'{k}_hair.png')))
  sx,dx,dy=fix[k];h=m.transform((512,512),Image.Transform.AFFINE,(1/sx,0,256-(256+dx)/sx,0,1,-dy),resample=Image.Resampling.BICUBIC);assert np.array_equal(np.array(clip(h)),np.array(Image.open(last/f'{k}_hair.png')))
  if k=='H11':h=m # restore prior narrower version
  dx,dy=shifts[k];moved=Image.new('RGBA',(512,512));moved.paste(h,(dx,dy));h=clip(moved);final=Image.alpha_composite(face,h);mask=np.asarray(h)[:,:,3];assert np.array_equal(np.asarray(final)[mask==0],np.asarray(face)[mask==0]);assert np.array_equal(np.asarray(final)[ear>0],np.asarray(face)[ear>0]);h.save(out/f'{k}_hair.png');final.save(out/f'{k}.png');xx=(idx%2)*600;yy=(idx//2)*410
  for n,img in enumerate([previous,final]):compare.paste(img.crop((100,25,412,425)).convert('RGB').resize((280,359),Image.Resampling.LANCZOS),(xx+n*300,yy+30));cd.text((xx+n*300+8,yy+5),k+(' avant' if n==0 else ' après'),font=font,fill='#222')
  idx+=1
 else:
  for suffix in ['.png','_hair.png']:shutil.copyfile(last/f'{k}{suffix}',out/f'{k}{suffix}');assert sha(last/f'{k}{suffix}')==sha(out/f'{k}{suffix}')
  final=previous
 xx=j%5*360;yy=j//5*390;board.paste(final.convert('RGB').resize((360,360),Image.Resampling.LANCZOS),(xx,yy));d.text((xx+8,yy+365),k+(' *' if k in shifts else ' validée'),font=font,fill='#222');records.append({'id':k,'translation':shifts.get(k),'reference':'prior' if k=='H11' else 'last','hair_sha256':sha(out/f'{k}_hair.png'),'render_sha256':sha(out/f'{k}.png')})
assert all(sha(p)==s for p,s in tracked.items());board.save(r/'elf_hair_align6_15.png');compare.save(r/'elf_hair_align6_compare.png');(out/'audit.json').write_text(json.dumps({'status':'local exploratory historical faces, provisional ear mask','unchanged_sources':len(tracked),'records':records},indent=2));print('verified',len(tracked),'sources, 6 corrections, 9 exact copies')
