from pathlib import Path
import shutil, json, zipfile, hashlib
import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
base=Path('/mnt/data');old=base/'BB-P06-peinture-detourage-D01';root=base/'BB-P06-peinture-detourage-D02';shutil.copytree(old,root,dirs_exist_ok=True)
proof=root/'_bmad-output/test-artifacts/teams/banners';report=json.loads((proof/'rapport-p06-d01.json').read_text());full=np.array(Image.open(base/report['source']).convert('RGB'));H,W=full.shape[:2];sx=W/1200;sy=H/800
assert hashlib.sha256((base/report['source']).read_bytes()).hexdigest()==report['sha256']
K=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def close(m,n):return cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,K(n))>0
def dil(m,n):return cv2.dilate(m.astype(np.uint8),K(n))>0
def clean(m,minimum=18):
 n,l,s,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),8);keep=np.zeros(n,bool);keep[1:]=s[1:,4]>=minimum;return keep[l]
def pxy(points,shape,box):
 x,y=box[:2];p=np.rint(np.array(points)*[sx,sy]-[x,y]).astype(np.int32);m=np.zeros(shape,np.uint8);cv2.fillPoly(m,[p],1);return m>0
notes={'E081':'Récupération des griffures peintes sous le bec et nettoyage des extrémités des plumes.','E084':'Nettoyage des résidus clairs de la couture inférieure, sans reconstituer les pointes tronquées de la source.','E085':'Suppression de la frange rouge autour des griffures ocre, maintien du contour sombre de la serre.','E086':'Récupération locale des jonctions de la queue et des pattes.','E058':'Nettoyage des résidus beiges sur le cercle et les traits du caractère.','E088':'Réduction de la frange rouge externe, conservation des marques internes et de la silhouette.'}
ims=[];before={}; changes=[]
for e in report['results']:
 id=e['id'];p=root/e['path'];orig=np.array(Image.open(old/e['path']/'cutout.png').convert('RGBA'));rgb=np.array(Image.open(p/'source.png').convert('RGB'));assert np.array_equal(orig[:,:,:3],rgb);x,y,X,Y=e['source_bbox'];assert np.array_equal(full[y:Y,x:X],rgb)
 if id not in notes:ims.append(Image.fromarray(orig));continue
 before[id]=Image.fromarray(orig);r,g,b=rgb.astype(float).transpose(2,0,1);a=orig[:,:,3];m=a>127;shape=m.shape
 # precise chromatic gates; preserve native pigment rather than synthesize pixels
 red=(r>69)&(r>1.55*g)&(r>1.45*b)&(r-g>31)
 cream=(r>112)&(g>65)&(g>r*.53)&(r>b+25)&(g>b+9)
 dark=(r<142)&(g<112)&(b<96)&(r>=g*.90)
 if id=='E081':
  # include the complete lower red marks in their original positions (three diagonal streaks)
  slash=pxy([(502,181),(518,150),(542,119),(561,107),(578,111),(575,135),(550,162),(523,193),(502,198)],shape,e['source_bbox'])|pxy([(535,197),(548,170),(579,135),(596,128),(604,139),(589,160),(566,191),(551,199)],shape,e['source_bbox'])
  # keep narrow dark feather edges, reject tan fragments previously introduced by hole filling
  new=close((m&(dark|red))|(slash&red),3);new=clean(new,20)
  # retain small enclosed dark-ink texture holes, not open space
  n,l,s,_=cv2.connectedComponentsWithStats((~new).astype(np.uint8),8);keep=np.zeros(n,bool);keep[1:]=s[1:,4]<30;new|=keep[l]
 elif id=='E084':
  # bottom edge abuts the seam in the painting; remove stray light fabric beyond the wolf's existing silhouette
  yy,xx=np.indices(shape);gy=(yy+y)/sy;gx=(xx+x)/sx
  bottom=(gy>385)&(gx<158)
  # thin bright seam pixels, restricted to edge and low-coherence fragments
  support=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,K(3))>0
  new=m&(~bottom|dil(support,3));new=clean(new,22)
  # preserve original dark outlines inside lower painted tufts, not across the purple backdrop
  ink=(r<142)&(g<110)&(b<95)&(r>b*1.15)&(g>b*.96)&(r>=g*.95)
  local=pxy([(33,377),(61,350),(98,330),(139,330),(151,365),(147,385),(127,390),(98,382),(71,391),(40,389)],shape,e['source_bbox']);new|=ink&dil(new,3)&local
 elif id=='E085':
  claw=pxy([(282,310),(287,285),(307,272),(333,260),(357,250),(391,212),(463,207),(453,228),(428,253),(407,278),(409,291),(423,316),(421,338),(402,357),(392,348),(401,324),(388,312),(374,309),(356,330),(345,354),(326,350),(319,338),(326,314),(335,299),(316,292),(304,305),(295,318)],shape,e['source_bbox'])
  # outside claw, only ochre marks remain; remove red ground from fringe
  ochre=(r>107)&(g>65)&(g>r*.38)&(r>b+30)&(g>b+7)
  new=(m&claw)|(m&~claw&(ochre|dark));new=clean(close(new,3),23)
 elif id=='E086':
  # local bridges over narrow dark lines in painted joints; preserve gaps between limbs
  tail=pxy([(579,210),(629,211),(670,229),(689,259),(677,290),(653,303),(637,288),(661,262),(653,239),(620,231),(590,247),(575,240)],shape,e['source_bbox'])
  limbs=pxy([(520,316),(554,285),(591,273),(625,278),(655,295),(691,315),(701,346),(686,370),(669,347),(652,335),(640,346),(630,362),(614,370),(603,351),(574,346),(555,331)],shape,e['source_bbox'])
  new=m|(close(m,11)&(tail|limbs)&dil(m,7));new=clean(new,18)
 elif id=='E058':
  # red seal only; use red pigment gate, fill tiny closed pinholes in existing ink
  new=close(m&red,3);new=clean(new,20)
  n,l,s,_=cv2.connectedComponentsWithStats((~new).astype(np.uint8),8);keep=np.zeros(n,bool);keep[1:]=s[1:,4]<22;new|=keep[l]
 elif id=='E088':
  # red background cannot be fully separated from red painted strokes. Trim only external fringe, keep enclosed red pigment.
  inside=cv2.erode(m.astype(np.uint8),K(5))>0
  new=(m&(~red|inside|dil(cream&m,3)));new=clean(close(new,3),20)
 # alpha only; preserve original antialias for unchanged pixels, apply small softening at modified boundary
 aa=cv2.GaussianBlur(new.astype(np.uint8)*255,(3,3),.45);aa[aa<5]=0;aa[aa>250]=255
 delta=new!=m;touch=dil(delta,5);final=np.where(touch,aa,a).astype(np.uint8)
 out=np.dstack((rgb,final));assert np.array_equal(out[:,:,:3],orig[:,:,:3]);assert final.min()==0 and final.max()==255
 Image.fromarray(out).save(p/'cutout.png');ims.append(Image.fromarray(out));num=int(np.count_nonzero(a!=final));print(id,num);assert num>0,id
 changes.append({'id':id,'variant_of':e['variant_of'],'correction':notes[id],'alpha_pixels_changed':num,'alpha_pixels_added':int(np.count_nonzero((a<=127)&(final>127))),'alpha_pixels_removed':int(np.count_nonzero((a>127)&(final<=127)))})
 e['alpha_coverage']=round(float((final>0).mean()),4);e['rgb_exact']=True
f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';font=ImageFont.truetype(f,17);ft=ImageFont.truetype(f,25)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1600,1160),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P06-D02 | Détourage des 20 emblèmes peints',font=ft,fill=fg)
 for i,(im,e) in enumerate(zip(ims,report['results'])):
  x=i%5*320;y=52+i//5*275;t=im.copy();t.thumbnail((285,235),Image.Resampling.LANCZOS);page.paste(t,(x+(320-t.width)//2,y+(235-t.height)//2),t);d.text((x+160,y+247),e['id']+('v · ' if e['variant_of'] else ' · ')+e['label'],font=font,fill=fg,anchor='mt')
 page.save(proof/f'p06-d02-{mode}.jpg',quality=95,subsampling=0)
page=Image.new('RGB',(1500,1050),(230,228,219));d=ImageDraw.Draw(page);d.text((20,10),'P06-D02 — Comparaison des six masques corrigés',font=ft,fill=(30,28,25))
for i,c in enumerate(changes):
 x=i%2*750;y=55+i//2*325;e=next(e for e in report['results'] if e['id']==c['id']);d.text((x+15,y),e['id']+('v' if e['variant_of'] else '')+' · '+e['label'],font=font,fill=(30,28,25))
 for j,im in enumerate([before[e['id']],Image.open(root/e['path']/'cutout.png')]):
  xx=x+j*370;t=im.copy();t.thumbnail((335,265));d.text((xx+15,y+25),['D01','D02'][j],font=font,fill=(30,28,25));page.paste(t,(xx+(370-t.width)//2,y+50+(265-t.height)//2),t)
page.save(proof/'p06-d02-comparaison.jpg',quality=95,subsampling=0)
for e in report['results']:
 p=root/e['path'];q=old/e['path'];assert (p/'source.png').read_bytes()==(q/'source.png').read_bytes();assert np.array_equal(np.array(Image.open(p/'cutout.png'))[:,:,:3],np.array(Image.open(p/'source.png')))
 if e['id'] not in notes:assert (p/'cutout.png').read_bytes()==(q/'cutout.png').read_bytes()
report.update(stage='D02',status='candidate_pending_art_review',method='local alpha-mask refinement on D01, all source RGB unchanged',changes=changes,unchanged_count=14,source_count=20,notes=['Original painted reference includes truncated lower wolf tufts and upper talon; no reconstruction.', 'Some dark blue at scorpion joints and red contour at falcon remain because of source paint ambiguity.','E058v and other variants remain in proof/variants/p06; E087/E088 provisional.'])
(proof/'rapport-p06-d02.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));
for n in ['p06-clair.jpg','p06-sombre.jpg','rapport-p06-d01.json']:(proof/n).unlink(missing_ok=True)
z=base/'BB-P06-emblemes-peints-D02.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(root.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(root))
with zipfile.ZipFile(z) as zz:assert zz.testzip() is None;assert len([n for n in zz.namelist() if n.endswith('.png')])==40
print(z,z.stat().st_size);print(json.dumps(changes,ensure_ascii=False,indent=2))
