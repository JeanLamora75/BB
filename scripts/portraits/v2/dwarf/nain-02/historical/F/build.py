import sys,zipfile,io,hashlib,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageOps
import numpy as np
z=zipfile.ZipFile(sys.argv[1]); out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
p='assets/portraits/species/dwarf/male/'; dst=out/p/'masks/facial-hair';dst.mkdir(parents=True,exist_ok=True)
def load(n):return Image.open(io.BytesIO(z.read(p+n)))
def poly(ps):
 m=Image.new('L',(512,512));d=ImageDraw.Draw(m)
 for pts in ps:d.polygon(pts,fill=255)
 return m
met={6:[[(157,334),(177,338),(173,364),(149,359)],[(333,338),(351,334),(364,358),(340,364)],[(241,418),(267,418),(274,445),(239,445)]],7:[[(240,411),(268,410),(273,433),(241,435)]]}
# Conservative protection of visible skin-like margins, pending visual review.
extra={8:[[(150,319),(171,335),(187,361),(221,385),(240,402),(250,512),(150,512)],[(350,318),(368,327),(366,371),(285,403),(271,512),(370,512)]],10:[[(115,308),(132,304),(144,340),(173,372),(196,377),(115,380)],[(395,308),(380,304),(367,340),(339,373),(315,378),(395,380)]]}
sha=['d1c4f5e62dd218b6e2fb5e762db5405217c12be1','42a78383b76f6154c348f07f6fffdf53fc20d294','60b8afd6e432343a0a1ce6fc34eb31ce42439731','a213f7a20d21523ea3b45f1358d88f7187ec09c1','1feab1f408cf67e254d030490d77ed0637310714','dfd43a738a1446b799a8684e774a42594494a7e2','b91ff267ee7c1dbe84576f393de98990475b50a2','e4261fd35217716a34df3e24107c4e51f2df16e8','c8a78bfd05b530cbe3d363292fd8e895963f37df','87db196d47873b1a76f29bb4d133c9b43929c5ea','51f0e90542f761c2ec32b07a034923fd156d0016']
rows=[];audit=[]
for i in range(1,12):
 k=f'P{i:02}';path=p+'parts/facial-hair/'+k+'-layer.png';raw=z.read(path);assert hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest()==sha[i-1]; im=Image.open(io.BytesIO(raw)).convert('RGBA'); a=im.getchannel('A'); name='masks/facial-hair/'+k+'-metal-candidate.png'; metal=load(name).convert('L') if p+name in z.namelist() else poly(met.get(i,[])); metal=ImageChops.darker(metal,a); prot=ImageChops.lighter(metal,ImageChops.darker(poly(extra.get(i,[])),a)); recol=ImageChops.subtract(a,prot); # zero recolor wherever protection exists
 recol=Image.fromarray(np.where(np.asarray(prot)>0,0,np.asarray(recol)).astype('uint8'))
 for suffix,m in [('metal-nain02f',metal),('protection-nain02f',prot),('recolor-nain02f',recol)]:m.save(dst/f'{k}-{suffix}.png')
 orig=np.array(im); mask=np.asarray(recol); assert not np.any((mask>0)&(np.asarray(prot)>0)); assert not np.any(mask>np.asarray(a)); variants=[]
 for lo,hi in [('#23170f','#b48a65'),('#25272b','#e2e3e5'),('#48200e','#f2a25f')]:
  target=ImageOps.colorize(ImageOps.grayscale(im.convert('RGB')),lo,hi); rgb=Image.composite(target,im.convert('RGB'),recol); v=rgb.convert('RGBA');v.putalpha(a); arr=np.array(v);assert np.array_equal(arr[:,:,3],orig[:,:,3]);assert np.array_equal(arr[mask==0],orig[mask==0]);variants.append(v)
 overlay=Image.new('RGBA',im.size);overlay.paste((50,190,90,255),mask=recol); purple=Image.new('RGBA',im.size);purple.paste((160,75,220,255),mask=prot);overlay=Image.alpha_composite(overlay,purple)
 rows.append((k,[im,overlay]+variants));audit.append({'id':k,'source_git_blob':sha[i-1],'source_sha256':hashlib.sha256(raw).hexdigest(),'recolor_pixels':int(np.count_nonzero(mask)),'metal_pixels':int(np.count_nonzero(metal)),'protected_pixels':int(np.count_nonzero(prot)),'tests':3})
for j in range(2):
 subset=rows[j*6:(j+1)*6];board=Image.new('RGB',(1250,50+len(subset)*250),'#e9e7e3');d=ImageDraw.Draw(board)
 for c,t in enumerate(['Original','Masque vert / protection violet','Brun','Argent','Cuivre']):d.text((c*250+10,15),t,fill='black')
 for r,(k,ims) in enumerate(subset):
  b=ims[0].getbbox();y=50+r*250;d.text((5,y),k,fill='black')
  for c,v in enumerate(ims):
   v=v.crop(b);v.thumbnail((238,225),Image.Resampling.LANCZOS);board.paste(v,(c*250+(250-v.width)//2,y+20),v)
 board.save(out/f'NAIN-02F-comparatifs-{j+1}.png')
(out/'audit.json').write_text(json.dumps(audit,indent=2));print(json.dumps(audit))
