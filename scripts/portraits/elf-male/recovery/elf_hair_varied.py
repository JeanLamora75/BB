from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, cv2, json, hashlib
r=Path('/mnt/data'); out=r/'elf_hair_varied';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=json.loads((r/'elf_hair_candidates/audit.json').read_text()); rev=json.loads((r/'elf_hair_reposition/audit.json').read_text()); src=r/'a_clean_graphic_asset_sheet_on_a_transparent_chec.png'; assert sha(src)==old['source_sha256']; a=np.array(Image.open(src).convert('RGBA')); _,labels,stats,_=cv2.connectedComponentsWithStats((a[:,:,3]>12).astype('uint8'),8)
comps=[i for i,s in enumerate(stats) if i and s[4]>10000];comps.sort(key=lambda i:(0 if stats[i][1]<330 else 1 if stats[i][1]<665 else 2,stats[i][0]));assert len(comps)==15
ear=Image.new('L',(512,512));d=ImageDraw.Draw(ear);d.polygon([(155,185),(190,207),(197,220),(201,257),(195,259),(183,246),(174,232),(168,213)],fill=255);d.polygon([(355,185),(321,207),(314,220),(309,257),(316,259),(328,246),(337,232),(343,213)],fill=255);ear=np.asarray(ear)
def clip(h):
 ar=np.array(h);ar[:,:,3][ear>0]=0;return Image.fromarray(ar)
# historical faces, not a reconstruction of latest individual assets
names=['E01_S01_N01_B01','E02_S02_N08_B03','E03_S03_N10_B09','E04_S04_N02_B07','E11_S11_N08_B07','E12_S12_N10_B08','E05_S05_N02_B03','E06_S06_N08_B05','E13_S13_N09_B02','E11_S11_N01_B01','E13_S14_N01_B06','E03_S03_N03_B03','E01_S01_N09_B08','E14_S13_N10_B04','E14_S14_N03_B09']
ha=json.loads((r/'elf_lot3_revision/audit.json').read_text()); expected={'_'.join(v['ids']):v['sha256'] for v in ha['assemblages']};
# targeted translations in 512 space: down positive. H06 hairline was too low in original anchor; raise. H05 H07 H11 empirically lower or raise based on review.
shifts={'H02':(0,5),'H05':(0,-7),'H06':(0,-12),'H07':(0,5),'H10':(0,5),'H11':(0,5),'H15':(0,5)}
board=Image.new('RGB',(1800,1170),'#e9e5e2');d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);records=[]
for j,(lab,v,w,name) in enumerate(zip(comps,old['records'],rev['records'],names)):
 k=v['id'];x,y,ww,hh,_=map(int,stats[lab]);assert [x,y,ww,hh]==v['source_component_bbox'];crop=a[y:y+hh,x:x+ww].copy();crop[:,:,3]=np.where(labels[y:y+hh,x:x+ww]==lab,crop[:,:,3],0); im=Image.fromarray(crop);scale=v['scale']; px,py=v['position'];im=im.resize((round(ww*scale),round(hh*scale)),Image.Resampling.LANCZOS);h=Image.new('RGBA',(512,512));h.paste(im,(px,py))
 if w['adjustment']:
  sx,sy,dx,dy=w['adjustment'];iw,ih=im.size;split=max(1,min(ih-1,158-py));nw=round(iw*sx);upper=im.crop((0,0,iw,split)).resize((nw,split),Image.Resampling.LANCZOS);lower=im.crop((0,split,iw,ih)).resize((nw,round((ih-split)*sy)),Image.Resampling.LANCZOS);xx=round(256+(px-256)*sx+dx);yy=py+dy;h=Image.new('RGBA',(512,512));h.paste(upper,(xx,yy));h.paste(lower,(xx,yy+split))
 tmp=out/f'{k}_previous.png';clip(h).save(tmp);match=sha(tmp)==w['sha256']; dx,dy=shifts.get(k,(0,0)); moved=Image.new('RGBA',(512,512));moved.paste(h,(dx,dy));h=clip(moved);hp=out/f'{k}_hair.png';h.save(hp)
 p=r/'elf_lot3_revision'/f'{name}.png';p=p if p.exists() else r/'elf_corrected'/f'{name}.png'; face=Image.open(p).convert('RGBA');assert face.size==(512,512); final=Image.alpha_composite(face,h);mask=np.asarray(h)[:,:,3];assert np.array_equal(np.asarray(final)[mask==0],np.asarray(face)[mask==0]);fp=out/f'{k}.png';final.save(fp);xx=j%5*360;yy=j//5*390;board.paste(final.convert('RGB').resize((360,360),Image.Resampling.LANCZOS),(xx,yy));d.text((xx+8,yy+365),f'{k}  {name.replace("_"," / ")}',font=font,fill='#222');records.append({'id':k,'historical_face':str(p.relative_to(r)),'face_sha256':sha(p),'face_matches_lot3_audit':sha(p)==expected.get(name) if name in expected else None,'previous_hair_sha256_matches':match,'shift': [dx,dy],'hair_sha256':sha(hp),'render_sha256':sha(fp)})
board.save(r/'elf_hair_varied_15.png');(out/'audit.json').write_text(json.dumps({'status':'exploratory historical face composites; not latest individual assets; ear mask provisional','records':records},indent=2));print('hair matches',sum(v['previous_hair_sha256_matches'] for v in records),'face matches',sum(v['face_matches_lot3_audit']==True for v in records))
