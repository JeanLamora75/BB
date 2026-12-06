from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageFont
import hashlib,io,zipfile,json,sys
# Coordinates in original 512 canvas. Each polygon bounds the visible iris, not the sclera.
POLYS={
'E02':[[(212,220),(215,219),(222,219),(225,221),(225,224),(223,227),(219,229),(215,228),(212,225)],[(287,220),(291,219),(298,219),(300,221),(300,224),(297,227),(293,228),(289,227),(287,224)]],
'E05':[[(211,219),(214,218),(223,218),(226,220),(225,224),(222,226),(216,226),(213,224)],[(287,219),(291,218),(298,218),(301,220),(300,224),(297,226),(291,226),(288,224)]],
'E07':[[(211,220),(214,219),(222,219),(225,221),(225,224),(222,227),(217,228),(213,226)],[(286,220),(290,219),(297,219),(300,221),(299,224),(296,227),(291,228),(288,226)]],
'E09':[[(212,222),(215,221),(223,221),(225,223),(223,225),(216,226),(213,225)],[(287,222),(291,221),(298,221),(300,222),(298,224),(292,225),(288,224)]],
'E10':[[(211,221),(214,219),(223,219),(226,221),(226,225),(223,229),(218,230),(214,228),(211,225)],[(286,220),(290,219),(299,219),(302,222),(301,226),(298,229),(292,230),(288,228),(286,225)]]}
ROOT='assets/portraits/species/dwarf/male/'
EXPECTED=dict(zip(POLYS,['68c96b2d484d87a0fd8bdf393f3ec34689245611','bf95218698562fdca2a3aa8d4ee59dedea44f443','9d24685b4b7cd99603b3c7aac6cc6ca5c570a695','5f7824710f90e83e8d3a87da6f1f7a257039328d','5d8a6d0cc2e9ddefc56081c0e8a0eb759ce5cdff']))
def gitsha(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def make_mask(im,polys):
 hi=Image.new('L',(2048,2048));d=ImageDraw.Draw(hi)
 for p in polys:d.polygon([(x*4,y*4) for x,y in p],fill=255)
 region=hi.resize((512,512),Image.Resampling.LANCZOS);mask=Image.new('L',im.size)
 for y in range(210,236):
  for x in range(198,311):
   r,g,b,a=im.getpixel((x,y));v=max(r,g,b);lo=min(r,g,b);lum=.299*r+.587*g+.114*b
   # protect black pupil, bright neutral highlights and antialiased transparency
   w=min(1,max(0,(lum-28)/30),max(0,(190-lum)/35),max(0,(v-lo-7)/18))
   mask.putpixel((x,y),min(a,round(region.getpixel((x,y))*w)))
 return mask

def recolor(im,m,color):
 out=im.copy()
 for y in range(210,236):
  for x in range(198,311):
   w=m.getpixel((x,y))/255
   if not w:continue
   r,g,b,a=im.getpixel((x,y));l=(.299*r+.587*g+.114*b)/255;target=tuple(min(255,round(c*l/.48)) for c in color);out.putpixel((x,y),tuple(round(v*(1-w)+t*w) for v,t in zip((r,g,b),target))+(a,))
 assert out.getchannel('A').tobytes()==im.getchannel('A').tobytes()
 assert all(a==b or m.getdata()[i]>0 for i,(a,b) in enumerate(zip(im.getdata(),out.getdata())))
 return out

def run(zpath,out):
 out=Path(out);out.mkdir(parents=True,exist_ok=True);z=zipfile.ZipFile(zpath);base=Image.open(io.BytesIO(z.read(ROOT+'base/dwarf-male-base-512-v1.png'))).convert('RGBA');board=Image.new('RGB',(960,760),'#e8e4df');d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
 for j,t in enumerate(['Original','Masque (blanc)','Vert','Bleu','Cuivre']):d.text((70+j*178,8),t,fill='black',font=font)
 report={}
 for i,(k,p) in enumerate(POLYS.items()):
  raw=z.read(ROOT+'parts/eyes/'+k+'-layer.png');assert gitsha(raw)==EXPECTED[k];im=Image.open(io.BytesIO(raw)).convert('RGBA');m=make_mask(im,p);assert ImageChops.subtract(m,im.getchannel('A')).getbbox() is None
  path=out/ROOT/'masks/eyes'/f'{k}-iris-candidate.png';path.parent.mkdir(parents=True,exist_ok=True);m.save(path)
  variants=[im,None]+[recolor(im,m,c) for c in [(65,165,85),(65,130,220),(195,130,55)]]
  d.text((5,52+i*144),k,fill='black',font=font)
  for j,v in enumerate(variants):
   if v is None:tile=m.convert('RGB')
   else:tile=Image.alpha_composite(base,v).convert('RGB')
   tile=tile.crop((195,211,313,240)).resize((177,44),Image.Resampling.NEAREST);board.paste(tile,(68+j*178,45+i*144))
   if v is not None:
    face=Image.alpha_composite(base,v).convert('RGB').crop((150,135,362,320)).resize((120,105));board.paste(face,(96+j*178,90+i*144))
  report[k]={'git_blob':gitsha(raw),'mask_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'mask_pixels':sum(v>0 for v in m.getdata()),'recolor_tests':3,'alpha_preserved':True,'outside_mask_unchanged':True}
 board.save(out/'NAIN-02A-comparatifs.png');(out/'NAIN-02A-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':run(sys.argv[1],sys.argv[2])
