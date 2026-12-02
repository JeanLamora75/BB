from pathlib import Path
import hashlib,json,argparse
import numpy as np
from PIL import Image,ImageDraw,ImageFont
PALETTE={'Noir':'201B19','Brun foncé':'42291C','Châtain':'75482B','Châtain clair':'A47848','Blond foncé':'B79A5F','Blond doré':'D8B45F','Blond platine':'EBDEB4','Roux':'BA5727','Auburn':'853B28','Poivre et sel':'79736C','Gris argenté':'B3B5B8','Blanc':'ECEAE4','Rouge':'A32632','Bleu':'325E99','Vert':'427B45','Violet':'76418F'}
VERSIONS=['C02','C07-v4','C10-v2','C11']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def mask_for(a,v):
 y,x=np.indices(a.shape[:2]); m=(a[:,:,3]>0).astype(float)
 # Conservative exclusions: skin-like fringe on C02; rings and scalp gaps on C10; shaved temples on C11.
 r,g,b=a[:,:,:3].astype(float).transpose(2,0,1)
 if v=='C02': m[(y>168)&(r>160)&(g/r.clip(1)>.40)&(b/r.clip(1)<.45)&(x>207)&(x<305)]=0
 if v=='C10-v2':
  m[(y>=307)&(y<=325)]=0
  m[(y<250)&(r>135)&(g/r.clip(1)>.48)&(b/r.clip(1)>.25)&(y>145)]=0
 if v=='C11': m[((x<208)|(x>304))&(y>=175)]=0
 return (m*255).astype('uint8')
def recolor(a,m,hexcolor,salt=False):
 rgb=a[:,:,:3].astype(float)/255; w=m.astype(float)/255; L=rgb@np.array([.2126,.7152,.0722]); valid=(m>0)&(a[:,:,3]>128); med=np.median(L[valid]) if valid.any() else .4
 target=np.array([int(hexcolor[i:i+2],16) for i in (0,2,4)])/255
 # Preserve relative light/dark detail using a monotonic piecewise tonal mapping; black ink and highlights remain.
 t=np.clip(L/max(med,.04),0,1); hi=np.clip((L-med)/max(1-med,.04),0,1)
 out=target[None,None,:]*t[:,:,None]+(1-target[None,None,:])*hi[:,:,None]*.82
 if salt:
  # exploratory deterministic strand-like pattern, not a validated strand segmentation
  y,x=np.indices(L.shape); s=(np.sin(x*1.7+y*.34+2*np.sin(y*.08))>.35)*.8
  out=out*(1-s[:,:,None])+np.minimum(1,out*.55+.38)*s[:,:,None]
 result=a.copy();result[:,:,:3]=np.rint((rgb*(1-w[:,:,None])+out*w[:,:,None])*255).clip(0,255).astype('uint8');return result

def main():
 p=argparse.ArgumentParser();p.add_argument('--assets',type=Path,required=True);p.add_argument('--faces',type=Path,required=True);p.add_argument('--out',type=Path,required=True);args=p.parse_args();o=args.out;o.mkdir(parents=True,exist_ok=True)
 A=args.assets;F=args.faces; bp=F/'base/human-male-base-original.png'; digest=sha(bp);assert digest=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
 base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
 for folder,id in [('eyebrows','S01'),('eyes','E01'),('noses','N01'),('mouths','B10')]:base.alpha_composite(Image.open(F/'parts'/folder/(id+'-layer.png')).convert('RGBA'))
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16) if Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf').exists() else ImageFont.load_default()
 audit=[]
 for v in VERSIONS:
  path=A/'parts/hair'/(v+'-layer.png');before=sha(path);a=np.array(Image.open(path));assert a.shape==(512,512,4);m=mask_for(a,v);Image.fromarray(m).save(o/(v+'-color-mask-candidate.png'));sheet=Image.new('RGB',(4*270,4*290),'#f4f2ee');d=ImageDraw.Draw(sheet)
  for i,(name,h) in enumerate(PALETTE.items()):
   b=recolor(a,m,h,name=='Poivre et sel');assert np.array_equal(a[:,:,3],b[:,:,3]);assert np.array_equal(a[m==0],b[m==0]);orig=base.copy();orig.alpha_composite(Image.fromarray(a));c=base.copy();c.alpha_composite(Image.fromarray(b));diff=np.any(np.array(c)!=np.array(orig),axis=2);assert not np.any(diff&(m==0));x=i%4*270;y=i//4*290;crop=c.crop((108,55,404,351)).resize((256,256),Image.Resampling.LANCZOS);sheet.paste(crop,(x+7,y),crop);d.text((x+10,y+260),name,fill='black',font=font);audit.append({'hair':v,'color':name,'alpha_unchanged':True,'outside_mask_changed':0,'changed_pixels':int(diff.sum())})
  assert sha(path)==before;sheet.save(o/(v+'-palette.png'))
 assert sha(bp)==digest
 (o/'audit.json').write_text(json.dumps({'base_sha256':digest,'tests':audit,'scope':'64 exploratory variants; masks conservative, skin exclusion and salt-and-pepper require artistic review; no runtime integration'},ensure_ascii=False,indent=2))
 (o/'palette.json').write_text(json.dumps(PALETTE,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
