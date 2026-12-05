from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib
r=Path('/mnt/data'); out=r/'elf_ELF07B2';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
basep=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png'; original=Image.open(basep);base=original.convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
a=json.loads((r/'elf_hair_align6/audit.json').read_text()); b=json.loads((r/'elf_hair_lot2_revision3/audit.json').read_text()); expected={x['id']:x['hair_sha256'] for x in a['records']+b['records']}
ids=list(range(1,20))+[22]
# Manual landmark readings from the contact sheet: (frontal root, left temple, right temple), in tile coordinates (190x180), not from silhouette bounding box.
pts=[[(95,94),(59,111),(133,111)],[(97,98),(55,111),(141,110)],[(95,94),(60,110),(137,110)],[(96,95),(55,113),(138,113)],[(97,91),(50,113),(145,114)],[(95,101),(54,118),(135,117)],[(99,99),(57,118),(139,117)],[(95,95),(55,113),(135,113)],[(95,95),(56,113),(136,113)],[(101,101),(63,118),(141,118)],[(95,98),(56,117),(140,117)],[(95,93),(58,112),(135,112)],[(95,96),(55,111),(135,111)],[(95,93),(55,112),(137,112)],[(95,100),(55,118),(138,118)],[(95,98),(49,115),(140,115)],[(86,88),(52,110),(139,113)],[(95,96),(52,117),(140,117)],[(95,98),(53,116),(137,114)],[(95,96),(57,117),(136,117)]]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);board=Image.new('RGB',(1250,4*310),'#e9e5e1');d=ImageDraw.Draw(board);records={};tracked={basep:sha(basep)}
for j,i in enumerate(ids):
 k=f'H{i:02}';p=r/('elf_hair_align6' if i<=15 else 'elf_hair_lot2_revision3')/(k+'_hair.png') if i!=18 else r/'h18_candidate_1.png';tracked[p]=sha(p);im=Image.open(p);assert im.mode=='RGBA' and im.size==(512,512); ar=np.asarray(im)[:,:,3];ys,xs=np.where(ar>=64); anchors={};render=Image.alpha_composite(base,im); tile=render.crop((120,0,392,300)).resize((240,265)); x=j%5*250;y=j//5*310;board.paste(tile,(x+5,y+22));d.text((x+8,y+5),k,font=font,fill='black')
 for name,(u,v) in zip(['frontal_root','image_left_temple','image_right_temple'],pts[j]):
  px=round(120+u*272/190);py=round(v*300/180);dist=(xs-px)**2+(ys-py)**2;idx=np.argmin(dist); xx,yy=int(xs[idx]),int(ys[idx]);delta=float(dist[idx]**.5);norm=[(xx+.5)/512,(yy+.5)/512];anchors[name]={'px512':[xx,yy],'normalized_pixel_center':norm,'original_pixel_center':[norm[0]*original.width-.5,norm[1]*original.height-.5],'alpha':int(ar[yy,xx]),'snap_distance_px':round(delta,2)}; X=x+5+(xx-120)*240/272;Y=y+22+yy*265/300;d.ellipse((X-3,Y-3,X+3,Y+3),fill={'frontal_root':'#00e5ff','image_left_temple':'#ff45aa','image_right_temple':'#ff45aa'}[name],outline='black')
 records[k]={'source':str(p.relative_to(r)),'sha256':sha(p),'historical_hash_match':None if i==18 else sha(p)==expected[k],'alpha_bbox':im.getbbox(),'placement_512':[0,0],'anchors':anchors}
 if i==18:
  face=Image.open(r/'elf_lot3_revision/E12_S12_N10_B08.png').convert('RGBA');ref=Image.open(r/'H18_implantation_corrigee.png').convert('RGBA');records[k]['approved_render_pixel_match']=bool(np.array_equal(np.asarray(Image.alpha_composite(face,im)),np.asarray(ref)))
assert all(sha(p)==h for p,h in tracked.items());board.save(r/'elf_ELF07B2_controle.png');(out/'anchors.json').write_text(json.dumps({'status':'local_landmarks_pending_semantic_review','template':{'sha256':sha(basep),'original_size':original.size,'composition_size':[512,512]},'assets':records},indent=2));print('hash matches',sum(v['historical_hash_match'] is True for v in records.values()),'H18',records['H18']['approved_render_pixel_match'],'max snap',max(a['snap_distance_px'] for v in records.values() for a in v['anchors'].values()))
