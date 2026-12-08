from pathlib import Path
import shutil,cv2,numpy as np,json,hashlib,zipfile
from PIL import Image,ImageDraw,ImageFont
base=Path('/mnt/data/BB-P05-peinture-detourage-D01');out=Path('/mnt/data/BB-P05-peinture-detourage-D02');shutil.copytree(base,out,dirs_exist_ok=True)
rel=Path('assets/teams/banners/emblems');proof=out/'_bmad-output/test-artifacts/teams/banners'
oldrep=json.loads((base/'_bmad-output/test-artifacts/teams/banners/rapport-p05-d01.json').read_text());src=Path('/mnt/data')/oldrep['source'];orig=np.asarray(Image.open(src).convert('RGB'));assert hashlib.sha256(src.read_bytes()).hexdigest()==oldrep['sha256']
notes={59:'Restauration des traits sombres du corps, des pattes et de la broche ; vapeur et flammes préservées.',60:'Récupération des traits peints aux jonctions des branches du bretzel ; ouvertures préservées.',63:'Récupération des contours sombres des deux dés et fermeture locale des interruptions.',65:'Restauration des contours des pointes, rivets et bandes du manche.',74:'Réduction des franges rouges du support en périphérie de la main ; pigment rouge de la lame conservé.',76:'Resserrement du masque sur les arêtes du dé, sans supprimer les traits sombres.'}
K=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def components(m,minimum):
 n,l,s,_=cv2.connectedComponentsWithStats(m.astype('uint8'),8);lut=np.zeros(n,bool);lut[1:]=s[1:,4]>=minimum;return lut[l]
ims=[];oldims=[];results=[]
for item in oldrep['results']:
 j=int(item['id'][1:]);p=base/rel/f'e{j:03}';q=out/rel/f'e{j:03}';old=np.array(Image.open(p/'cutout.png'));rgb=old[:,:,:3];a=old[:,:,3];h,w=a.shape;r,g,b=rgb.astype(float).transpose(2,0,1);x,y=np.meshgrid(np.arange(w),np.arange(h));m=a>=128
 def dil(m,n):return cv2.dilate(m.astype('uint8'),K(n))>0
 def ero(m,n):return cv2.erode(m.astype('uint8'),K(n))>0
 def close(m,n):return cv2.morphologyEx(m.astype('uint8'),cv2.MORPH_CLOSE,K(n))>0
 def poly(pts):
  z=np.zeros((h,w),np.uint8);cv2.fillPoly(z,[np.array(pts,np.int32)],1);return z>0
 warm=(r>100)&(g>44)&(r>b+25)&(g>b+6)&(g>r*.45)
 dark=(r<115)&(g<100)&(b<90)&(r-g<35)&(g>=b*.85)
 red=(r>g*1.65)&(r>b*1.45)&(r-g>33)&(r>55)
 if j==59:
  # Region of the pig's body, including dark strokes and legs. Preserve true gaps between limbs.
  roi=poly([(41,126),(49,115),(65,113),(64,100),(58,93),(57,85),(71,91),(79,102),(80,85),(85,82),(98,94),(103,100),(119,92),(147,90),(176,95),(205,102),(226,114),(233,129),(240,147),(242,164),(232,177),(224,194),(215,205),(207,200),(210,180),(201,169),(193,179),(187,196),(176,198),(173,193),(181,173),(159,173),(140,168),(124,164),(116,183),(107,197),(97,191),(101,180),(94,174),(81,177),(73,169),(59,170),(48,162),(39,156),(39,144)])
  m |= ((warm|dark)&roi&dil(m,7));m |= close(m,7)&roi
 elif j==60:
  # Blue background is chromatically distinct; small local additions only.
  ink=(r>=g*.98)&(r>b*1.25)&(g>b*.9)&(r>39)
  m |= (warm|ink)&dil(m,5);m=close(m,3);m=components(m,15)
 elif j==63:
  # Original outline traced from the two painted cubes, preserving the notch between them.
  roi=poly([(4,119),(74,75),(105,91),(115,88),(115,55),(173,5),(190,7),(242,47),(241,126),(233,148),(190,167),(177,164),(151,153),(150,194),(133,209),(76,237),(65,236),(8,195),(4,181)])
  m |= (dark|warm)&roi&dil(m,9);m |= close(m,5)&roi
  m &= roi|ero(m,3)
 elif j==65:
  # Preserve studs and dark edging where paint is adjacent to the pale silhouette.
  roi=poly([(3,209),(85,132),(91,117),(79,101),(76,88),(99,95),(110,80),(104,63),(100,43),(119,51),(135,41),(137,14),(145,5),(151,27),(165,29),(181,20),(191,4),(193,33),(202,37),(224,28),(230,26),(221,47),(209,63),(211,71),(229,78),(225,86),(211,82),(202,89),(193,95),(203,113),(197,118),(181,104),(169,116),(166,132),(157,137),(152,125),(139,126),(136,151),(129,156),(120,142),(111,137),(106,152),(42,220),(25,236),(12,229)])
  m |= (warm|dark)&roi&dil(m,7);m |= close(m,7)&roi
 elif j==74:
  # Restrict red removal to the external fringe, leaving blood on the dagger untouched.
  blade=(y>=155)&(x>=93)&(x<=149)
  m=(m & (ero(m,5)|~red|blade)) | (dark&dil(m,3)&~red)
 elif j==76:
  # remove the saturated background along the external perimeter only
  m=m & (ero(m,7)|~red);m|=dark&dil(m,3)&~red;m=components(m,20)
 if j in notes:
  na=cv2.GaussianBlur(m.astype('uint8')*255,(3,3),.42);na[na<5]=0;na[na>250]=255;new=old.copy();new[:,:,3]=na;Image.fromarray(new).save(q/'cutout.png')
 else:new=old
 source=np.asarray(Image.open(q/'source.png').convert('RGB'));x0,y0,x1,y1=item['source_bbox'];assert np.array_equal(source,orig[y0:y1,x0:x1]);assert np.array_equal(new[:,:,:3],source);assert new[:,:,3].min()==0 and new[:,:,3].max()==255
 if j not in notes:assert (q/'cutout.png').read_bytes()==(p/'cutout.png').read_bytes()
 delta=int(np.count_nonzero(new[:,:,3]!=a));results.append({**item,'alpha_changed_pixels':delta,'alpha_coverage':round(float((new[:,:,3]>0).mean()),4),'note':notes.get(j,'Inchangé, vérifié octet par octet.')});ims.append(Image.fromarray(new));oldims.append(Image.fromarray(old))
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,17);ft=ImageFont.truetype(font,25)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1600,1160),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P05-D02 | Détourage des 20 emblèmes peints',font=ft,fill=fg)
 for i,im in enumerate(ims):
  xx=(i%5)*320;yy=52+(i//5)*275;th=im.copy();th.thumbnail((285,235),Image.Resampling.LANCZOS);page.paste(th,(xx+(320-th.width)//2,yy+(235-th.height)//2),th);d.text((xx+160,yy+247),f'E{i+59:03} · {results[i]["label"]}',font=f,fill=fg,anchor='mt')
 page.save(proof/f'p05-d02-{mode}.jpg',quality=95,subsampling=0)
page=Image.new('RGB',(1500,790),(230,228,219));d=ImageDraw.Draw(page);d.text((20,12),'BB — P05-D02 | Comparaison des six masques corrigés',font=ft,fill=(30,28,25))
for k,j in enumerate(notes):
 xx=(k%3)*500;yy=60+(k//3)*360;d.text((xx+12,yy),f'E{j:03} · {results[j-59]["label"]}',font=f,fill=(30,28,25))
 for l,im in enumerate([oldims[j-59],ims[j-59]]):
  th=im.copy();th.thumbnail((232,295));px=xx+l*250+(250-th.width)//2;page.paste(th,(px,yy+45+(295-th.height)//2),th);d.text((xx+l*250+125,yy+28),['D01','D02'][l],font=f,fill=(30,28,25),anchor='mt')
page.save(proof/'p05-d02-comparaison.jpg',quality=95,subsampling=0)
for p in proof.glob('*'):
 if 'd02' not in p.name:p.unlink()
report={'stage':'P05-D02','status':'candidate_pending_review','source':oldrep['source'],'source_sha256':oldrep['sha256'],'method':'Local alpha refinement; no RGB edits, same crops, no generative edits.','results':results,'limitations':oldrep['source_limitations']+['Some dark pigment and cloth are difficult to separate; minor edge irregularities remain.']}
(proof/'rapport-p05-d02.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
z=Path('/mnt/data/BB-P05-emblemes-peints-D02.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(out.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(out))
with zipfile.ZipFile(z) as zz:assert zz.testzip() is None;assert len([n for n in zz.namelist() if n.endswith('/cutout.png')])==20;print(len(zz.namelist()),z.stat().st_size)
print([(x['id'],x['alpha_changed_pixels']) for x in results])
