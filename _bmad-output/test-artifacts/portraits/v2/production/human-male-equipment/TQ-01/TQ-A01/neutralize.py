from pathlib import Path
import sys, hashlib, json
from PIL import Image, ImageDraw
import cv2, numpy as np
ROOT=Path(__file__).parent
base_path=Path(sys.argv[1]) if len(sys.argv)>1 else next(ROOT.parent.glob('*visage*lisse*.png'))
base_sha='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
assert hashlib.sha256(base_path.read_bytes()).hexdigest()==base_sha
im=Image.open(ROOT/'TQ-A01-layer.png').convert('RGBA'); a=np.asarray(im).copy(); rgb=a[:,:,:3].copy(); alpha=a[:,:,3].copy(); r,g,b=rgb.astype(float).transpose(2,0,1)
def region(points):
 m=Image.new('L',im.size);ImageDraw.Draw(m).polygon(points,fill=255);return np.asarray(m)>0
# Color fields, including shaded pixels. Restrict changes to paint and emblem surfaces.
blue=(b>r*1.15)&(b>g*1.07)&(b-r>9)&(alpha>0)
gold=(r>g*1.03)&(g>b*1.50)&(r>b*1.9)&(g>55)&(g/np.maximum(r,1)>.55)&(alpha>0)
# Exclude brass edges and cloth/leather from the gold detection, with hand-traced stripe windows.
stripes=region([(46,417),(90,360),(106,372),(109,400),(78,438),(66,442)])|region([(105,343),(135,332),(142,358),(111,374)])|region([(373,331),(413,349),(400,375),(369,359)])|region([(416,373),(461,407),(473,434),(451,445),(406,397)])|region([(240,398),(274,399),(274,438),(242,438)])
# Local emblem areas: preserve all hardware outside these closed contours.
left=region([(10,399),(18,375),(31,359),(48,348),(70,346),(85,349),(78,360),(75,370),(65,384),(51,392),(39,398),(24,413),(12,410)])
right=region([(427,350),(446,347),(464,355),(478,368),(489,385),(500,410),(487,416),(468,401),(453,393),(441,385),(432,369)])
center=region([(190,414),(220,417),(244,420),(246,405),(258,401),(272,407),(276,422),(315,417),(330,414),(329,445),(321,463),(307,474),(307,492),(284,500),(280,511),(232,511),(226,502),(218,493),(221,475),(203,467),(192,448)])
emblemzone=left|right|center
pale=(r>115)&(g>70)&(r>b*1.06)&(g>b*.95)&(~blue)
emblem=(emblemzone&pale&(alpha>0))
emblem=cv2.morphologyEx(emblem.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
emblem=cv2.dilate(emblem,np.ones((3,3),np.uint8),iterations=1).astype(bool)&emblemzone&(alpha>0)
secondary=gold&stripes&~emblem; primary=blue&~emblem
# Replace blue and yellow pigments by a shared neutral gray scale, with a matching range for both.
# Retain ink, highlights, scuffs and the material grain of the painted panels.
gray=rgb.copy(); v=rgb.max(2).astype(float)
for mask,factor,offset in [(primary,.80,12),(secondary,.55,10)]:
 val=np.clip(v*factor+offset,0,255).astype(np.uint8)
 gray[mask]=np.stack([val,val,val],2)[mask]
# Inpaint the heraldry ONLY in the selected paint regions. Never modify geometry or alpha.
filled=cv2.inpaint(gray,emblem.astype(np.uint8)*255,4,cv2.INPAINT_TELEA)
# Keep repair achromatic. Add sampled real panel texture to smooth interior repairs.
fg=filled.astype(float).mean(2); donor=gray[primary].mean(1); hp=gray.astype(float).mean(2)-cv2.GaussianBlur(gray.astype(float).mean(2),(0,0),1.2)
noise_pool=hp[primary & (v>50)&(v<220)]
rng=np.random.default_rng(42); tex=np.zeros(alpha.shape,float); tex[emblem]=rng.choice(noise_pool,emblem.sum())*.7
val=np.clip(fg+tex,0,255).astype(np.uint8)
gray[emblem]=np.stack([val,val,val],2)[emblem]
# Masks represent team color regions independently. Draft reconstruction through the former emblem.
primary|=emblem&~stripes;secondary|=emblem&stripes
out=a.copy();out[:,:,:3]=gray;out[alpha==0]=0
assert np.array_equal(out[:,:,3],alpha)
layer=Image.fromarray(out); layer.save(ROOT/'TQ-A01-neutral-candidate.png')
for name,mask in [('team-primary',primary),('team-secondary',secondary),('emblem-removal',emblem)]:Image.fromarray(np.where(mask,alpha,0).astype(np.uint8)).save(ROOT/f'TQ-A01-neutral-{name}-draft.png')
base=Image.open(base_path).convert('RGBA').resize(im.size,Image.Resampling.LANCZOS); composed=Image.alpha_composite(base,layer); composed.save(ROOT/'TQ-A01-neutral-Pillow.png')
assert np.array_equal(np.asarray(composed)[alpha==0],np.asarray(base)[alpha==0]);assert not np.any(primary&secondary)
report={'status':'neutralization_exploratory_pending_artistic_review','source_layer_sha256':hashlib.sha256((ROOT/'TQ-A01-layer.png').read_bytes()).hexdigest(),'template_sha256':base_sha,'alpha_identical':True,'outside_support_changed':0,'primary_secondary_overlap':0,'removed_emblem_pixels':int(emblem.sum()),'limitations':['Local inpainting of painted emblems reconstructs texture approximately; visual review required.','Color masks are draft, not qualified.','No official V2 manifest or face compatibility test.']};(ROOT/'neutral-audit.json').write_text(json.dumps(report,indent=2));print(report)
