import argparse,hashlib,json,io,zipfile
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
import numpy as np
p=argparse.ArgumentParser();p.add_argument('original_zip');p.add_argument('mask_zip');p.add_argument('out');a=p.parse_args();out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
z=zipfile.ZipFile(a.original_zip);m=zipfile.ZipFile(a.mask_zip);root='assets/portraits/species/dwarf/male/';script='scripts/portraits/v2/dwarf/nain-02h/'
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
reg=dict((l[66:],l[:64]) for l in m.read('scripts/portraits/v2/dwarf/nain-02/SHA256SUMS.txt').decode().splitlines() if l)
for path,h in reg.items():assert sha(m.read(path))==h,path
load=lambda arc,path:Image.open(io.BytesIO(arc.read(root+path)))
font=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
def save(arr,path):
 f=out/root/path;f.parent.mkdir(parents=True,exist_ok=True);Image.fromarray(arr.astype('uint8'),'L').save(f);return sha(f.read_bytes())
def panel(board,img,xy,size):
 tile=Image.new('RGBA',img.size,'#d7d4d0');tile.alpha_composite(img.convert('RGBA'));tile=ImageOps.contain(tile,size,Image.Resampling.NEAREST);board.paste(tile.convert('RGB'),(xy[0]+(size[0]-tile.width)//2,xy[1]+(size[1]-tile.height)//2))
def overlay(im,mask):
 t=Image.new('RGBA',im.size,(224,42,110,0));t.putalpha(Image.fromarray((mask.astype(float)*.65).astype('uint8')));return Image.alpha_composite(im,t)
def isolated(im,mask):
 t=im.copy();t.putalpha(Image.fromarray(mask));return t
ids=['B01','B02','B06','B08','B10','B11'];expected=['5c2ac73bbe407dc449c2b93c8fcc4f5168025834','149ba9877f94651339684a1adb53ffbd1d0f43e3','3ae32749623ec0eee82397784e228817f795ff50','0f7fb106d965738fb9977f97afa9689907dab348','719197ed6d4df90e763b6386e355877754ec6ac1','33aefaa0ffd89c211c1925eb6b5fedf1a4c2fbba'];report=[]
board=Image.new('RGB',(1260,120+6*160),'#f5f3ef');d=ImageDraw.Draw(board);d.text((20,12),'NAIN-02H — Bouches : correction du masque essentiel',font=font(26),fill='#242424');d.text((20,48),'Rose : zone essentielle | Calques originaux inchangés | Agrandissements Pillow',font=font(17),fill='#444444')
for j,l in enumerate(['Original','Masque avant','Masque après','Essentiel avant','Essentiel après']):d.text((80+235*j,87),l,font=font(16),fill='#333333')
for i,(id,g) in enumerate(zip(ids,expected)):
 lp=f'parts/mouths/{id}-layer.png';assert git(z.read(root+lp))==g;im=load(z,lp).convert('RGBA');alpha=np.array(im.getchannel('A'));mp=f'masks/mouths/{id}-essential-candidate.png';old=np.array(load(m,mp));new=np.where(alpha==255,old,0).astype('uint8');opening=np.array(load(m,f'masks/mouths/{id}-opening-candidate.png'));assert np.all(opening<=new);assert np.any(new);assert not np.any((new>0)&(alpha<255));assert np.all(new<=old);removed=int(np.count_nonzero(old!=new));path=f'masks/mouths/{id}-essential-nain02h.png';h=save(new,path);report.append(dict(id=id,source_git=g,old_sha256=sha(m.read(root+mp)),new_sha256=h,removed=removed,remaining=int(np.count_nonzero(new)),path=root+path));bb=im.getbbox();crop=(bb[0]-3,bb[1]-3,bb[2]+3,bb[3]+3);y=120+i*160;d.text((10,y+12),id,font=font(20),fill='#222222');d.text((10,y+40),str(removed),font=font(15),fill='#555555');
 for j,im2 in enumerate([im,overlay(im,old),overlay(im,new),isolated(im,old),isolated(im,new)]):panel(board,im2.crop(crop),(80+235*j,y),(220,145))
 d.line((10,y+155,1250,y+155),fill='#d5d3d0')
base=out/script;base.mkdir(parents=True,exist_ok=True);board.save(base/'bouches-avant-apres.png')
# H04: exclude every pixel with any protection coverage, including antialiased edge.
lp='parts/hair/H04-layer.png';g='04398aa7ac4863ff2edca7c13ecfb80bb4f3bcc7';assert git(z.read(root+lp))==g;im=load(z,lp).convert('RGBA');ar=np.array(im);alpha=ar[:,:,3];mp='masks/hair/H04-recolor-candidate.png';old=np.array(load(m,mp));prot=np.array(load(m,'masks/hair/H04-protection-candidate.png'));new=np.where(prot>0,0,old).astype('uint8');assert not np.any((new>0)&(prot>0));assert np.all(new<=alpha);removed=int(np.count_nonzero(old!=new));path='masks/hair/H04-recolor-nain02h.png';h=save(new,path);report.append(dict(id='H04',source_git=g,old_sha256=sha(m.read(root+mp)),new_sha256=h,removed=removed,remaining=int(np.count_nonzero(new)),path=root+path))
# Reproduce prior exploratory silver recolor; compare actual pixels, not a generated illustration.
def recolor(mask):
 lum=np.array(ImageOps.grayscale(im),dtype=float)/255;t=np.stack([np.interp(lum,[0,.45,1],[24 if j==0 else 27 if j==1 else 34,[100,109,127][j],[225,232,240][j]]) for j in range(3)],axis=-1);w=np.divide(mask,alpha,out=np.zeros_like(lum),where=alpha>0)[:,:,None];b=ar.copy();b[:,:,:3]=np.rint(ar[:,:,:3]*(1-w)+t*w).clip(0,255).astype('uint8');assert np.array_equal(b[:,:,3],alpha);return Image.fromarray(b)
prev=recolor(old);after=recolor(new);assert np.array_equal(np.array(after)[prot>0],ar[prot>0]);assert np.array_equal(np.array(prev)[old==new],np.array(after)[old==new]);board=Image.new('RGB',(1200,690),'#f5f3ef');d=ImageDraw.Draw(board);d.text((20,15),'NAIN-02H — H04 : priorité à la protection de l’anneau',font=font(25),fill='#222222');
for j,(label,img) in enumerate([('Original',im),('Argent avant',prev),('Argent après',after)]):
 x=20+j*395;d.text((x,62),label,font=font(18),fill='#333333');panel(board,img.crop(im.getbbox()),(x,90),(375,310));panel(board,img.crop((230,85,282,120)),(x,420),(375,235))
board.save(base/'H04-avant-apres.png');(base/'audit.json').write_text(json.dumps({'status':'candidate','source_commit':'a80b412a14d12f72523fd0d9365981cd29538a36','masks':report,'prior_registry_verified':len(reg),'note':'Mouth essential only: original lips and peripheral masks retained for chromatic use; removed essential pixels are not automatically assigned to skin. No official engine qualification.'},indent=2));print(json.dumps(report,indent=2))
