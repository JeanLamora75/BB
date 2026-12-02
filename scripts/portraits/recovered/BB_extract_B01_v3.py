from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import hashlib
import numpy as np
import sys
root=Path('/mnt/data')
base_path=Path(sys.argv[1]) if len(sys.argv)>1 else root/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'
source_path=Path(sys.argv[2]) if len(sys.argv)>2 else root/'a_detailed_comic_style_illustration_close_up_bust.png'
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
before=sha(base_path)
assert before=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(base_path).convert('RGBA'); source=Image.open(source_path).convert('RGBA')
assert base.size==(1254,1254)
# Hand-traced outline on 4x inspection crop. Only the lips and corner ink are retained.
pts=[(105,245),(123,224),(160,220),(190,210),(240,179),(292,151),(345,118),(394,96),(431,94),(466,103),(509,112),(549,102),(589,90),(622,96),(675,115),(723,139),(779,168),(831,200),(864,218),(882,216),(905,228),(908,254),(886,252),(866,243),(844,252),(803,278),(754,302),(704,320),(649,335),(601,344),(551,345),(507,343),(456,344),(405,342),(353,330),(300,315),(253,294),(209,270),(172,253),(151,255),(125,268),(110,268)]
mask=Image.new('L',(1000,480)); ImageDraw.Draw(mask).polygon(pts,fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(5)).resize((250,120),Image.Resampling.LANCZOS)
patch=source.crop((500,595,750,715)); patch.putalpha(mask)
# Rescale the artistic component alone, uniformly. The mouth center is chosen to match prior mouth anchor.
patch=patch.resize((163,78),Image.Resampling.LANCZOS)
layer=Image.new('RGBA',base.size); layer.alpha_composite(patch,(544,638))
# Exact output from Pillow, not a generative rendering.
for suffix,b,l in [('native',base,layer),('512',base.resize((512,512),Image.Resampling.LANCZOS),layer.resize((512,512),Image.Resampling.LANCZOS))]:
    final=Image.alpha_composite(b,l)
    arr=np.array(l); outside=arr[:,:,3]==0
    assert np.array_equal(np.array(b)[outside],np.array(final)[outside])
    print(suffix,'outside',outside.sum(),'identical; alpha support',(~outside).sum())
    l.save(root/f'BB_B01_v3_layer_{suffix}.png'); final.save(root/f'BB_B01_v3_assembly_{suffix}.png')
assert sha(base_path)==before
print('base sha256',before)
# compatibility preview: previous stubble is a candidate, not an homologated component
b=base.resize((512,512),Image.Resampling.LANCZOS); s=Image.open(root/'BB_stubble_512.png').convert('RGBA'); m=Image.open(root/'BB_B01_v3_layer_512.png').convert('RGBA'); final=Image.alpha_composite(Image.alpha_composite(b,s),m)
outside=(np.array(s)[:,:,3]==0)&(np.array(m)[:,:,3]==0)
assert np.array_equal(np.array(b)[outside],np.array(final)[outside]); print('stubble preview outside',outside.sum(),'identical')
final.save(root/'BB_B01_v3_stubble_preview.png')
