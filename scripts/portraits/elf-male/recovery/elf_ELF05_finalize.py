from pathlib import Path
import json, hashlib, math
import numpy as np
from PIL import Image,ImageDraw,ImageFont
r=Path('/mnt/data'); out=r/'elf_ELF05_final';out.mkdir(exist_ok=True)
j=json.loads((r/'elf_ELF05/anchors.json').read_text()); W,H=j['template']['original_size']; sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
tracked=json.loads((r/'elf_ELF05/audit.json').read_text())['tracked_files_unchanged']; assert all(sha(r/p)==h for p,h in tracked.items())
# Visual annotations on native pixel grid, image left/right, estimated to nearest pixel.
# nose: bridge, tip, left nostril, right nostril, subnasale
N=[[(255,217),(255,241),(243,245),(265,245),(255,251)],[(255,217),(255,242),(244,246),(267,246),(255,252)],[(255,217),(255,242),(241,246),(271,246),(255,252)],[(256,218),(256,243),(244,248),(271,248),(256,256)],[(256,218),(256,242),(244,247),(270,247),(256,256)],[(256,218),(256,243),(246,247),(269,247),(256,255)],[(256,218),(256,242),(240,247),(270,247),(256,255)],[(255,218),(255,239),(244,243),(267,243),(255,250)],[(255,218),(255,242),(246,246),(265,246),(255,256)],[(255,218),(255,241),(244,246),(268,246),(255,253)]]
# mouth: commissures, central seam
B=[[(229,278),(282,278),(256,277)],[(229,278),(282,278),(256,278)],[(228,277),(282,277),(256,277)],[(222,277),(288,277),(256,275)],[(225,277),(283,277),(256,276)],[(221,276),(286,277),(255,273)],[(224,278),(288,278),(256,275)],[(224,277),(286,277),(256,271)],[(222,278),(290,265),(256,275)]]
# eyebrow: outer tail, inner head per side. Pivot at midpoint of annotated axis, not alpha centroid.
S=[[(211,199),(253,202),(303,199),(259,202)],[(211,197),(253,202),(303,197),(259,202)],[(209,197),(253,202),(303,199),(259,202)],[(211,197),(250,203),(303,199),(263,203)],[(211,197),(253,201),(303,197),(259,201)],[(202,190),(244,197),(308,190),(265,197)],[(202,187),(247,196),(304,187),(265,195)],[(202,187),(244,197),(307,188),(262,197)],[(202,188),(246,197),(306,188),(264,197)],[(203,187),(246,196),(307,187),(264,196)],[(202,196),(248,201),(308,196),(260,201)],[(202,190),(246,202),(306,190),(265,202)],[(202,190),(248,201),(306,190),(264,201)],[(202,194),(246,201),(306,194),(264,201)]]
# eye: outer and inner canthi for each side
E=[[(210,210),(240,214),(300,210),(270,214)],[(210,210),(240,213),(300,210),(270,214)],[(210,210),(240,213),(300,210),(270,213)],[(210,208),(240,213),(300,208),(270,213)],[(210,208),(240,214),(300,208),(270,214)],[(210,203),(240,209),(300,203),(270,209)],[(210,202),(240,209),(300,202),(270,209)],[(210,203),(240,211),(300,203),(270,211)],[(210,202),(240,211),(300,202),(270,211)],[(210,203),(240,209),(300,203),(270,209)],[(204,213),(244,215),(308,213),(267,215)],[(207,206),(246,216),(306,206),(265,216)],[(207,206),(245,216),(305,206),(265,216)],[(205,211),(247,214),(305,207),(265,212)]]
def pt(x,y):return {'px512':[round(x,3),round(y,3)],'normalized_pixel_center':[round((x+.5)/512,9),round((y+.5)/512,9)],'original_pixel_center':[round((x+.5)*W/512-.5,3),round((y+.5)*H/512-.5,3)]}
def axis(a,b):return round(math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])),3)
base=Image.open(r/j['template']['path']).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
issues=[]; points=0
for k,v in j['assets'].items():
 fam=k[0]; i=int(k[1:])-1; coords={'N':N,'B':B,'S':S,'E':E}[fam][i]; old=v['anchors']; v['geometric_reference']=old; a={}; names={'N':['bridge','tip','image_left_nostril','image_right_nostril','subnasale'],'B':['image_left_commissure','image_right_commissure','seam_center'],'S':['image_left_outer','image_left_inner','image_right_outer','image_right_inner'],'E':['image_left_outer_canthus','image_left_inner_canthus','image_right_outer_canthus','image_right_inner_canthus']}[fam]
 for name,c in zip(names,coords):a[name]=pt(*c)
 if fam in 'ES':
  for side,offset in [('image_left',0),('image_right',2)]:
   p,q=coords[offset:offset+2]; mid=tuple((x+y)/2 for x,y in zip(p,q));a[side+'_pivot' if fam=='S' else side+'_canthal_midpoint']=pt(*mid);v[side+'_axis_degrees']=axis(p,q)
   if fam=='E':a[side+'_iris_mask_center']=old[side+'_mask_center']
 v['anchors']=a;v['status']='local_visual_annotation_pending_review';v['annotation_method']='visual grid annotation; approximate native pixel locations; no claim of anatomical ground truth'; im=np.array(Image.open(r/v['source'])); assert sha(r/v['source'])==v['sha256']
 for name,p in a.items():
  x,y=map(lambda z:int(round(z)),p['px512']);points+=1
  if not (0<=x<512 and 0<=y<512 and im[y,x,3]>0):issues.append([k,name,x,y])
for pair in j['paired_brow_offsets']:
 e=j['assets'][pair['eye']];s=j['assets'][pair['eyebrow']];pair['rigid_reference']={}
 for side in ['image_left','image_right']:
  p=s['anchors'][side+'_pivot']['px512'];q=e['anchors'][side+'_canthal_midpoint']['px512'];pair['rigid_reference'][side]={'pivot_512':p,'offset_from_canthal_midpoint_512':[round(p[i]-q[i],3) for i in range(2)],'brow_axis_degrees':s[side+'_axis_degrees'],'eye_axis_degrees':e[side+'_axis_degrees']}
 pair['target_status']='observed_reference_pair_not_cross_pair_qualified'
j['status']='local_semantic_annotations_pending_review';j['limitations']=['Visual annotation precision limited by native resolution','S01-S05 candidate ELF-01 pending explicit validation','No cross-pair adaptation or official V2 schema validation','Coiffures not yet included'];j['out_of_support_annotations']=issues
board=Image.new('RGB',(960,7*240+40),'#f0ece8');d=ImageDraw.Draw(board);d.text((12,10),'ELF-05 | Reperes anatomiques annotes - controle local',font=font,fill='#222');crop=(195,170,317,310);scale=1.5
for i in range(14):
 keys=[f'E{i+1:02}',f'S{i+1:02}',f'N{i%10+1:02}',f'B{i%9+1:02}']; im=base.copy();union=np.zeros((512,512),bool)
 for k in [keys[0],keys[2],keys[3],keys[1]]:
  lay=Image.open(r/j['assets'][k]['source']);union|=np.array(lay)[:,:,3]>0;im=Image.alpha_composite(im,lay)
 assert np.array_equal(np.array(im)[~union],np.array(base)[~union]);tile=im.crop(crop).convert('RGB').resize((183,210),Image.Resampling.NEAREST);td=ImageDraw.Draw(tile)
 for k,col in zip(keys,['#00e7ff','#ee36cb','#46ff67','#ffec35']):
  for name,p in j['assets'][k]['anchors'].items():
   x,y=p['px512'];x=(x-crop[0])*scale;y=(y-crop[1])*scale;td.ellipse((x-2,y-2,x+2,y+2),fill=col,outline='black')
 x=10+i%2*480;y=40+i//2*240;board.paste(tile,(x,y));d.text((x+195,y+10),' / '.join(keys),font=font,fill='#222');d.text((x+195,y+40),'Cyan : yeux',font=font,fill='#222');d.text((x+195,y+65),'Rose : sourcils',font=font,fill='#222');d.text((x+195,y+90),'Vert : nez',font=font,fill='#222');d.text((x+195,y+115),'Jaune : bouche',font=font,fill='#222')
assert all(sha(r/p)==h for p,h in tracked.items());(out/'anchors.json').write_text(json.dumps(j,indent=2));(out/'audit.json').write_text(json.dumps({'assets':47,'points':points,'pairs':14,'outside_alpha_unchanged':True,'compositions':14,'tracked_files_verified':len(tracked),'out_of_support_annotations':issues},indent=2));board.save(r/'elf_ELF05_final_controle.png');print(points,len(tracked),issues)
