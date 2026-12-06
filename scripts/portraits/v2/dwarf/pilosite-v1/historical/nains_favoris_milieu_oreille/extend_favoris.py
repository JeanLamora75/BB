from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,zipfile,hashlib,json
r=Path(__file__).parent; p=r/'beard_030509_v2'; o=r/'favoris_milieu_oreille';o.mkdir(exist_ok=True)
face=Image.open(p/'face-temoin.png').convert('RGBA'); ear=Image.open(p/'ear-protection.png').convert('L'); e=np.array(ear)>0
Y,X=np.mgrid[:512,:512]; records={}
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
sheet=Image.new('RGB',(1120,3*410),'#eeeae6');d=ImageDraw.Draw(sheet)
for i,id in enumerate(['P03','P05','P09']):
 old=Image.open(p/f'{id}-layer.png').convert('RGBA'); A=np.array(old); patch=np.zeros_like(A)
 for side in [0,1]:
  # trace from inner ear midpoint down to existing beard; use each side's own texture
  xx=X if side==0 else 512-X
  mask=Image.new('L',(512,512)); dr=ImageDraw.Draw(mask)
  points=[(181,249),(184,246),(187,249),(189,254),(191,252),(193,259),(196,263),(197,267),(201,271),(202,278),(206,286),(199,292),(184,289),(181,280),(180,268),(180,257)]
  if side: points=[(512-x,y) for x,y in points]
  dr.polygon(points,fill=255); m=np.array(mask.filter(ImageFilter.GaussianBlur(.65))).astype(float)/255
  # pull texture upward from existing beard using a smooth vertical mapping, keeping the lower junction in place
  sy=np.clip(np.rint(283+(Y-249)*.35),0,511).astype(int); sx=np.clip(np.rint((xx-181)*.8+182),0,511).astype(int); sx=512-sx if side else sx; sx=np.clip(sx,0,511)
  tex=A[sy,sx,:3].copy(); sample=A[sy,sx,3]; valid=(A[:,:,3]>240)&(Y>=290)&(Y<=310)&(xx>=183)&(xx<=204)
  fallback=np.median(A[valid,:3],axis=0) if valid.any() else np.array([115,65,30]); tex[sample<150]=fallback.astype('uint8')
  # taper texture at bottom; keep existing layer visible beneath extension
  m*=np.clip((292-Y)/9,0,1);m[e]=0
  sel=m>0; patch[sel,:3]=tex[sel];patch[sel,3]=np.rint(m[sel]*255).astype('uint8')
 layer=Image.alpha_composite(old,Image.fromarray(patch)); B=np.array(layer); B[e,3]=0; layer=Image.fromarray(B); comp=Image.alpha_composite(face,layer); before=Image.alpha_composite(face,old)
 assert np.array_equal(B[(patch[:,:,3]==0)&~e],A[(patch[:,:,3]==0)&~e]);assert np.array_equal(np.array(comp)[e],np.array(face)[e]);metal=np.minimum(np.array(Image.open(p/f'{id}-metal-candidate.png').convert('L')),B[:,:,3]);
 for name,im in [('layer',layer),('support-alpha',layer.getchannel('A')),('metal-candidate',Image.fromarray(metal)),('recolor-candidate',Image.fromarray(B[:,:,3]-metal)),('assemblage',comp),('layer-avant',old)]: im.save(o/f'{id}-{name}.png')
 for j,(label,im) in enumerate([('Avant',before),('Après',comp)]):
  x=j*560;y=i*410;d.text((x+12,y+5),id+' — '+label,font=font,fill='black');sheet.paste(im.resize((360,360)),(x,y+35));sheet.paste(im.crop((155,232,207,290)).resize((156,174)),(x+385,y+35));sheet.paste(im.crop((305,232,357,290)).resize((156,174)),(x+385,y+215))
 records[id]={'pixels_modifies':int(np.count_nonzero(np.any(B!=A,axis=2))),'recouvrement_masque_oreilles':int(np.count_nonzero(B[e,3])),'sha256':hashlib.sha256((o/f'{id}-layer.png').read_bytes()).hexdigest()}
face.save(o/'face-temoin.png');ear.save(o/'ear-protection.png');sheet.save(r/'nains_favoris_milieu_oreille.png');(o/'inventaire.json').write_text(json.dumps(records,indent=2));print(records)
with zipfile.ZipFile(r/'nains_favoris_milieu_oreille.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in o.iterdir():z.write(f,f.name)
 z.write(__file__,Path(__file__).name);z.write(r/'nains_favoris_milieu_oreille.png','comparatif.png')
