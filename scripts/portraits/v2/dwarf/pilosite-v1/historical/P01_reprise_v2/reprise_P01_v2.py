from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageFont
import hashlib,json,zipfile,numpy as np
R=Path('/mnt/data/BB_Nains_males_face_23'); D=json.loads((R/'scripts/portraits/v2/dwarf/face-v1/face-v1.json').read_text()); out=Path('/mnt/data/P01_reprise_v2');out.mkdir(exist_ok=True)
source=Path('/mnt/data/Planche de portraits de nains fantastiques(3).png'); src=Image.open(source).convert('RGBA').crop((0,0,323,323));src.save(out/'P01-source.png')
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
def load(p,h):
 p=R/p;assert sha(p)==h;return Image.open(p).convert('RGBA')
base=load(D['canvas'],D['canvas_sha256']); layers={i:load(a['layer'],a['sha256']) for i,a in D['assets'].items()}; assert len(layers)==23
# Trace original A01 silhouette, preserving tips, cuffs and internal gaps.
poly=[(112,139),(117,145),(121,148),(128,147),(136,143),(144,139),(150,139),(157,144),(165,146),(174,146),(183,143),(187,139),(195,142),(203,146),(211,148),(218,145),(223,139),(225,145),(227,151),(233,155),(230,158),(238,165),(235,169),(240,176),(241,184),(239,195),(237,203),(231,209),(226,215),(225,225),(225,235),(222,245),(219,251),(221,256),(221,276),(219,280),(221,287),(225,294),(222,298),(221,305),(215,312),(208,317),(202,313),(196,307),(191,299),(190,291),(191,282),(188,277),(188,260),(191,253),(188,246),(186,237),(183,228),(178,221),(173,215),(168,211),(162,215),(157,221),(151,228),(149,237),(147,246),(144,252),(145,258),(145,276),(142,282),(145,289),(145,297),(141,306),(136,312),(130,317),(124,312),(118,305),(114,299),(113,291),(111,287),(114,281),(111,277),(112,259),(115,254),(111,249),(111,240),(109,233),(109,222),(107,214),(100,207),(97,199),(94,189),(93,180),(96,172),(93,169),(99,162),(95,161),(104,155),(101,153),(109,147)]
mask=Image.new('L',src.size);d=ImageDraw.Draw(mask);d.polygon(poly,fill=255)
# Remove only the skin/lip opening, retaining the moustache's lower silhouette.
d.polygon([(153,163),(159,161),(166,160),(173,160),(181,162),(186,165),(184,170),(177,170),(170,168),(162,169),(156,170),(151,168)],fill=0)
mask=mask.filter(ImageFilter.GaussianBlur(.52));src.putalpha(mask);src.save(out/'P01-extraction.png')
scale=1.36; offset=(28,78)
def place(im,mode):
 im=im.resize(tuple(round(v*scale) for v in im.size),Image.Resampling.LANCZOS);canvas=Image.new(mode,(512,512));canvas.paste(im,offset);return canvas
layer=place(src,'RGBA');layer.save(out/'P01-layer.png');alpha=layer.getchannel('A');alpha.save(out/'P01-support-alpha.png')
metal=Image.new('L',src.size);d=ImageDraw.Draw(metal);d.polygon([(115,255),(123,253),(137,253),(143,256),(144,278),(139,281),(115,280),(112,277)],fill=255);d.polygon([(191,256),(199,253),(212,253),(219,256),(220,278),(215,281),(191,280),(188,277)],fill=255)
m=np.asarray(place(metal,'L'));a=np.asarray(alpha);mm=np.minimum(m,a);Image.fromarray(mm).save(out/'P01-metal-candidate.png');Image.fromarray(a-mm).save(out/'P01-recolor-candidate.png')
e,n,b,s='E02','N01','B01','S01';face=base.copy()
for k in D['orders'][e+'/'+n]:face.alpha_composite(layers[e if k=='E' else n])
for i,dy in [(b,D['mouth_offsets'][n+'/'+b]),(s,D['brow_offsets'][e+'/'+s])]:face.alpha_composite(layers[i],(0,dy))
row=next(r for r in D['records'] if r['ids']==[e,n,b,s]);assert hashlib.sha256(face.tobytes()).hexdigest()==row['after'];face.save(out/'face-temoin.png');comp=Image.alpha_composite(face,layer);comp.save(out/'P01-assemblage.png');assert np.array_equal(np.asarray(face)[a==0],np.asarray(comp)[a==0]);print('23 SHA verified; reference face matches; alpha outside unchanged',alpha.getbbox())
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20);sheet=Image.new('RGB',(1536,565),'#eeeae6');draw=ImageDraw.Draw(sheet)
for i,(label,img) in enumerate([('A01 — source originale',Image.open(out/'P01-source.png')),('Ancien assemblage Pillow',Image.open('/mnt/data/P01_candidat/P01-assemblage.png')),('Nouveau montage Pillow',comp)]):
 draw.text((i*512+12,12),label,font=font,fill='#242424'); bg=Image.new('RGBA',(512,512),'#dedbd8');img=img.convert('RGBA');
 if i==0: img=img.resize((439,439),Image.Resampling.LANCZOS)
 bg.alpha_composite(img,((512-img.width)//2,(512-img.height)//2));sheet.paste(bg.convert('RGB'),(i*512,45))
sheet.save('/mnt/data/P01_reprise_v2_comparatif.png');(out/'inventaire.json').write_text(json.dumps({'source_sha256':sha(source),'source_crop':[0,0,323,323],'scale':scale,'offset':offset,'face':[e,n,b,s],'status':'candidate','files':{p.name:sha(p) for p in out.glob('*.png')}},indent=2));
with zipfile.ZipFile('/mnt/data/P01_reprise_v2.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in out.iterdir():z.write(p,p.name)
 z.write(__file__,'reprise_P01_v2.py');z.write('/mnt/data/P01_reprise_v2_comparatif.png','comparatif.png')
