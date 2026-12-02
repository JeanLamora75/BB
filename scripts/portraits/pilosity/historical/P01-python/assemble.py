from pathlib import Path
import hashlib,json,sys
from PIL import Image,ImageDraw,ImageChops
import numpy as np
R=Path('/mnt/data'); O=Path(__file__).parent; A=R/'BB_CI_2/inputs/assets/portraits/species/human/male'; H=R/'BB-lot-coiffures-13/assets/portraits/species/human/male/parts/hair'; M=R/'BB-PILO-lot1-v3/masks';sys.path.insert(0,str(M.parent));from adaptive_v2 import compose
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sources={}
def load(p): sources[str(p)]=sha(p);return Image.open(p).copy()
bp=R/'C07_assembly/human-male-base-original.png';base=load(bp);assert base.size==(1254,1254) and base.mode=='RGBA' and sha(bp)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844';base=base.resize((512,512),Image.Resampling.LANCZOS)
src=load(R/'brins_de_barbe_de_trois_jours.png');assert src.mode=='RGBA'; a=np.array(src);a[:,:,3][a[:,:,3]<=5]=0;src=Image.fromarray(a);bb=src.getchannel('A').getbbox();crop=src.crop(bb);crop=crop.resize((124,round(crop.height*124/crop.width)),Image.Resampling.LANCZOS);layer=Image.new('RGBA',(512,512));layer.paste(crop,(194,231));layer.save(O/'P01-layer.png');layer.getchannel('A').save(O/'P01-alpha.png');
# Color mask candidate: no accessories. Semantic approval pending.
layer.getchannel('A').save(O/'P01-color-mask.png')
rows=[];sheet=Image.new('RGB',(1024,1064),'#e9e9e9');d=ImageDraw.Draw(sheet)
for i,(e,n,s,b,h) in enumerate([('E01','N01','S01','B01','C02'),('E04','N05','S03','B03','C07-v4'),('E03','N09','S06','B07','C11'),('E06','N10','S08','B10','C12-v6')]):
 face=base.copy()
 for group,k in [('eyes',e),('eyebrows',s),('noses',n)]:face.alpha_composite(load(A/f'parts/{group}/{k}-layer.png'))
 mouth=load(R/'B03_reduced/B03-layer.png' if b=='B03' else A/f'parts/mouths/{b}-layer.png');ess,op,clear=[load(M/f'{b}-{k}.png') for k in ['essential','opening','clearance']];nm=load(M/f'{n}-protection.png');out,audit=compose(face,mouth,ess,op,{'beard':layer},nm,{'beard':clear},exploratory=True);ref,_=compose(face,mouth,ess,op,{},nm,{},exploratory=True);hair=load(H/f'{h}-layer.png');out.alpha_composite(hair);ref.alpha_composite(hair);delta=np.any(np.array(out)!=np.array(ref),axis=2);assert not np.any(delta & (np.array(layer)[:,:,3]==0));out.save(O/f'P01-{b}.png');x=i%2*512;y=i//2*532;sheet.paste(out,(x,y),out);d.text((x+10,y+514),f'{b} / {n} / {e} / {h}',fill='black');rows.append({'face':[e,n,s,b,h],**audit,'outside_after_hair':0})
assert all(sha(Path(p))==v for p,v in sources.items());sheet.save(O/'assemblages.png');(O/'audit.json').write_text(json.dumps({'status':'exploratory; generated isolated source not certified local edit; manual proportional placement; semantic and artistic review pending','source_crop':bb,'placement':[194,231],'size':crop.size,'source_sha256':sources,'tests':rows},indent=2));print('PASS',len(rows))
