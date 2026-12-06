from pathlib import Path
import sys, hashlib, json
from PIL import Image,ImageDraw
import numpy as np, cv2
p=Path(__file__).parent
base_path=Path(sys.argv[1]) if len(sys.argv)>1 else next(p.parent.glob('*visage*lisse*.png'))
base_sha='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
assert hashlib.sha256(base_path.read_bytes()).hexdigest()==base_sha
a=np.array(Image.open(p/'TQ-A01-neutral-candidate.png').convert('RGBA')); orig=np.array(Image.open(p/'TQ-A01-layer.png').convert('RGBA')); alpha=orig[:,:,3].copy(); r,g,b=orig[:,:,:3].astype(float).transpose(2,0,1)
def poly(pts):
 m=Image.new('L',(512,512));ImageDraw.Draw(m).polygon(pts,fill=255);return np.array(m)>0
plate=poly([(8,411),(20,379),(40,358),(63,346),(80,346),(92,360),(104,394),(105,410),(78,431),(51,425),(27,419)])|poly([(98,342),(118,333),(132,328),(145,390),(119,407),(110,388)])|poly([(367,330),(389,335),(414,345),(405,372),(395,398),(374,391)])|poly([(424,349),(443,346),(464,355),(487,380),(501,414),(478,422),(451,435),(420,407),(407,391)])|poly([(174,409),(192,399),(222,394),(243,398),(269,398),(290,395),(320,403),(338,421),(351,452),(350,472),(333,489),(322,511),(189,511),(158,469)])
# Local gold residuals at the stripe ends, inside the painted fields rather than metal trim.
stripe_end=poly([(125,329),(136,325),(149,379),(141,392),(132,365)])|poly([(369,329),(386,333),(380,374),(369,386),(363,377)])|poly([(35,404),(47,391),(70,362),(87,350),(95,373),(103,397),(75,429),(63,427)])|poly([(425,366),(444,379),(463,401),(475,424),(452,439),(436,425),(411,394)])
yellow=(r>g*1.01)&(g>b*1.22)&(r>b*1.5)&(r>105)&(g>65)&(g/np.maximum(r,1)>.55)&(plate|stripe_end)&(alpha>0)
blue=(b>r*1.10)&(b>g*1.04)&(b-r>6)&plate&(alpha>0)
res=(yellow|blue)&(np.abs(a[:,:,0].astype(int)-a[:,:,2].astype(int))>12)
v=orig[:,:,:3].max(2).astype(float); val=np.where(yellow,v*.55+10,v*.80+12).clip(0,255).astype('uint8');a[:,:,:3][res]=np.stack([val,val,val],2)[res]
# Remove central emblem ghost. Fit shading using a local ring around the repaired field.
repair=poly([(190,419),(216,418),(240,412),(258,409),(277,416),(310,418),(330,419),(327,444),(316,463),(309,478),(305,494),(280,503),(278,511),(234,511),(230,504),(218,494),(220,479),(202,468),(192,444)])&(alpha>0)
lum=a[:,:,:3].astype(float).mean(2); border=cv2.dilate(repair.astype('uint8'),np.ones((9,9),np.uint8)).astype(bool)&~repair&plate&(alpha>0)
y,x=np.indices(alpha.shape); X=np.stack([np.ones(border.sum()),(x[border]-256)/100,(y[border]-460)/100,((x[border]-256)/100)**2],axis=1); coeff=np.linalg.lstsq(X,lum[border],rcond=None)[0]; smooth=coeff[0]+coeff[1]*(x-256)/100+coeff[2]*(y-460)/100+coeff[3]*((x-256)/100)**2
# Sample actual fine grain from the existing armor's neutralized painted pixels; no repeating tile.
hp=lum-cv2.GaussianBlur(lum,(0,0),1.2); pool=hp[plate&~cv2.dilate(repair.astype('uint8'),np.ones((11,11),np.uint8)).astype(bool)&(lum>65)&(lum<190)&(alpha==255)];pool=pool[np.abs(pool)<16];rng=np.random.default_rng(42); grain=rng.choice(pool,alpha.shape)
blend=cv2.GaussianBlur(repair.astype('float32'),(9,9),1.6); blend*=plate&(alpha>0); target=np.clip(smooth+grain*.85,0,255); out=a[:,:,:3].astype(float)*(1-blend[:,:,None])+target[:,:,None]*blend[:,:,None];a[:,:,:3]=np.rint(out).astype('uint8');a[alpha==0]=0
assert np.array_equal(a[:,:,3],alpha)
im=Image.fromarray(a);im.save(p/'TQ-A01-neutral-R01-layer.png');base=Image.open(base_path).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS); composed=Image.alpha_composite(base,im); composed.save(p/'TQ-A01-neutral-R01-Pillow.png'); assert np.array_equal(np.array(composed)[alpha==0],np.array(base)[alpha==0]);assert hashlib.sha256(base_path.read_bytes()).hexdigest()==base_sha
# Preserve original draft segmentation; extend only residual paint masks, do not claim semantic qualification.
primary=np.array(Image.open(p/'TQ-A01-neutral-team-primary-draft.png'))>0; secondary=np.array(Image.open(p/'TQ-A01-neutral-team-secondary-draft.png'))>0
secondary|=res&yellow&~primary;primary|=res&blue&~secondary
assert not np.any(primary&secondary)
for name,mask in [('team-primary',primary),('team-secondary',secondary)]:Image.fromarray(np.where(mask,alpha,0).astype('uint8')).save(p/f'TQ-A01-neutral-R01-{name}-draft.png')
report={'status':'exploratory_candidate_pending_artistic_review','template_sha256':base_sha,'alpha_identical_to_validated_layer':True,'outside_support_pixels':int((alpha==0).sum()),'outside_support_changed':0,'mask_overlap':0,'sha256':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in p.glob('TQ-A01-neutral-R01-*.png')},'limitations':['Local texture reconstruction on former emblems, not exact recovery of original hidden pixels.','Draft color masks; no nominal V2 run, native-resolution neutralization or facial compatibility certification.','Residual warm hardware patina retained intentionally.']};(p/'neutral-R01-audit.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
