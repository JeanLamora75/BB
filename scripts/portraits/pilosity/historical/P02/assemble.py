from pathlib import Path
import hashlib,json,sys
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image,ImageDraw
R=Path('/mnt/data');O=Path(__file__).parent;C=R/'BB-PILO-corrections';A=R/'BB_CI_2/inputs/assets/portraits/species/human/male';H=R/'BB-lot-coiffures-13/assets/portraits/species/human/male/parts/hair';M=R/'BB-PILO-lot1-v3/masks';sys.path.insert(0,str(M.parent));from adaptive_v2 import compose
sources={}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):sources[str(p)]=sha(p);return Image.open(p).copy()
bp=R/'C07_assembly/human-male-base-original.png';base=load(bp);assert base.mode=='RGBA' and base.size==(1254,1254) and sha(bp)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844';base=base.resize((512,512),Image.Resampling.LANCZOS)
source=load(R/'p02-source-crop.png').convert('RGB'); a=np.asarray(source,dtype=float)
# Manual source beard boundary; retain dark ink only, exclude orange skin and neck hatching.
sx=np.array([32,45,65,90,120,150,180,210,240,270,295,320,350,380,410,440,470,500,530,555]);bot=np.array([110,180,210,234,258,283,303,323,337,345,347,345,337,326,310,289,265,233,193,110]);top=np.array([4,8,50,82,125,155,185,208,225,230,232,230,225,207,187,160,130,90,45,4]);sy,xx=np.indices(a.shape[:2]);lo=np.interp(xx,sx,top);hi=np.interp(xx,sx,bot);gate=(xx>=sx[0])&(xx<=sx[-1])&(sy>=lo)&(sy<=hi);lum=a[:,:,0]*.299+a[:,:,1]*.587+a[:,:,2]*.114;alpha=np.clip((117-lum)/70,0,1)*gate
# Keep dark source pixels only; no generated skin RGB in visible pixels.
alpha*=np.clip((135-a[:,:,0])/45,0,1)
coords=json.loads((C/'mandibule.json').read_text())['coordinates'];sources[str(C/'mandibule.json')]=sha(C/'mandibule.json');tx,ty=np.array(coords).T; y,x=np.indices((512,512),dtype=float);u=32+(x-191)*523/130;lower=np.interp(x,tx,ty);upper=lower-np.interp(x,[191,194,202,220,256,296,314,318,321],[22,31,34,32,28,32,34,31,22]);v=np.interp(u,sx,top)+(y-upper)/(lower-upper)*(np.interp(u,sx,bot)-np.interp(u,sx,top));sample=lambda q:map_coordinates(q,[v,u],order=1,mode='constant',cval=0);aa=sample(alpha)*((x>=191)&(x<=321)&(y>=upper)&(y<=lower));rgb=np.stack([sample(a[:,:,k]*alpha) for k in range(3)],-1);den=sample(alpha);rgb=np.divide(rgb,den[:,:,None],out=np.zeros_like(rgb),where=den[:,:,None]>0);out=np.dstack((rgb,aa*255)).round().clip(0,255).astype('uint8');out[out[:,:,3]==0]=0;layer=Image.fromarray(out);layer.save(O/'P02-layer.png');layer.getchannel('A').save(O/'P02-color-mask.png');layer.getchannel('A').save(O/'P02-alpha.png')
sheet=Image.new('RGB',(1024,1064),'#e9e9e9');d=ImageDraw.Draw(sheet);rows=[]
for i,(e,n,s,b,h) in enumerate([('E01','N01','S01','B01','C02'),('E04','N05','S03','B03','C07-v4'),('E03','N09','S06','B07','C11'),('E06','N10','S08','B10','C12-v6')]):
 face=base.copy()
 for group,k in [('eyes',e),('eyebrows',s),('noses',n)]:face.alpha_composite(load(A/f'parts/{group}/{k}-layer.png'))
 mouth=load(C/'B07-v2-layer.png' if b=='B07' else R/'B03_reduced/B03-layer.png' if b=='B03' else A/f'parts/mouths/{b}-layer.png');ess,op,clear=[load(C/f'B07-v2-{k}.png' if b=='B07' else M/f'{b}-{k}.png') for k in ['essential','opening','clearance']];nm=load(M/f'{n}-protection.png');result,audit=compose(face,mouth,ess,op,{'beard':layer},nm,{'beard':clear},exploratory=True);ref,_=compose(face,mouth,ess,op,{},nm,{},exploratory=True);hair=load(H/f'{h}-layer.png');result.alpha_composite(hair);ref.alpha_composite(hair);assert not np.any(np.any(np.array(result)!=np.array(ref),axis=2)&(out[:,:,3]==0));result.save(O/f'P02-{b}.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),f'{b} / {n} / {e} / {h}',fill='black');rows.append({'face':[e,n,s,b,h],**audit})
assert all(sha(Path(p))==v for p,v in sources.items());sheet.save(O/'assemblages.png');(O/'audit.json').write_text(json.dumps({'status':'candidate extraction from rejected redrawn AI source; dark ink threshold and manual offline registration; semantic review pending','source_sha256':sources,'tests':rows,'alpha_bbox':layer.getbbox()},indent=2));print('PASS',len(rows),layer.getbbox())
