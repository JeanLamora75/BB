from pathlib import Path
import json, hashlib, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
r=Path('/mnt/data'); out=r/'elf_ELF05_resolved';out.mkdir(exist_ok=True)
j=json.loads((r/'elf_ELF05_final/anchors.json').read_text()); W,H=j['template']['original_size'];sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
tracked=json.loads((r/'elf_ELF05/audit.json').read_text())['tracked_files_unchanged'];assert all(sha(r/p)==h for p,h in tracked.items())
def pt(x,y):return {'px512':[round(float(x),3),round(float(y),3)],'normalized_pixel_center':[round((x+.5)/512,9),round((y+.5)/512,9)],'original_pixel_center':[round((x+.5)*W/512-.5,3),round((y+.5)*H/512-.5,3)]}
def axis(a,b):return round(math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])),3)
changes=[];issues=[];points=0
for k,v in j['assets'].items():
 alpha=np.array(Image.open(r/v['source']).convert('RGBA'))[:,:,3];assert sha(r/v['source'])==v['sha256'];a=v['anchors']
 if k.startswith('S'):
  for side in ['image_left','image_right']:
   yy,xx=np.where((alpha>0)&((np.arange(512)[None,:]<256) if side=='image_left' else (np.arange(512)[None,:]>=256)))
   def snap(name,target):
    x,y=target;dist=(xx-x)**2+(yy-y)**2;idx=np.lexsort((-alpha[yy,xx].astype(int),dist))[0];new=[int(xx[idx]),int(yy[idx])];old=a[name]['px512'];a[name]=pt(*new)
    if old!=new:changes.append({'asset':k,'anchor':name,'before':old,'after':new,'distance_px':round(math.dist(old,new),3)})
   for suffix in ['outer','inner']:
    name=side+'_'+suffix;x,y=a[name]['px512'];ix,iy=round(x),round(y)
    if not alpha[iy,ix]:snap(name,(x,y))
   p=a[side+'_outer']['px512'];q=a[side+'_inner']['px512'];mid=[(x+y)/2 for x,y in zip(p,q)];name=side+'_pivot';old=a[name]['px512']
   # Use the visible pixel closest to the axis midpoint, for a reproducible rigid pivot.
   if old!=mid or not alpha[round(old[1]),round(old[0])]:snap(name,mid)
   v[side+'_axis_degrees']=axis(p,q)
  v['annotation_method']='visual annotation with nearest visible same-side pixel correction; pivot nearest visible axis midpoint; local candidate'
 for name,p in a.items():
  x,y=map(round,p['px512']);points+=1
  if not (0<=x<512 and 0<=y<512 and alpha[y,x]>0):issues.append([k,name,x,y])
for pair in j['paired_brow_offsets']:
 e=j['assets'][pair['eye']];s=j['assets'][pair['eyebrow']]
 for side in ['image_left','image_right']:
  p=s['anchors'][side+'_pivot']['px512'];q=e['anchors'][side+'_canthal_midpoint']['px512'];pair['rigid_reference'][side]={'pivot_512':p,'offset_from_canthal_midpoint_512':[round(p[i]-q[i],3) for i in range(2)],'brow_axis_degrees':s[side+'_axis_degrees'],'eye_axis_degrees':e[side+'_axis_degrees']}
oldissues=j['out_of_support_annotations'];j['out_of_support_annotations']=issues;j['status']='local_support_checks_passed_pending_semantic_review';assert not issues
base=Image.open(r/j['template']['path']).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
board=Image.new('RGB',(960,7*220+50),'#eeeae6');d=ImageDraw.Draw(board);d.text((12,12),'ELF-05 | Extremites et pivots corriges - controle Pillow',font=font,fill='#222')
for i in range(14):
 keys=[f'E{i+1:02}',f'S{i+1:02}',f'N{i%10+1:02}',f'B{i%9+1:02}'];im=base.copy();union=np.zeros((512,512),bool)
 for k in [keys[0],keys[2],keys[3],keys[1]]:
  lay=Image.open(r/j['assets'][k]['source']).convert('RGBA');union|=np.array(lay)[:,:,3]>0;im=Image.alpha_composite(im,lay)
 assert np.array_equal(np.array(im)[~union],np.array(base)[~union]);crop=(195,175,317,235);tile=im.crop(crop).convert('RGB').resize((427,210),Image.Resampling.NEAREST);td=ImageDraw.Draw(tile)
 for name,p in j['assets'][keys[1]]['anchors'].items():
  x,y=p['px512'];x=(x-crop[0]+.5)*3.5;y=(y-crop[1]+.5)*3.5;col='#00ffff' if 'pivot' in name else '#ff36cc';td.ellipse((x-3,y-3,x+3,y+3),fill=col,outline='black')
 x=10+i%2*480;y=50+i//2*220;board.paste(tile,(x,y));d.text((x+4,y+3),keys[1],font=font,fill='white',stroke_width=2,stroke_fill='black')
assert all(sha(r/p)==h for p,h in tracked.items());(out/'anchors.json').write_text(json.dumps(j,indent=2));(out/'audit.json').write_text(json.dumps({'assets':47,'points':points,'previous_out_of_support':oldissues,'remaining_out_of_support':issues,'changes':changes,'tracked_files_verified':len(tracked),'compositions':14,'outside_alpha_unchanged':True},indent=2));board.save(r/'elf_ELF05_resolved.png');print('points',points,'changes',len(changes),'max displacement',max(c['distance_px'] for c in changes),'issues',issues,'tracked',len(tracked));print(changes)
