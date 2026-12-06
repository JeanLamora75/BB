from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, hashlib, shutil, zipfile,json
p=Path('/mnt/data');old=p/'nains_coiffures_reprise';prev=p/'nains_coiffures_nettoyage';out=p/'H04_H10_revision';out.mkdir(exist_ok=True)
root=p/'BB_Nains_males_face_23';r=json.loads((root/'scripts/portraits/v2/dwarf/face-v1/face-v1.json').read_text());face=Image.open(root/r['canvas']).convert('RGBA');e,n,b,s='E02 N01 B01 S01'.split()
for k in r['orders'][e+'/'+n]:face.alpha_composite(Image.open(root/r['assets'][e if k=='E' else n]['layer']).convert('RGBA'))
for i,dy in [(b,r['mouth_offsets'][n+'/'+b]),(s,r['brow_offsets'][e+'/'+s])]:face.alpha_composite(Image.open(root/r['assets'][i]['layer']).convert('RGBA'),dest=(0,dy))
assert hashlib.sha256(face.tobytes()).hexdigest()==next(x for x in r['records'] if x['ids']==[e,n,b,s])['after']
src=Image.open(p/'Planche de portraits de nains fantastiques(2).png').convert('RGB');cell=src.crop((int(src.width*.8),0,src.width,int(src.height/3)));w,h=cell.size
# Coordinates traced on 640 px inspection view, transformed back to original pixels.
poly=[(213,228),(211,214),(212,197),(216,182),(222,169),(232,152),(240,142),(242,127),(250,112),(262,100),(274,94),(267,86),(265,76),(266,63),(273,51),(281,40),(291,34),(301,29),(311,21),(326,18),(335,23),(346,23),(356,32),(366,39),(374,50),(379,62),(379,76),(373,89),(369,95),(382,104),(392,117),(397,133),(405,144),(415,159),(423,177),(431,197),(435,214),(435,227),(429,221),(424,208),(419,194),(414,180),(408,167),(400,153),(393,143),(384,136),(372,135),(359,138),(346,144),(337,148),(326,155),(316,145),(305,140),(293,137),(279,135),(267,136),(257,141),(249,153),(244,166),(236,179),(230,194),(224,209),(219,224)]
mask=Image.new('L',cell.size);ImageDraw.Draw(mask).polygon([(round(x*w/640),round(y*h/640)) for x,y in poly],fill=255);box=mask.getbbox();cut=cell.crop(box).convert('RGBA');cut.putalpha(mask.crop(box));cut.save(out/'H04-extraction.png');cell.save(out/'H04-source.png');scale=1.48; hair=cut.resize((round(cut.width*scale),round(cut.height*scale)),Image.Resampling.LANCZOS);layer=Image.new('RGBA',(512,512));x=round(256+(box[0]-324*w/640)*scale);y=round(217+(box[1]-230*h/640)*scale);layer.alpha_composite(hair,(x,y));layer.save(out/'H04-layer.png');layer.getchannel('A').save(out/'H04-support-alpha.png');Image.alpha_composite(face,layer).save(out/'H04-assemblage.png')
for suffix in ['source','extraction','layer','support-alpha','assemblage']:shutil.copyfile(old/f'H10-{suffix}.png',out/f'H10-{suffix}.png')
for id in ['H04','H10']:
 l=Image.open(out/f'{id}-layer.png').convert('RGBA');c=Image.open(out/f'{id}-assemblage.png').convert('RGBA');assert np.array_equal(np.array(c),np.array(Image.alpha_composite(face,l)));assert np.array_equal(np.array(c)[np.array(l.getchannel('A'))==0],np.array(face)[np.array(l.getchannel('A'))==0])
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',19); board=Image.new('RGB',(960,760),'#f0ece8');d=ImageDraw.Draw(board)
for i,(id,folders,labels) in enumerate([('H04',[None,prev,out],['A05 — source','H04 — passe 2','H04 — reprise']),('H10',[old,prev,out],['H10 — initial','H10 — passe 2','H10 — restauré'])]):
 for j,(folder,label) in enumerate(zip(folders,labels)):
  im=cell if folder is None else Image.open(folder/f'{id}-assemblage.png').crop((76,0,436,360));im=im.convert('RGB');im.thumbnail((310,330));x=j*320;y=i*380;d.text((x+8,y+7),label,font=font,fill='black');board.paste(im,(x+(320-im.width)//2,y+38))
board.save(p/'H04_H10_comparatif.png');(out/'inventaire.json').write_text(json.dumps({f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in out.glob('*.png')},indent=2));
with zipfile.ZipFile(p/'H04_H10_revision.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in out.iterdir():z.write(f,f.name)
 for f in [p/'reprise_H04_H10.py',p/'H04_H10_comparatif.png']:z.write(f,f.name)
 assert z.testzip() is None
print('H10 identical', (old/'H10-layer.png').read_bytes()==(out/'H10-layer.png').read_bytes())
