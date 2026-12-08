from pathlib import Path
import shutil,cv2,numpy as np,json,hashlib,zipfile
from PIL import Image,ImageDraw,ImageFont
base=Path('/mnt/data/BB-P04-peinture-detourage-D01'); out=Path('/mnt/data/BB-P04-peinture-detourage-D02'); shutil.copytree(base,out,dirs_exist_ok=True)
rel=Path('assets/teams/banners/emblems'); proof=out/'_bmad-output/test-artifacts/teams/banners'
oldrep=json.loads((base/'_bmad-output/test-artifacts/teams/banners/rapport-p04-d01.json').read_text()); orig=np.asarray(Image.open('/mnt/data/BB-P04-peinture-candidat.png').convert('RGB'))
notes={51:'Affinage local des bords peints et du bandeau, espaces entre pétales conservés.',52:'Resserrement chromatique des franges externes du contour noir.',53:'Restauration de la patte arrière gauche, présente sur la source mais absente du masque D01.',55:'Suppression des franges beige du support, préservation des griffures rouges.',56:'Restauration de l’œil et des dents supérieures, espaces de la gueule conservés.',57:'Récupération des traits internes des os, sans remplir les orbites ni les intervalles des doigts.'}
K=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def components(m,minimum):
 n,l,s,_=cv2.connectedComponentsWithStats(m.astype('uint8'),8); lut=np.zeros(n,bool);lut[1:]=s[1:,4]>=minimum;return lut[l]
def soft(m):
 a=cv2.GaussianBlur(m.astype('uint8')*255,(3,3),.42);a[a<5]=0;a[a>250]=255;return a
ims=[]; oldims=[]; results=[]
for item in oldrep['results']:
 j=int(item['id'][1:]); p=base/rel/f'e{j:03}'; q=out/rel/f'e{j:03}'; old=np.array(Image.open(p/'cutout.png')); rgb=old[:,:,:3].copy(); a=old[:,:,3]; h,w=a.shape; r,g,b=rgb.astype(float).transpose(2,0,1); x,y=np.meshgrid(np.arange(w),np.arange(h)); m=a>=128; dil=lambda m,n:cv2.dilate(m.astype('uint8'),K(n))>0; ero=lambda m,n:cv2.erode(m.astype('uint8'),K(n))>0
 cream=(r>105)&(g>65)&(g>r*.56)&(r>b+22)&(g>b+8)
 if j==51:
  # only restore nearby warm pigment at edges, do not connect separate petals
  cand=cream & dil(m,5); m=m|cand
 elif j==52:
  # opaque interior remains; trim light cloth from outside black contour using boundary-only refinement
  inside=ero(m,7); gray=rgb@np.array([.2126,.7152,.0722]); dark=(gray<87)&(r<130)
  keep=inside|(m & (dark|dil(inside & (gray>125),3)))
  # preserve thin features by restoring existing pixels adjacent to dark ink; reject detached pieces
  m=components(keep,12)
 elif j==53:
  # true painted rear leg is a separate component: select local polygon window, color segment, retain largest connected part
  roi=np.zeros((h,w),np.uint8);cv2.fillPoly(roi,[np.array([(111,224),(133,211),(150,225),(155,245),(160,267),(167,280),(148,294),(126,305),(114,318),(90,337),(55,345),(54,331),(68,316),(100,299),(126,280),(130,268),(116,251)],np.int32)],1)
  added=components(cream & (roi>0),35);m|=added
  m|=cream & dil(m,3)
 elif j==55:
  # constrain boundary to saturated red, avoiding tan fabric kept by the closure
  red=(r>g*1.65)&(r>b*1.45)&(r-g>36)&(r>58)
  m=(m & (ero(m,5)|red)) | (red & dil(m,3)); m=components(m,18)
 elif j==56:
  # isolate the original pupil highlight and upper fangs (not the red background)
  roi=((x>=155)&(x<=194)&(y>=40)&(y<=66))|((x>=223)&(x<=293)&(y>=78)&(y<=120))
  m|=components(cream & roi,8);m|=cream & dil(m,3)
 elif j==57:
  # fill thin enclosed interruptions in the forearm paint; never fill large background gaps
  roi=np.zeros((h,w),np.uint8)
  for pts in [[(107,229),(146,252)],[(170,276),(218,309)],[(192,230),(175,248),(135,273),(91,307)]]:
   cv2.polylines(roi,[np.array(pts,np.int32)],False,1,13)
  roi=roi>0
  closed=cv2.morphologyEx(m.astype('uint8'),cv2.MORPH_CLOSE,K(7))>0
  m|=closed & roi
 if j in notes:
  na=soft(m); new=old.copy();new[:,:,3]=na;Image.fromarray(new).save(q/'cutout.png')
 else:new=old
 source=np.asarray(Image.open(q/'source.png').convert('RGB')); x0,y0,x1,y1=item['source_bbox'];assert np.array_equal(source,orig[y0:y1,x0:x1]);assert np.array_equal(new[:,:,:3],source);assert new[:,:,3].min()==0 and new[:,:,3].max()==255
 if j not in notes:assert (q/'cutout.png').read_bytes()==(p/'cutout.png').read_bytes()
 delta=int(np.count_nonzero(new[:,:,3]!=a));results.append({**item,'alpha_changed_pixels':delta,'alpha_coverage':round(float((new[:,:,3]>0).mean()),4),'note':notes.get(j,'Inchangé, vérifié octet par octet.')});ims.append(Image.fromarray(new));oldims.append(Image.fromarray(old))
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,18);ft=ImageFont.truetype(font,25)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1600,790),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P04-D02 | Détourage des 10 emblèmes peints',font=ft,fill=fg)
 for i,im in enumerate(ims):
  xx=(i%5)*320;yy=52+(i//5)*360;th=im.copy();th.thumbnail((285,305),Image.Resampling.LANCZOS);page.paste(th,(xx+(320-th.width)//2,yy+(305-th.height)//2),th);d.text((xx+160,yy+320),f'E{i+49:03} · {results[i]["label"] if i!=9 else "Sceau asiatique"}',font=f,fill=fg,anchor='mt')
 page.save(proof/f'p04-d02-{mode}.jpg',quality=95,subsampling=0)
page=Image.new('RGB',(1500,1000),(230,228,219));d=ImageDraw.Draw(page);d.text((20,12),'BB — P04-D02 | Comparaison des six masques corrigés',font=ft,fill=(30,28,25))
for k,j in enumerate(notes):
 xx=(k%3)*500;yy=60+(k//3)*465;d.text((xx+12,yy),f'E{j:03} · {results[j-49]["label"]}',font=f,fill=(30,28,25))
 for l,im in enumerate([oldims[j-49],ims[j-49]]):
  th=im.copy();th.thumbnail((232,385));px=xx+l*250+(250-th.width)//2;page.paste(th,(px,yy+45+(385-th.height)//2),th);d.text((xx+l*250+125,yy+28),['D01','D02'][l],font=f,fill=(30,28,25),anchor='mt')
page.save(proof/'p04-d02-comparaison.jpg',quality=95,subsampling=0)
for p in proof.glob('*'): 
 if 'd02' not in p.name: p.unlink()
report={'stage':'P04-D02','status':'candidate_pending_review','source':oldrep['source'],'source_sha256':oldrep['sha256'],'method':'Local alpha refinement; no RGB edits, same crops, no generative edits.','results':results,'limitations':['Dark ink and original fabric are not fully separable at the lion outline; small residuals may remain.','Some negative spaces intentionally remain transparent.']}
(proof/'rapport-p04-d02.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
z=Path('/mnt/data/BB-P04-emblemes-peints-D02.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(out.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(out))
with zipfile.ZipFile(z) as zz:assert zz.testzip() is None;print(len(zz.namelist()),z.stat().st_size)
print([(x['id'],x['alpha_changed_pixels']) for x in results])
