from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np, cv2, hashlib, json, sys
ROOT=Path(__file__).parent
base_path=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'human-male-base-original.png'
source_path=Path(sys.argv[2]) if len(sys.argv)>2 else ROOT/'TQ-A01-source.png'
EXPECTED='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(base_path)==EXPECTED
base=Image.open(base_path).convert('RGBA'); source=Image.open(source_path).convert('RGB'); assert base.size==source.size==(1254,1254)
a=np.array(source).astype(np.int16)
# Connected exterior background, using the neutral gray backdrop's color range.
# Retain ink outlines; use local hand-traced boundaries to exclude neck and arms.
neutral=(a[:,:,0]>=174)&(a[:,:,0]<=222)&(a[:,:,1]>=164)&(a[:,:,1]<=211)&(a[:,:,2]>=160)&(a[:,:,2]<=211)&(abs(a[:,:,0]-a[:,:,1])<=20)&(abs(a[:,:,1]-a[:,:,2])<=14)
_,labels=cv2.connectedComponents(neutral.astype('uint8'), connectivity=8)
seed=np.unique(labels[:100,:]);seed=seed[seed!=0]
background=np.isin(labels,seed)
# isolate armor only. All paths in native source coordinates.
poly=[(0,620),(395,620),(395,665),(475,675),(475,696),(451,710),(438,725),(447,740),(465,754),(485,767),(515,778),(544,788),(570,793),(583,801),(592,821),(607,836),(616,840),(629,813),(637,805),(650,801),(674,799),(695,789),(721,781),(749,769),(773,753),(794,737),(808,721),(822,704),(815,684),(766,675),(859,665),(859,620),(1253,620),(1253,1138),(1225,1140),(1190,1140),(1163,1141),(1138,1142),(1116,1150),(1100,1159),(1077,1169),(1050,1181),(1027,1190),(1006,1194),(985,1191),(976,1253),(270,1253),(265,1200),(252,1185),(228,1180),(203,1171),(181,1160),(153,1150),(127,1147),(100,1145),(72,1143),(45,1141),(15,1138),(0,1138)]
mask=Image.new('L',source.size);ImageDraw.Draw(mask).polygon(poly,fill=255)
m=np.array(mask);m[background]=0
# suppress thin background fragments and keep largest connected foreground region.
n,lab,stats,_=cv2.connectedComponentsWithStats((m>0).astype('uint8'),8)
idx=1+int(np.argmax(stats[1:,cv2.CC_STAT_AREA]));m=np.where(lab==idx,255,0).astype('uint8')
layer=source.convert('RGBA');layer.putalpha(Image.fromarray(m))
# Local equipment-only translation, never change the template or runtime dimensions.
DY=90
native=Image.new('RGBA',base.size);native.alpha_composite(layer,(0,DY))
# premultiplied resizing handled by Pillow RGBA conversion; zero RGB where alpha is 0
layer512=native.resize((512,512),Image.Resampling.LANCZOS); arr=np.array(layer512);arr[arr[:,:,3]==0]=0;layer512=Image.fromarray(arr)
b=base.resize((512,512),Image.Resampling.LANCZOS); composed=Image.alpha_composite(b,layer512)
layer512.save(ROOT/'TQ-A01-layer.png');layer512.getchannel('A').save(ROOT/'TQ-A01-support.png');composed.save(ROOT/'TQ-A01-Pillow.png');native.save(ROOT/'TQ-A01-native.png')
# Conservative draft color masks: only blue and gold dominant pixels; avoid low-saturation trim, skin, white emblems and leather. Require manual review before recoloring.
r,g,bl=arr[:,:,0].astype(float),arr[:,:,1].astype(float),arr[:,:,2].astype(float);alpha=arr[:,:,3];
blue=(bl>r*1.25)&(bl>g*1.12)&(bl-r>20)&(alpha>0)
gold=(r>140)&(g>75)&(r>g*1.10)&(g>bl*1.55)&(r>bl*2.0)&(g/r.clip(1)>0.58)&(alpha>0)
# only inside component, never overlap
for name,region in [('team-primary',blue),('team-secondary',gold&~blue)]:Image.fromarray(np.where(region,alpha,0).astype('uint8')).save(ROOT/f'TQ-A01-{name}-draft.png')
outside=arr[:,:,3]==0; aa=np.array(composed); bb=np.array(b); assert np.array_equal(aa[outside],bb[outside]);assert sha(base_path)==EXPECTED
report={'status':'exploratory_candidate_pending_artistic_review','template_sha256':sha(base_path),'source_sha256':sha(source_path),'native_size':list(base.size),'output_size':list(layer512.size),'alignment':{'translation_native_px':[0,DY]},'outside_alpha_pixels':int(outside.sum()),'outside_alpha_changed':int(np.count_nonzero(np.any(aa[outside]!=bb[outside],axis=1))),'alpha_nonzero':int((~outside).sum()),'alpha_zero_rgb_clean':bool(np.all(arr[outside]==0)),'color_masks':'draft, not validated; may require semantic corrections','limitations':['Source was generated with helmet and armor together prior to extraction; not a nominal one-component AI edit.','No approved facial compatibility test or official V2 manifest execution performed.','Visual review required for edges and any skin or background residue.']}
(ROOT/'audit.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report,indent=2))
