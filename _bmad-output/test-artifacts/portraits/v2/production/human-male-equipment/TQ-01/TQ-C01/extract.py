from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np, cv2, hashlib,json,sys
p=Path(__file__).parent
base=Path(sys.argv[1]) if len(sys.argv)>1 else next(p.parent.glob('Homme musclé*'))
src=Path(sys.argv[2]) if len(sys.argv)>2 else p.parent/'lineman_en_armure_bleue_et_dorée.png'
armor=Path(sys.argv[3]) if len(sys.argv)>3 else p.parent/'BB-equipment-HUM-TQ-A01/TQ-A01-neutral-R01-layer.png'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
expected='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
assert sha(base)==expected
S=1254/512
im=Image.open(src).convert('RGB'); assert im.size==(1254,1254)
def mask(poly):
 m=Image.new('L',im.size);ImageDraw.Draw(m).polygon([(round(x*S),round(y*S)) for x,y in poly],fill=255);return np.array(m)>0
outer=[(170,184),(171,170),(174,151),(180,135),(188,121),(199,109),(211,100),(225,92),(238,88),(251,86),(265,86),(278,89),(292,95),(306,104),(318,118),(327,133),(332,150),(334,174),(334,183),(340,185),(343,190),(344,201),(345,207),(344,215),(340,222),(337,225),(336,236),(332,242),(329,247),(325,253),(318,257),(309,260),(293,263),(286,265),(224,265),(216,263),(201,262),(193,259),(188,255),(184,250),(177,249),(173,242),(170,236),(170,228),(165,224),(163,219),(162,210),(162,204),(165,197),(165,190),(167,186)]
# Hand-traced negative spaces inside cage; exclude skin and source shadow.
holes=[[(197,181),(199,184),(199,193),(201,212),(201,218),(195,221),(193,219),(193,204),(194,191)],[(208,181),(220,179),(246,179),(269,179),(290,179),(305,180),(303,194),(301,215),(287,216),(255,216),(230,216),(211,218)],[(313,183),(317,185),(319,191),(320,203),(319,220),(312,218),(309,216),(310,202)],[(194,233),(201,231),(201,250),(198,250),(195,247)],[(209,230),(219,228),(221,256),(215,255),(211,253)],[(228,227),(245,226),(266,226),(285,227),(290,228),(286,250),(284,256),(231,256)],[(299,229),(309,231),(307,251),(302,254),(292,256),(296,242)],[(319,233),(319,246),(315,250),(310,252),(312,233)]]
alpha=mask(outer)
for h in holes:alpha &= ~mask(h)
# painted shell, excludes metal faceplate, hardware and grill
shell=mask([(171,183),(172,165),(177,147),(185,130),(194,116),(209,103),(224,94),(240,89),(254,88),(270,89),(286,94),(301,103),(315,116),(325,133),(331,151),(333,172),(332,188),(328,194),(323,190),(320,181),(313,174),(300,168),(290,165),(290,154),(283,151),(225,151),(221,153),(220,164),(203,169),(191,174),(183,183),(179,195),(174,191)])&alpha
arr=np.array(im); rgb=arr.astype(float);r,g,b=rgb.transpose(2,0,1);mx=rgb.max(2);mn=rgb.min(2)
blue=(b>r*1.12)&(b>g*1.06)&(b-r>10)&shell
yellow=(r>g*1.02)&(g>b*1.18)&(r>b*1.4)&shell
# geometric stripe mask independent of color, excludes hardware
stripe=mask([(241,88),(269,88),(275,150),(240,151)])&shell
# neutralize paint preserving local light and dark detail; hardware untouched.
val=np.where(stripe, mx*.55+8, mx*.79+8).clip(0,255)
neutral=rgb.copy();neutral[shell]=np.repeat(val[:,:,None],3,axis=2)[shell]
# Remove eagle using actual mirrored neighboring shell texture, feathered inside a bounded region.
emblem=mask([(171,164),(174,149),(180,136),(188,124),(200,117),(209,109),(226,111),(229,121),(224,141),(216,152),(205,162),(190,173),(182,181),(175,180)])&shell
# reflect relative to shell center 253, avoid reflected hardware / stripe. 
y,x=np.indices(alpha.shape);mirror=np.clip(np.rint(2*253*S-x).astype(int),0,im.width-1)
mir=neutral[y,mirror,0]; valid=shell[y,mirror]&~stripe[y,mirror]
# inpaint invalid reflection zones from nearby real neutral shell pixels.
rep=cv2.inpaint(neutral[:,:,0].astype('uint8'),(emblem.astype('uint8')*255),5,cv2.INPAINT_TELEA).astype(float)
rep=np.where(valid,mir,rep)
# local brightness adjustment for original light direction
rep=np.clip(rep+8,0,255);blend=cv2.GaussianBlur(emblem.astype('float32'),(0,0),2.3)*shell
neutral=neutral*(1-blend[:,:,None])+rep[:,:,None]*blend[:,:,None]
# reduce visible discontinuity from original paint stripe through a local luminance correction.
rgba=np.dstack([np.rint(neutral).clip(0,255).astype('uint8'),alpha.astype('uint8')*255]);rgba[~alpha]=0
orig=np.dstack([arr,alpha.astype('uint8')*255]);orig[~alpha]=0
# Recalage only on helmet: x +3, y = 1.18*y - 1; align the lower grille to the official chin.
# Perform same transform on masks, native source, then normalize once.
def align(a,mode):
 z=Image.fromarray(a,mode).transform((1254,1254),Image.Transform.AFFINE,(1,0,-3*S,0,1/1.18,1*S/1.18),Image.Resampling.BICUBIC)
 return z.resize((512,512),Image.Resampling.LANCZOS)
layer=align(rgba,'RGBA'); original=align(orig,'RGBA');layer.save(p/'TQ-C01-neutral-layer.png');original.save(p/'TQ-C01-colored-layer.png')
A=np.array(layer.getchannel('A')); assert np.array_equal(A,np.array(original.getchannel('A')))
layer.getchannel('A').save(p/'TQ-C01-support.png')
secondary=np.array(align((stripe*255).astype('uint8'),'L'));primary=np.array(align(((shell&~stripe)*255).astype('uint8'),'L'))
# disjoint masks at output, confined to support
m2=np.minimum(secondary,A);m1=np.minimum(primary,A);m1[m2>0]=0
for n,m in [('primary',m1),('secondary',m2)]:Image.fromarray(m).save(p/f'TQ-C01-team-{n}-draft.png')
B=Image.open(base).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS);AR=Image.open(armor).convert('RGBA');assert AR.size==B.size
before=Image.alpha_composite(B,AR); after=Image.alpha_composite(before,layer);after.save(p/'TQ-C01-neutral-Pillow.png');Image.alpha_composite(B,layer).save(p/'TQ-C01-helmet-only-Pillow.png')
assert np.array_equal(np.array(after)[A==0],np.array(before)[A==0]);assert sha(base)==expected;assert not np.any((m1>0)&(m2>0))
report={'status':'exploratory_candidate_pending_artistic_review','template_sha256':expected,'source_sha256':sha(src),'validated_armor_sha256':sha(armor),'canvas':[512,512],'alpha_identical_colored_neutral':True,'outside_support_pixels':int((A==0).sum()),'outside_support_changed':0,'mask_overlap':0,'transparent_openings':len(holes),'recalage':'x+3; y=1.18*y-1; component only','limitations':['Manual extraction from combined IA source; nominal V2 run not executed.','Emblem reconstructed with mirrored actual shell texture; original hidden pixels unavailable.','Draft color masks; no full-face or hairstyle compatibility test.'],'sha256':{f.name:sha(f) for f in p.glob('*.png')}}
(p/'audit.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
