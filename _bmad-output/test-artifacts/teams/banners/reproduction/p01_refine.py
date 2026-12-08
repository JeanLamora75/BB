from pathlib import Path
import numpy as np, cv2, json, shutil, zipfile, hashlib
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_fill_holes
old=Path('/mnt/data/BB-P01-peinture-detourage'); out=Path('/mnt/data/BB-P01-peinture-detourage-D02'); shutil.copytree(old,out,dirs_exist_ok=True)
proof=out/'_bmad-output/test-artifacts/teams/banners'; root=out/'assets/teams/banners/emblems'; src=Path('/mnt/data/a_detailed_textured_illustration_a_grid_like_coll.png'); orig=np.array(Image.open(src).convert('RGB'))
rep=json.loads((proof/'rapport-p01.json').read_text()); results=[]; images=[]; before=[]
def morph(m,k=3,op=cv2.MORPH_CLOSE):return cv2.morphologyEx(m.astype(np.uint8),op,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))>0
def comps(m,n):
 _,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),8);keep=np.r_[False,st[1:,4]>=n];return keep[lab]
def fill_small(m,n):
 _,lab,st,_=cv2.connectedComponentsWithStats((~m).astype(np.uint8),8);keep=np.r_[False,st[1:,4]<=n];return m|keep[lab]
for rec in rep['results']:
 i=int(rec['id'][1:]);p=root/rec['id'].lower();o=np.array(Image.open(p/'cutout.png').convert('RGBA'));before.append(Image.fromarray(o));x0,y0,x1,y1=rec['source_bbox'];rgb=orig[y0:y1,x0:x1].copy(); assert np.array_equal(o[:,:,:3],rgb)
 r,g,b=rgb.astype(float).transpose(2,0,1); m=o[:,:,3]>127; near=cv2.dilate(m.astype(np.uint8),np.ones((7,7),np.uint8))>0
 dark=(r<115)&(g<95)&(b<85); red=(r>g*1.6)&(r>b*1.48)&(r>55); cream=(r>105)&(g>75)&(r-b>12)&(g>b+5)&(g>r*.59)
 if i in (3,12):
  # dark outline and red pigment form the perimeter; fill enclosed ivory areas only.
  seed=near & (dark|red)
  mm=morph(seed,3); mm=comps(mm,16); mm=binary_fill_holes(mm)
  # preserve core where enclosed outline fails due to worn pigment; use existing shape interior, except outer beige fringe
  er=cv2.erode(m.astype(np.uint8),np.ones((7,7),np.uint8))>0
  mm|=er & (dark|red|mm)
  mm=morph(mm,3);mm=comps(mm,18)
 elif i==5:
  # actual blue openings are negative space; charcoal paint is retained
  charcoal=(r<120)&(r>b*1.10)&(g>b*.94)
  mm=near&(cream|charcoal); mm=morph(mm,3); mm=fill_small(comps(mm,12),28)
  # manually define the two front cage openings from the enlarged source, not a redrawn grille.
  holes=np.zeros(m.shape,np.uint8)
  cv2.fillPoly(holes,[np.array([(165,169),(209,149),(215,205),(180,199)],np.int32),np.array([(220,146),(245,143),(246,176),(239,207),(225,207)],np.int32)],1)
  mm &= ~holes.astype(bool)
  mm[:5]=False
 elif i==15:
  # retain red secondary rays and ivory tips, excluding perimeter textile; recover original rays within crop
  yy,xx=np.indices(m.shape); broad=(xx>3)&(xx<m.shape[1]-4)&(yy>3)&(yy<m.shape[0]-4)
  mm=(cream|red)&broad; mm=comps(morph(mm,3),24); mm=fill_small(mm,22)
  n,l,st,_=cv2.connectedComponentsWithStats(mm.astype(np.uint8),8)
  main=l==(1+np.argmax(st[1:,4])); mm=main | (mm & red & (cv2.dilate(main.astype(np.uint8),np.ones((9,9),np.uint8))>0))
 elif i in (2,4,7,11,13,14):
  # keep genuine disjoint elements, remove isolated textile specks and close only tiny pinholes
  mm=fill_small(comps(m,9),9)
 else:
  mm=m.copy()
 # preserve previous antialias if unchanged, else subpixel soft edge from mask
 if np.array_equal(mm,m): alpha=o[:,:,3]
 else:
  alpha=cv2.GaussianBlur(mm.astype(np.uint8)*255,(3,3),.40);alpha[alpha<5]=0;alpha[alpha>250]=255
 arr=np.dstack((rgb,alpha)); Image.fromarray(arr).save(p/'cutout.png'); check=np.array(Image.open(p/'cutout.png')); assert np.array_equal(check[:,:,:3],rgb); assert np.any(alpha==0) and np.any(alpha==255)
 images.append(Image.fromarray(arr));results.append({**rec,'pass':'D02','changed_alpha_pixels':int(np.count_nonzero(alpha!=o[:,:,3])),'visible_pixels_before':int(m.sum()),'visible_pixels_after':int(mm.sum()),'rgb_identical':True})
fnt='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(fnt,18);ft=ImageFont.truetype(fnt,24)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1400,1120),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P01 D02 | Seconde passe de détourage',font=ft,fill=fg)
 for i,im in enumerate(images):
  x=i%4*350;y=52+i//4*265;t=im.copy();t.thumbnail((310,225),Image.Resampling.LANCZOS);page.paste(t,(x+(350-t.width)//2,y+(225-t.height)//2),t);d.text((x+175,y+240),f'E{i+1:03} · {results[i]["label"]}',font=f,fill=fg,anchor='mt')
 page.save(proof/f'p01-d02-{mode}.jpg',quality=96,subsampling=0)
page=Image.new('RGB',(1200,1100),(230,228,219));d=ImageDraw.Draw(page);d.text((20,10),'P01 — D01 / D02 : contours et ouvertures',font=ft,fill=(30,28,25))
for j,i in enumerate([3,5,12,15]):
 y=50+j*260;d.text((15,y),f'E{i:03} · {results[i-1]["label"]}',font=f,fill='black')
 for k,im in enumerate([before[i-1],images[i-1]]):
  d.text((200+500*k,y+25),['D01','D02'][k],font=f,fill='black');t=im.copy();t.thumbnail((450,200));page.paste(t,(100+500*k+(450-t.width)//2,y+52),t)
page.save(proof/'p01-d02-comparaison.jpg',quality=96,subsampling=0)
(proof/'rapport-p01-d02.json').write_text(json.dumps({'stage':'D02','source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'status':'candidate','results':results},ensure_ascii=False,indent=2))
print([(r['id'],r['changed_alpha_pixels'],r['visible_pixels_before'],r['visible_pixels_after']) for r in results])
