from pathlib import Path
import hashlib,json,sys
from PIL import Image,ImageDraw,ImageChops
import numpy as np
from scipy.ndimage import map_coordinates
R=Path('/mnt/data'); O=Path(__file__).parent; A=R/'BB_CI_2/inputs/assets/portraits/species/human/male'; H=R/'BB-lot-coiffures-13/assets/portraits/species/human/male/parts/hair'; M=R/'BB-PILO-lot1-v3/masks'; old=R/'BB-PILO-P01-python';sys.path.insert(0,str(M.parent));from adaptive_v2 import compose
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest(); sources={}
def load(p): sources[str(p)]=sha(p);return Image.open(p).copy()
bp=R/'C07_assembly/human-male-base-original.png';base=load(bp);assert base.size==(1254,1254) and base.mode=='RGBA' and sha(bp)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844';base=base.resize((512,512),Image.Resampling.LANCZOS)
# Manually traced inner jaw line from original, pixel coordinates in 512 space.
# Map existing source curve to target; offline only, premultiplied interpolation.
xs=[191,194,198,202,210,220,230,240,250,256,266,276,286,296,306,314,318,321]
ys=[247,266,282,289,295,301,307,310,311,311,311,310,305,298,291,284,269,247]
sx=[194,198,202,206,214,222,230,238,246,256,266,274,282,290,298,306,314,317]
sy=[240,272,281,285,293,299,305,310,313,313,313,310,304,298,292,284,269,240]
original=load(old/'P01-layer.png'); a=np.asarray(original,dtype=float); yy,xx=np.indices((512,512),dtype=float); source_x=194+(xx-191)*123/130
bottom=np.interp(xx,xs,ys); previous=np.interp(source_x,sx,sy); source_y=yy-(bottom-previous)
alpha=a[:,:,3]/255; sample=lambda v:map_coordinates(v,[source_y,source_x],order=1,mode='constant',cval=0)
aa=sample(alpha); rgb=np.stack([sample(a[:,:,k]*alpha) for k in range(3)],axis=2);rgb=np.divide(rgb,aa[:,:,None],out=np.zeros_like(rgb),where=aa[:,:,None]>0)
# Slightly stronger opacity, retain original hair RGB; clip at traced jaw, no skin painting.
mask=(xx>=191)&(xx<=321)&(yy<=bottom+0.5); newa=np.clip(aa*1.65,0,1)*mask; out=np.dstack([rgb,newa*255]).round().clip(0,255).astype('uint8');layer=Image.fromarray(out);layer.save(O/'P01-v2-layer.png');layer.getchannel('A').save(O/'P01-v2-color-mask.png');layer.getchannel('A').save(O/'P01-v2-alpha.png')
# B07: proportional resize with a common transform for all masks.
b7=load(A/'parts/mouths/B07-layer.png'); bbox=b7.getchannel('A').getbbox(); size=(45,52); pos=(234,250)
def transform(im, resample):
 c=im.crop(bbox).resize(size,resample); z=Image.new(im.mode,(512,512));z.paste(c,pos);return z
mouth7=transform(b7,Image.Resampling.LANCZOS);mouth7.save(O/'B07-v2-layer.png'); sup=mouth7.getchannel('A').point([0]+[255]*255); masks={}
for k in ['essential','opening','clearance']:
 m=transform(load(M/f'B07-{k}.png'),Image.Resampling.NEAREST); m=ImageChops.multiply(m,sup)
 if k!='essential':m=ImageChops.darker(m,masks['essential'])
 masks[k]=m;m.save(O/f'B07-v2-{k}.png')
# visual reference for future beard preparation, not a runtime mask
ref=base.copy();d=ImageDraw.Draw(ref);d.line(list(zip(xs,ys)),fill='#00d7ff',width=2);ref.crop((170,210,342,330)).resize((688,480)).save(O/'mandibule.png');(O/'mandibule.json').write_text(json.dumps({'status':'candidate manual trace','base_sha256':sha(bp),'coordinates':list(zip(xs,ys))},indent=2))
rows=[];sheet=Image.new('RGB',(1024,1064),'#e9e9e9');d=ImageDraw.Draw(sheet);compare=Image.new('RGB',(1024,1064),'#e9e9e9');dc=ImageDraw.Draw(compare)
for i,(e,n,s,b,h) in enumerate([('E01','N01','S01','B01','C02'),('E04','N05','S03','B03','C07-v4'),('E03','N09','S06','B07','C11'),('E06','N10','S08','B10','C12-v6')]):
 face=base.copy()
 for group,k in [('eyes',e),('eyebrows',s),('noses',n)]:face.alpha_composite(load(A/f'parts/{group}/{k}-layer.png'))
 mouth=mouth7 if b=='B07' else load(R/'B03_reduced/B03-layer.png' if b=='B03' else A/f'parts/mouths/{b}-layer.png');ess,op,clear=[masks[k] if b=='B07' else load(M/f'{b}-{k}.png') for k in ['essential','opening','clearance']];nm=load(M/f'{n}-protection.png');result,audit=compose(face,mouth,ess,op,{'beard':layer},nm,{'beard':clear},exploratory=True);ref,_=compose(face,mouth,ess,op,{},nm,{},exploratory=True);hair=load(H/f'{h}-layer.png');result.alpha_composite(hair);ref.alpha_composite(hair);delta=np.any(np.array(result)!=np.array(ref),axis=2);assert not np.any(delta & (out[:,:,3]==0));result.save(O/f'P01-v2-{b}.png');x=i%2*512;y=i//2*532;sheet.paste(result,(x,y),result);d.text((x+10,y+514),f'{b} / {n} / {e} / {h}',fill='black');rows.append({'face':[e,n,s,b,h],**audit,'outside_after_hair':0})
 if b in ('B01','B07'):
  y=0 if b=='B01' else 532;before=load(old/f'P01-{b}.png');compare.paste(before,(0,y),before);compare.paste(result,(512,y),result);dc.text((10,y+514),f'{b} avant',fill='black');dc.text((522,y+514),f'{b} apres',fill='black')
assert all(sha(Path(p))==v for p,v in sources.items());sheet.save(O/'assemblages.png');compare.save(O/'comparatif.png');(O/'audit.json').write_text(json.dumps({'status':'exploratory; manual jaw curve; source generation not certified; masks and B07 candidate','B07':{'before':bbox,'after_size':size,'position':pos},'source_sha256':sources,'tests':rows},indent=2));print('PASS',len(rows))
