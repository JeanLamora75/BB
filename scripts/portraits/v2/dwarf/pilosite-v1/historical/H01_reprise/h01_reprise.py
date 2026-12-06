from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np, hashlib,json,zipfile
p=Path('/mnt/data'); out=p/'H01_reprise';out.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
root=p/'BB_Nains_males_face_23'; r=json.loads((root/'scripts/portraits/v2/dwarf/face-v1/face-v1.json').read_text());base=Image.open(root/r['canvas']).convert('RGBA');assert sha((root/r['canvas']).read_bytes())==r['canvas_sha256']
# Use original source crop; manually trace the complete short hair silhouette.
src=Image.open(p/'Planche de portraits de nains fantastiques(2).png').convert('RGB'); crop=src.crop((320,0,640,180));crop.save(out/'H01-source.png')
poly=[(350,211),(353,191),(365,178),(359,173),(379,161),(372,154),(395,151),(395,142),(413,144),(421,133),(440,137),(453,127),(472,130),(484,120),(496,127),(505,114),(515,126),(529,119),(537,130),(550,121),(558,131),(574,131),(581,140),(594,135),(605,146),(619,147),(619,157),(635,161),(631,173),(646,180),(641,190),(654,204),(653,223),(640,215),(627,209),(610,205),(595,210),(577,207),(565,215),(548,211),(536,220),(522,218),(508,229),(493,222),(480,222),(465,211),(451,217),(438,207),(422,213),(408,205),(392,211),(378,218),(363,226),(352,229)]
mask=Image.new('L',(960,540));ImageDraw.Draw(mask).polygon(poly,fill=255);mask=mask.resize(crop.size,Image.Resampling.LANCZOS);hair=crop.convert('RGBA');hair.putalpha(mask);hair=hair.crop(mask.getbbox());hair.save(out/'H01-extraction.png')
# Uniform scaling, no warping. Position determined against scalp outline.
scale=1.58; resized=hair.resize(tuple(round(x*scale) for x in hair.size),Image.Resampling.LANCZOS); layer=Image.new('RGBA',(512,512));layer.alpha_composite(resized,((512-resized.width)//2,123));layer.save(out/'H01-layer.png');layer.getchannel('A').save(out/'H01-support-alpha.png')
ids=['E02','N01','B01','S01'];e,n,b,s=ids;face=base.copy()
for i in r['assets'].values():assert sha((root/i['layer']).read_bytes())==i['sha256'] if 'sha256' in i else True
for k in r['orders'][e+'/'+n]:face.alpha_composite(Image.open(root/r['assets'][e if k=='E' else n]['layer']).convert('RGBA'))
for i,dy in [(b,r['mouth_offsets'][n+'/'+b]),(s,r['brow_offsets'][e+'/'+s])]:face.alpha_composite(Image.open(root/r['assets'][i]['layer']).convert('RGBA'),dest=(0,dy))
row=next(x for x in r['records'] if x['ids']==ids);assert sha(face.tobytes())==row['after']; comp=Image.alpha_composite(face,layer);comp.save(out/'H01-assemblage.png');a=np.array(layer.getchannel('A'));assert np.array_equal(np.array(comp)[a==0],np.array(face)[a==0]);
old=Image.open(p/'H01_candidat/H01-assemblage.png').convert('RGB');font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20); board=Image.new('RGB',(960,470),'#eeeae6');d=ImageDraw.Draw(board)
source=src.crop((390,20,575,205)); panels=[(source,'Source A02'),(old.crop((150,100,362,340)),'Ancien H01'),(comp.crop((150,100,362,340)),'H01 repris')]
for j,(im,label) in enumerate(panels):
 d.text((j*320+12,12),label,font=font,fill='black'); im=im.convert('RGB');im.thumbnail((308,392)); # upscale for matched display
 im=im.resize((round(im.width*min(308/im.width,392/im.height)),round(im.height*min(308/im.width,392/im.height))),Image.Resampling.LANCZOS);board.paste(im,(j*320+(320-im.width)//2,48))
board.save(p/'H01_reprise_comparatif.png'); print(layer.getbbox(),hair.size, resized.size)
