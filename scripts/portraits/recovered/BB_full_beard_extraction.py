from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import hashlib,numpy as np
D=Path(__file__).parent
p=next(D.glob('Homme musclé au visage lisse*.png')); s=next(D.glob('Homme musclé chauve à barbe imposante*.png'))
hash0=hashlib.sha256(p.read_bytes()).hexdigest()
base=Image.open(p).convert('RGBA'); src=Image.open(s).convert('RGBA').crop((390,390,860,830))
# Manual silhouette tracing in source crop coordinates; no procedural hair drawing.
poly=[(37,13),(45,32),(48,57),(57,82),(70,112),(84,144),(103,174),(118,165),(140,148),(165,137),(190,127),(215,124),(234,130),(246,125),(268,128),(291,136),(315,148),(337,165),(352,176),(366,155),(381,126),(395,95),(411,56),(426,13),(435,36),(435,83),(438,122),(436,148),(442,178),(443,209),(439,238),(432,267),(419,291),(403,315),(382,336),(359,355),(334,375),(308,390),(281,401),(255,413),(236,416),(216,410),(190,403),(162,391),(138,379),(112,361),(90,343),(70,324),(53,303),(40,279),(31,252),(26,220),(26,191),(31,159),(36,129),(34,100),(32,64)]
hole=[(155,214),(170,201),(188,192),(210,187),(234,185),(253,187),(274,192),(295,200),(311,213),(315,226),(302,236),(286,243),(273,237),(260,224),(246,224),(230,224),(216,226),(204,237),(193,244),(179,237),(164,230)]
m=Image.new('L',src.size); d=ImageDraw.Draw(m);d.polygon(poly,fill=255);d.polygon(hole,fill=0)
# Remove skin/background near traced boundaries using source chroma/luminance, preserving interior texture.
a=np.asarray(src).astype(float); r,g,b=a[:,:,:3].transpose(2,0,1)
inner=np.asarray(m.filter(ImageFilter.MinFilter(9)))>0
outer=np.asarray(m.filter(ImageFilter.MaxFilter(7)))>0
# Edge hair is dark and warm; exclude orange skin and neutral backdrop.
edge=np.clip((185-r)/65,0,1)*np.clip((r-b-5)/16,0,1)
alpha=np.where(inner,255,np.where(outer,edge*255,0)).astype('uint8')
# Exclude bright exposed skin even within the mask, while retaining warm highlights on hair.
alpha[(r>225)&(g>115)&(b>45)]=0
src.putalpha(Image.fromarray(alpha)); src.save(D/'BB_beard_full_native_crop.png')
# Uniform scaling only; target mouth center approximately (627,670).
scale=.77; part=src.resize((round(src.width*scale),round(src.height*scale)),Image.Resampling.LANCZOS)
layer=Image.new('RGBA',base.size); layer.paste(part,(445,505)); layer.save(D/'BB_beard_full_native_layer.png')
preview=Image.alpha_composite(base,layer);preview.save(D/'BB_beard_full_native_assembly.png')
base512=base.resize((512,512),Image.Resampling.LANCZOS); layer512=layer.resize((512,512),Image.Resampling.LANCZOS); out=Image.alpha_composite(base512,layer512)
layer512.save(D/'BB_beard_full_v2_512.png');out.save(D/'BB_beard_full_v2_assembly.png')
for b,l,o in [(base,layer,preview),(base512,layer512,out)]:
 mask=np.asarray(l)[:,:,3]==0; assert np.array_equal(np.asarray(b)[mask],np.asarray(o)[mask]); print(b.size,'pixels outside alpha:',mask.sum(),'unchanged')
assert hashlib.sha256(p.read_bytes()).hexdigest()==hash0
print('SHA256',hash0,'layer',layer512.mode,layer512.size)
