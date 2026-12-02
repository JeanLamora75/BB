from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, hashlib
p=Path(__file__).parent
basepath=next(p.glob('Homme musclé*'))
source=p/'mannequin_musclé_chauve_en_portrait_détaillé.png'
mouthsource=next(p.glob('Mannequin anatomique*'))
hash0=hashlib.sha256(basepath.read_bytes()).hexdigest()
base=Image.open(basepath).convert('RGBA'); sz=base.size
A=np.asarray(base.convert('RGB'),dtype=float)
B=np.asarray(Image.open(source).convert('RGB'),dtype=float)
def ink_layer(src, polygon, threshold, subtract=None):
    g=np.asarray(Image.fromarray(src.astype('uint8')).convert('L'),dtype=float)
    smooth=np.asarray(Image.fromarray(g.astype('uint8')).filter(ImageFilter.GaussianBlur(3)),dtype=float)
    detail=np.maximum(0,smooth-g)
    if subtract is not None:
        ag=np.asarray(Image.fromarray(subtract.astype('uint8')).convert('L'),dtype=float)
        asm=np.asarray(Image.fromarray(ag.astype('uint8')).filter(ImageFilter.GaussianBlur(3)),dtype=float)
        detail=np.maximum(0,detail-np.maximum(0,asm-ag)*0.8)
    m=Image.new('L',sz); ImageDraw.Draw(m).polygon(polygon,fill=255)
    mask=np.asarray(m)/255
    alpha=np.clip((detail-threshold)/95,0,0.93)*mask
    a=np.zeros((sz[1],sz[0],4),dtype='uint8');a[:,:,:3]=[49,24,13];a[:,:,3]=(alpha*255).astype('uint8')
    return Image.fromarray(a,'RGBA').resize((512,512),Image.Resampling.LANCZOS)
beard=ink_layer(B,[(480,595),(505,630),(550,653),(575,645),(610,635),(650,635),(685,648),(720,654),(753,627),(775,595),(773,682),(760,710),(725,735),(680,754),(645,764),(600,763),(563,750),(518,722),(490,696)],3,A)
# Neutral closed mouth: extract only ink from previous short-beard reference, not the skin or moustache.
C=np.asarray(Image.open(mouthsource).convert('RGB'),dtype=float)
# narrow mouth line in reference, with a small margin below it
mouth=ink_layer(C,[(552,674),(570,665),(600,661),(628,660),(654,663),(680,670),(699,678),(680,677),(651,672),(625,670),(600,671),(573,675),(552,680)],2)
base512=base.resize((512,512),Image.Resampling.LANCZOS)
final=Image.alpha_composite(Image.alpha_composite(base512,beard),mouth)
for name,im in [('BB_stubble_512',beard),('BB_mouth_test_512',mouth),('BB_stubble_mouth_assembly',final)]:im.save(p/(name+'.png'))
mask=(np.asarray(beard)[:,:,3]>0)|(np.asarray(mouth)[:,:,3]>0)
assert np.array_equal(np.asarray(final)[~mask],np.asarray(base512)[~mask])
assert hash0==hashlib.sha256(basepath.read_bytes()).hexdigest()
print('SHA256',hash0,'outside pixels',int((~mask).sum()),'changed',int(np.any(np.asarray(final)!=np.asarray(base512),axis=2).sum()),'beard alpha',beard.getbbox(),'mouth alpha',mouth.getbbox())
