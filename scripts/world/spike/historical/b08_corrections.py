from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,csv,hashlib,json,zipfile
P=Path('/mnt/data'); O=P/'WL03-B08-corrections';O.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
rows=list(csv.DictReader(open(P/'WL03-B06-audit.csv'))); report=[]; pairs=[]
protected=[P/n for n in ['WL03-1b-regions.svg','WL02-destinations-50.csv','WL03-B06-V3-monde.png','WL03-B07-V3-pacifique.png']]; baseline={p.name:sha(p) for p in protected}
def seam(a):
 a=a.astype(np.float32);return [float(abs(a[:,0]-a[:,-1]).mean()),float(abs(a[0]-a[-1]).mean())]
def periodic(a,axis):
 b=np.swapaxes(a,0,axis).copy(); n=len(b); k=round(n*.065); d=(b[0]+b[-1])/2
 # Blend paired reflected edge bands, with smooth taper and identical outer samples.
 for i in range(k):
  w=.5*(1+np.cos(np.pi*i/k)); l=b[i].copy();r=b[-1-i].copy();mid=(l+r)/2;b[i]=l+(mid-l)*w;b[-1-i]=r+(mid-r)*w
 return np.swapaxes(b,0,axis)
for r in rows:
 id=r['id'];p=P/r['source'];assert sha(p)==r['sha256']
 if not(id.startswith('B01') or id in ('B03-F06','B03-F08')):continue
 im=Image.open(p); a=np.array(im); rec={'id':id,'source':p.name,'original_sha256':sha(p),'dimensions':im.size}; dest=O/(id+'-R1.png')
 if id.startswith('B01'):
  b=periodic(periodic(a.astype(np.float32),1),0).round().clip(0,255).astype('uint8');out=Image.fromarray(b);rec.update(seams_before=seam(a),seams_after=seam(b),changed_pixels_pct=float(np.any(a!=b,axis=2).mean()*100));assert seam(b)==[0,0]
 else:
  al=a[:,:,3].astype(np.float32); core=np.array(im.getchannel('A').point(lambda x:255 if x>=128 else 0).filter(ImageFilter.MaxFilter(11)))>0
  # Only remove faint fringe away from solid silhouette; preserve fine adjacent branches and original RGB.
  lo=np.where(core,3,16 if id.endswith('F06') else 24);hi=np.where(core,20,64 if id.endswith('F06') else 80);t=np.clip((al-lo)/(hi-lo),0,1);new=np.rint(al*t*t*(3-2*t)).astype('uint8');b=a.copy();b[:,:,3]=new;out=Image.fromarray(b);assert np.array_equal(a[:,:,:3],b[:,:,:3]);assert np.array_equal(a[:,:,3][al>=128],new[al>=128]);rec.update(alpha_zero_before=float((al==0).mean()*100),alpha_zero_after=float((new==0).mean()*100),partial_before=float(((al>0)&(al<220)).mean()*100),partial_after=float(((new>0)&(new<220)).mean()*100),opaque_core_unchanged=True,alpha_mass_retained_pct=float(new.sum()/al.sum()*100))
 out.save(dest);rec['output_sha256']=sha(dest);rec['output']=dest.name;report.append(rec);pairs.append((id,im,out))
assert baseline=={p.name:sha(p) for p in protected};assert all(sha(P/r['source'])==r['sha256'] for r in rows)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
board=Image.new('RGB',(1400,6*280+65),'#eee4d0');d=ImageDraw.Draw(board);d.text((20,15),'B08 — Contrôle avant / après : raccords et transparences',font=font,fill='#30251c')
for i,(id,im,out) in enumerate(pairs):
 y=60+i*280;d.text((15,y),id,font=font,fill='#30251c')
 for j,src in enumerate([im,out]):
  x=15+j*690;d.text((x,y+28),['Original','Correction R1'][j],font=small,fill='#30251c')
  if src.mode=='RGB':
   t=src.resize((330,108),Image.Resampling.LANCZOS);canvas=Image.new('RGB',(660,216));
   for xx in range(2):
    for yy in range(2):canvas.paste(t,(xx*330,yy*108))
   board.paste(canvas,(x,y+52))
  else:
   t=src.copy();t.thumbnail((330,210));
   for k,c in enumerate(['#eddbad','#315762']):
    bg=Image.new('RGBA',(330,216),c);bg.alpha_composite(t,((330-t.width)//2,(216-t.height)//2));board.paste(bg.convert('RGB'),(x+k*330,y+52))
board.save(P/'WL03-B08-corrections-comparatif.png');(O/'controle.json').write_text(json.dumps({'resources':report,'protected_unchanged':baseline,'originals_verified':32,'status':'candidate; visual validation required'},indent=2));
with zipfile.ZipFile(P/'WL03-B08-corrections.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in O.iterdir():z.write(p,p.name)
 z.write(__file__,'b08_corrections.py')
print(json.dumps(report,indent=2))
