from pathlib import Path
import json, hashlib, cv2, numpy as np
from PIL import Image,ImageDraw,ImageFont
r=Path('/mnt/data'); out=r/'elf_hair_candidates';out.mkdir(exist_ok=True);(out/'calques').mkdir(exist_ok=True);(out/'extraits').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
reg=json.loads((r/'elf_ELF06B/anchors.json').read_text()); paths={k:r/v['source'] for k,v in reg['assets'].items()}; bp=r/reg['template']['path']; source=r/'a_clean_graphic_asset_sheet_on_a_transparent_chec.png'; tracked={str(p):sha(p) for p in [*paths.values(),bp,source]};assert all(sha(paths[k])==v['sha256'] for k,v in reg['assets'].items());assert sha(bp)==reg['template']['sha256']
base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS); a=np.array(Image.open(source).convert('RGBA')); _,labels,stats,_=cv2.connectedComponentsWithStats((a[:,:,3]>12).astype('uint8'),8)
# Hair components are large connected regions; labels are separate small regions.
components=[i for i,s in enumerate(stats) if i and s[4]>10000];assert len(components)==15
components.sort(key=lambda i:(0 if stats[i][1]<330 else 1 if stats[i][1]<665 else 2,stats[i][0]))
# Hand annotated center of hairline and cap width, in half-size source preview coordinates.
anchors=[(77,51,86),(230,65,88),(375,53,96),(523,50,93),(683,77,110),(75,116+116,81),(229,227,91),(377,219,87),(525,222,89),(686,223,113),(77,394,88),(226,387,88),(374,392,86),(525,394,89),(687,394,112)]
# H06 center of front hairline is at y~232 on the half-size sheet.
# Exclude ear silhouette from the composited hair alpha; original source ears are not imported.
ear=Image.new('L',(512,512)); d=ImageDraw.Draw(ear);d.polygon([(155,185),(190,207),(197,220),(201,257),(195,259),(183,246),(174,232),(168,213)],fill=255);d.polygon([(355,185),(321,207),(314,220),(309,257),(316,259),(328,246),(337,232),(343,213)],fill=255);ear=np.asarray(ear)
pol=json.loads((r/'elf_ELF07D/policies.json').read_text());font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);board=Image.new('RGB',(5*256,3*280),'#e9e5e2');draw=ImageDraw.Draw(board);records=[]
for j,(lab,(cx,cy,w)) in enumerate(zip(components,anchors),1):
 k=f'H{j:02}';x,y,ww,hh,_=map(int,stats[lab]); crop=a[y:y+hh,x:x+ww].copy();crop[:,:,3]=np.where(labels[y:y+hh,x:x+ww]==lab,crop[:,:,3],0); im=Image.fromarray(crop);im.save(out/'extraits'/f'{k}.png');scale=145/(2*w);hair=im.resize((round(ww*scale),round(hh*scale)),Image.Resampling.LANCZOS); px=round(256-(cx*2-x)*scale);py=round(158-(cy*2-y)*scale);layer=Image.new('RGBA',(512,512));layer.paste(hair,(px,py));arr=np.array(layer);arr[:,:,3]=np.where(ear>0,0,arr[:,:,3]);layer=Image.fromarray(arr);layer.save(out/'calques'/f'{k}.png');e=f'E{j if j<15 else 2:02}';s='S'+e[1:];n=f'N{(j-1)%10+1:02}';b=f'B{(j-1)%9+1:02}';face=base.copy();order=[n,e] if pol[e+'_'+n]['order']=='N,E' else [e,n]
 for p in [*order,s,b]:face=Image.alpha_composite(face,Image.open(paths[p]).convert('RGBA'))
 final=Image.alpha_composite(face,layer);assert np.array_equal(np.array(final)[arr[:,:,3]==0],np.array(face)[arr[:,:,3]==0]);final.save(out/f'{k}_montage.png');xx=(j-1)%5*256;yy=(j-1)//5*280;board.paste(final.convert('RGB').resize((256,256)),(xx,yy));draw.text((xx+8,yy+258),f'{k}  {e}/{s}/{n}/{b}',font=font,fill='#222');records.append({'id':k,'source_component_bbox':[x,y,ww,hh],'scale':scale,'position':[px,py],'sha256':sha(out/'calques'/f'{k}.png'),'outside_alpha_identical':True,'clipped_canvas':px<0 or py<0 or px+hair.width>512 or py+hair.height>512})
assert tracked=={p:sha(Path(p)) for p in tracked};board.save(r/'elf_hair_pillow_preview.png');(out/'audit.json').write_text(json.dumps({'status':'exploratory','source_sha256':sha(source),'template_sha256':sha(bp),'tracked_unchanged':len(tracked),'records':records,'limitations':'Approximate hairline anchors and ear exclusion polygons; no official engine, no front/back separation, no recolor masks.'},indent=2));print(len(records),len(tracked))
