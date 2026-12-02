from PIL import Image,ImageDraw
import numpy as np, cv2, hashlib,json
from pathlib import Path
P=Path('/mnt/data'); O=P/'C12_v6'; src=Image.open(P/'a_clean_comic_style_illustration_on_a_transparent.png').convert('RGB'); a=np.array(src); h,w=a.shape[:2]; print(w,h)
# conservative manually traced boundary, with GrabCut refinement around perimeter only
poly=np.array([(258,340),(265,290),(285,235),(320,180),(370,130),(430,88),(490,55),(550,30),(610,18),(665,20),(730,35),(800,60),(865,105),(920,165),(955,225),(980,300),(984,350),(970,390),(946,418),(932,414),(929,365),(900,345),(856,330),(810,320),(760,319),(710,318),(665,319),(620,324),(575,318),(530,319),(480,320),(430,327),(390,338),(350,350),(318,365),(310,418),(288,400),(268,371)],np.int32)
m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[poly],255); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)); inner=cv2.erode(m,k); outer=cv2.dilate(m,k); mask=np.full((h,w),cv2.GC_BGD,np.uint8);mask[outer>0]=cv2.GC_PR_BGD;mask[m>0]=cv2.GC_PR_FGD;mask[inner>0]=cv2.GC_FGD;cv2.grabCut(a,mask,None,np.zeros((1,65),np.float64),np.zeros((1,65),np.float64),4,cv2.GC_INIT_WITH_MASK); alpha=np.where((mask==1)|(mask==3),255,0).astype('uint8'); # preserve internal highlights
from scipy.ndimage import binary_fill_holes
alpha=(binary_fill_holes(alpha>0)*255).astype('uint8'); native=Image.fromarray(np.dstack((a,alpha)));native.save(O/'extraction.png'); crop=native.crop(native.getbbox()); print(crop.size)
basepath=P/'C07_assembly/human-male-base-original.png'; sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest(); before=sha(basepath);base=Image.open(basepath).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
paths=P/'BB_CI_2/inputs/assets/portraits/species/human/male/parts'; combos=[('S01','E01','N01','B03'),('S03','E04','N05','B10'),('S06','E03','N09','B08')]; faces=[]; masks=[]
for combo in combos:
 f=base.copy(); mask=np.zeros((512,512),bool)
 for id,folder in zip(combo,['eyebrows','eyes','noses','mouths']):
  p=P/'B03_reduced/B03-layer.png' if id=='B03' else paths/folder/(id+'-layer.png'); im=Image.open(p).convert('RGBA'); f.alpha_composite(im);mask|=np.array(im)[:,:,3]>0
 faces.append(f);masks.append(mask)
ear=np.array(Image.open(P/'C08_v3/ear-mask.png').convert('L'))>0
# width 152 and top 112 gives fringe around 177, dense cap above crown
layer=Image.new('RGBA',(512,512)); tw=152; patch=crop.resize((tw,round(crop.height*tw/crop.width)),Image.Resampling.LANCZOS);layer.alpha_composite(patch,((512-tw)//2,112)); ar=np.array(layer); ar[:,:,3][ear|np.logical_or.reduce(masks)]=0; layer=Image.fromarray(ar);layer.save(O/'C12-v6-layer.png');layer.getchannel('A').save(O/'C12-v6-alpha-mask.png'); audit=[]
for i,f in enumerate(faces,1):
 c=f.copy();c.alpha_composite(layer);c.save(O/f'portrait-{i}.png');diff=np.any(np.array(c)!=np.array(f),axis=2);audit.append({'outside':int((diff&(ar[:,:,3]==0)).sum()),'ear':int((diff&ear).sum())})
comp=Image.new('RGB',(1024,512));comp.paste(Image.open(P/'C12_v5/portrait-1.png').convert('RGB'),(0,0));comp.paste(Image.open(O/'portrait-1.png').convert('RGB'),(512,0));comp.save(O/'comparison.png');(O/'audit.json').write_text(json.dumps({'base_before':before,'base_after':sha(basepath),'checks':audit,'width':tw,'top':112,'skin_exclusion':'visual only, not certified'},indent=2)); print(audit)
