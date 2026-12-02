from PIL import Image, ImageFilter
import numpy as np, cv2, glob
from pathlib import Path
root=Path('/mnt/data')
base=Image.open(glob.glob('/mnt/data/Homme muscl*')[0]).convert('RGBA')
src=Image.open(glob.glob('/mnt/data/Mannequin*')[0]).convert('RGBA')
assert base.size==src.size==(1254,1254)
a=np.array(src).astype(np.float32)
H,W=a.shape[:2]
# Zone étroite de pilosité, relevée sur la référence validée.
poly=np.array([[476,609],[516,639],[542,649],[554,622],[615,625],[670,618],[709,636],[729,648],[751,628],[788,599],[791,704],[770,731],[737,751],[692,764],[632,774],[567,766],[509,750],[475,726],[458,683]],dtype=np.int32)
roi=np.zeros((H,W),np.uint8)
cv2.fillPoly(roi,[poly],255)
# Sépare les poils sombres des aplats de peau orange, sans recréer de traits.
R,G,B=a[:,:,0],a[:,:,1],a[:,:,2]
# Contraste par rapport à la peau orangée, principalement sur les traits encrés
ink=np.clip((145-R)/110,0,1)*0.84 + np.clip((90-G)/85,0,1)*0.16
ink=np.clip((ink-0.12)/0.70,0,1)
# Valeur alpha des traits; bord lissé à l'échelle de la toile originale.
alpha=np.uint8(np.clip(ink*roi,0,1)*255)
# Supprime les traits du contour externe et toute autre composante sans rapport.
rgba=np.zeros((H,W,4),np.uint8)
rgba[:,:,:3]=np.uint8(a[:,:,:3]); rgba[:,:,3]=alpha
layer=Image.fromarray(rgba,'RGBA').resize((512,512),Image.Resampling.LANCZOS)
layer.save(root/'BB_beard_short_01_512.png')
preview=base.resize((512,512),Image.Resampling.LANCZOS)
preview.alpha_composite(layer)
preview.save(root/'BB_beard_short_01_assembly.png')
print('layer',layer.size,'alpha bbox',layer.getchannel('A').getbbox())
