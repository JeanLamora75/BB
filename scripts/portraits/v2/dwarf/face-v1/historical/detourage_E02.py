from PIL import Image, ImageDraw, ImageFilter
import numpy as np, pathlib, hashlib, zipfile, json
p=pathlib.Path('/mnt/data'); out=p/'reprise_E02';out.mkdir(exist_ok=True)
with zipfile.ZipFile(p/'nains_selection_morphologique.zip') as z:
    import io
    src=Image.open(io.BytesIO(z.read('fragments/E02_A02.png'))).convert('RGB')
base=Image.open(p/'nain_musclé_sans_visage_en_gros_plan.png').convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
# Hand traced support around both orbital cavities; excludes brow and central nose.
polys=[[(8,15),(15,10),(25,7),(34,8),(43,10),(51,11),(56,15),(56,21),(51,27),(44,32),(32,34),(20,30),(12,25),(7,21)],[(74,15),(78,11),(87,10),(96,8),(104,7),(115,10),(123,15),(124,21),(119,26),(110,30),(100,33),(89,31),(80,27),(74,22)]]
m=Image.new('L',src.size);d=ImageDraw.Draw(m)
for poly in polys:d.polygon(poly,fill=255)
m=m.filter(ImageFilter.GaussianBlur(2.0))
# Preserve actual eye and lid pixels; suppress brow remnant by limiting upper support.
a=np.asarray(m).copy(); a[:7]=0; a[7:10]=(a[7:10]*np.array([.3,.65,.9])[:,None]).astype('uint8'); m=Image.fromarray(a)
rgba=src.convert('RGBA');rgba.putalpha(m);rgba=rgba.resize((148,44),Image.Resampling.LANCZOS)
layer=Image.new('RGBA',(512,512));layer.paste(rgba,(182,207)); arr=np.array(layer);arr[arr[:,:,3]==0,:3]=0;layer=Image.fromarray(arr);layer.save(out/'E02-layer.png');layer.getchannel('A').save(out/'E02-support-alpha.png'); comp=Image.alpha_composite(base,layer);comp.save(out/'E02-assemblage.png');base.save(out/'base-512.png');src.save(out/'source-E02_A02.png')
assert np.array_equal(np.array(base)[arr[:,:,3]==0],np.array(comp)[arr[:,:,3]==0])
board=Image.new('RGB',(1536,550),'#eeeeee'); draw=ImageDraw.Draw(board)
for i,(im,label) in enumerate([(base,'Gabarit original (512 px)'),(layer,'E02 - calque candidat'),(comp,'Composition Pillow')]):
    bg=Image.new('RGBA',(512,512),'#d0d0d0');bg.alpha_composite(im);board.paste(bg.convert('RGB'),(i*512,38));draw.text((i*512+12,12),label,fill='black')
board.save(p/'E02_controle_reprise.png')
print('alpha bbox',layer.getbbox(),'outside unchanged',True)
