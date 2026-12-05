from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib
r=Path('/mnt/data'); out=r/'elf_hair_reposition';out.mkdir(exist_ok=True);(out/'calques').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
reg=json.loads((r/'elf_ELF06B/anchors.json').read_text()); paths={k:r/v['source'] for k,v in reg['assets'].items()}; bp=r/reg['template']['path']; old=r/'elf_hair_candidates'; records=json.loads((old/'audit.json').read_text())['records']; tracked={p:sha(p) for p in [bp,*paths.values(),*list((old/'calques').glob('*.png')),*list((old/'extraits').glob('*.png'))]};assert all(sha(paths[k])==v['sha256'] for k,v in reg['assets'].items());assert sha(bp)==reg['template']['sha256']
base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS);face=base.copy()
for k in ['N01','E01','S01','B01']:face=Image.alpha_composite(face,Image.open(paths[k]).convert('RGBA'))
# Width expansion around the hairline, lengthening only below hairline in extraction stage. dx,dy in 512 space.
params={'H01':(1.02,1.19,0,0),'H03':(1.02,1.25,0,-1),'H04':(1.07,1.20,0,-1),'H05':(1.23,1.43,0,-6),'H07':(1.04,1.15,0,-2),'H08':(1.03,1.20,0,0),'H09':(1.10,1.27,0,-2),'H10':(1.23,1.40,0,-4),'H11':(1.07,1.18,0,-2),'H12':(1.04,1.22,0,-1),'H14':(1.10,1.24,0,-2),'H15':(1.27,1.45,0,-4)}
ear=Image.new('L',(512,512));d=ImageDraw.Draw(ear);d.polygon([(155,185),(190,207),(197,220),(201,257),(195,259),(183,246),(174,232),(168,213)],fill=255);d.polygon([(355,185),(321,207),(314,220),(309,257),(316,259),(328,246),(337,232),(343,213)],fill=255);ear=np.asarray(ear)
board=Image.new('RGB',(1600,1050),'#e9e5e2');d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19);audit=[]
for j,v in enumerate(records):
 k=v['id']; p=old/'calques'/f'{k}.png'; h=Image.open(p).convert('RGBA')
 if k in params:
  sx,sy,dx,dy=params[k]; im=Image.open(old/'extraits'/f'{k}.png').convert('RGBA'); scale=v['scale']; px,py=v['position']; w,h0=round(im.width*scale),round(im.height*scale); im=im.resize((w,h0),Image.Resampling.LANCZOS); split=max(1,min(h0-1,158-py)); nw=round(w*sx); upper=im.crop((0,0,w,split)).resize((nw,split),Image.Resampling.LANCZOS); lower=im.crop((0,split,w,h0)).resize((nw,round((h0-split)*sy)),Image.Resampling.LANCZOS); x=round(256+(px-256)*sx+dx); y=py+dy; h=Image.new('RGBA',(512,512));h.paste(upper,(x,y));h.paste(lower,(x,y+split));a=np.array(h);a[:,:,3][ear>0]=0;h=Image.fromarray(a)
 h.save(out/'calques'/f'{k}.png');final=Image.alpha_composite(face,h);a=np.array(h)[:,:,3];assert np.array_equal(np.array(final)[a==0],np.array(face)[a==0]);final.save(out/f'{k}.png');x=j%5*320;y=j//5*350;board.paste(final.convert('RGB').resize((320,320),Image.Resampling.LANCZOS),(x,y));d.text((x+12,y+322),k+(' *' if k in params else ''),font=font,fill='#222');audit.append({'id':k,'adjustment':params.get(k),'sha256':sha(out/'calques'/f'{k}.png'),'outside_alpha_identical':True})
assert all(sha(p)==v for p,v in tracked.items());board.save(r/'elf_hair_reposition_15.png');(out/'audit.json').write_text(json.dumps({'unchanged_source_files':len(tracked),'records':audit,'status':'local exploratory; ear mask provisional'},indent=2));print(len(audit),len(tracked))
