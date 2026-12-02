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
source=load(R/'a_clean_graphic_png_on_a_transparent_checkerboard.png').convert('RGB'); a=np.asarray(source,dtype=float)
# Remove neutral checkerboard; retain brown strands and dark ink.
chroma=a.max(2)-a.min(2); lum=a.mean(2)
alpha=np.maximum(np.clip((chroma-8)/28,0,1),np.clip((135-lum)/60,0,1))
alpha[(lum>175)&(chroma<20)]=0
rgba=np.dstack((a,alpha*255)).round().clip(0,255).astype('uint8'); rgba[rgba[:,:,3]==0]=0
native=Image.fromarray(rgba); native.save(O/'P03-native.png'); crop=native.crop(native.getbbox()); w=138; h=round(crop.height*w/crop.width); resized=crop.resize((w,h),Image.Resampling.LANCZOS)
layer=Image.new('RGBA',(512,512)); layer.paste(resized,(187,228)); out=np.array(layer); layer.save(O/'P03-layer.png'); layer.getchannel('A').save(O/'P03-color-mask.png'); layer.getchannel('A').save(O/'P03-alpha.png')
sheet=Image.new('RGB',(1024,1064),'#e9e9e9');d=ImageDraw.Draw(sheet);rows=[]
for i,(e,n,s,b,h) in enumerate([('E01','N01','S01','B01','C02'),('E04','N05','S03','B03','C07-v4'),('E03','N09','S06','B07','C11'),('E06','N10','S08','B10','C12-v6')]):
 face=base.copy()
 for group,k in [('eyes',e),('eyebrows',s),('noses',n)]:face.alpha_composite(load(A/f'parts/{group}/{k}-layer.png'))
 mouth=load(C/'B07-v2-layer.png' if b=='B07' else R/'B03_reduced/B03-layer.png' if b=='B03' else A/f'parts/mouths/{b}-layer.png');ess,op,clear=[load(C/f'B07-v2-{k}.png' if b=='B07' else M/f'{b}-{k}.png') for k in ['essential','opening','clearance']];nm=load(M/f'{n}-protection.png');result,audit=compose(face,mouth,ess,op,{'beard':layer},nm,{'beard':clear},exploratory=True);ref,_=compose(face,mouth,ess,op,{},nm,{},exploratory=True);hair=load(H/f'{h}-layer.png');result.alpha_composite(hair);ref.alpha_composite(hair);assert not np.any(np.any(np.array(result)!=np.array(ref),axis=2)&(out[:,:,3]==0));result.save(O/f'P03-{b}.png');px=i%2*512;py=i//2*532;sheet.paste(result,(px,py),result);d.text((px+10,py+514),f'{b} / {n} / {e} / {h}',fill='black');rows.append({'face':[e,n,s,b,h],**audit})
assert all(sha(Path(p))==v for p,v in sources.items());sheet.save(O/'assemblages.png');(O/'audit.json').write_text(json.dumps({'status':'candidate isolated AI source; neutral checkerboard removal and proportional offline registration; original-reference edit not certified','source_sha256':sources,'tests':rows,'alpha_bbox':layer.getbbox()},indent=2));print('PASS',len(rows),layer.getbbox())
