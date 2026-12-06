from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops,ImageFilter
import zipfile,io,hashlib,json,sys
ROOT='assets/portraits/species/dwarf/male/'
EXPECTED=dict(zip(['S01','S02','S03','S06','S07','S09'],['ef021040b577028ab42a294a623140c08552d477','419db20ab5654da125fcc063be549278df98cc0e','57775dc617ed721d21e5283ecb8b5032a3f57794','2612de0e0521c1e8d18b695866a1e54dcdd33b30','441491593fd32e20aad2b2003953b2935add3192','75fccea1ea0155563bfef79ac2b55685ec8045df']))
# correct S06 layer hash from Git tree, not mask
EXPECTED['S06']='454bf6a8b8225959140839399be406974a40357a'
def gitsha(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def sha(b):return hashlib.sha256(b).hexdigest()
def clamp(x):return max(0,min(1,x))
def mask(im,k):
 a=im.getchannel('A'); inner=a.filter(ImageFilter.MinFilter(3));m=Image.new('L',im.size)
 for y in range(175,225):
  for x in range(180,332):
   r,g,b,al=im.getpixel((x,y));lum=.299*r+.587*g+.114*b
   # isolate the dark hair from orange skin contamination; lighter brows use chroma and inner support.
   if k=='S01': w=clamp((g-.58*r+7)/24)*clamp((b-.30*r+3)/28)
   elif k=='S03': w=clamp((g-.46*r+3)/24)*clamp((b-.12*r+3)/18)
   else: w=clamp((145-lum)/45)*clamp((105-(r-g))/35)
   support=min(al,round(.7*al+.3*inner.getpixel((x,y))))
   m.putpixel((x,y),round(w*support))
 return m
PALETTES=[('Brun',(19,12,8),(100,63,38),(190,143,93)),('Cuivre',(30,12,6),(160,66,23),(247,177,96)),('Argent',(24,24,28),(130,135,145),(244,245,249))]
def recolor(im,m,pal):
 out=im.copy();lo,mid,hi=pal
 for y in range(175,225):
  for x in range(180,332):
   w=m.getpixel((x,y))/255
   if not w:continue
   r,g,b,a=im.getpixel((x,y));l=(.299*r+.587*g+.114*b)/255
   # luminance-preserving monotone three-tone palette
   t=l*2 if l<.5 else (l-.5)*2; left,right=(lo,mid) if l<.5 else (mid,hi)
   target=[round(v+(q-v)*t) for v,q in zip(left,right)];out.putpixel((x,y),tuple(round(v+(q-v)*w) for v,q in zip((r,g,b),target))+(a,))
 assert out.getchannel('A').tobytes()==im.getchannel('A').tobytes()
 assert all(a==b or w>0 for a,b,w in zip(im.getdata(),out.getdata(),m.getdata()))
 return out

def run(zpath,out):
 out=Path(out);out.mkdir(parents=True,exist_ok=True);z=zipfile.ZipFile(zpath)
 def load(p):return Image.open(io.BytesIO(z.read(ROOT+p))).convert('RGBA')
 base=load('base/dwarf-male-base-512-v1.png');eye=load('parts/eyes/E02-layer.png');face=Image.alpha_composite(base,eye)
 board=Image.new('RGB',(1260,910),'#e9e5e0');d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
 for j,t in enumerate(['Original','Masque','Brun','Cuivre','Argent']):d.text((80+j*234,10),t,fill='black',font=font)
 report={}
 for i,k in enumerate(EXPECTED):
  raw=z.read(ROOT+'parts/eyebrows/'+k+'-layer.png');assert gitsha(raw)==EXPECTED[k];im=Image.open(io.BytesIO(raw)).convert('RGBA');m=mask(im,k);assert ImageChops.subtract(m,im.getchannel('A')).getbbox() is None
  p=out/ROOT/'masks/eyebrows'/f'{k}-recolor-candidate.png';p.parent.mkdir(parents=True,exist_ok=True);m.save(p)
  vs=[im,None]+[recolor(im,m,pl[1:]) for pl in PALETTES]
  d.text((8,67+i*144),k,fill='black',font=font)
  for j,v in enumerate(vs):
   tile=m.convert('RGB') if v is None else Image.alpha_composite(face,v).convert('RGB');tile=tile.crop((177,178,335,239)).resize((232,90),Image.Resampling.LANCZOS);board.paste(tile,(70+j*234,42+i*144))
   if v is not None:
    # retain true contextual assembly, not a generated image
    tile=Image.alpha_composite(face,v).convert('RGB').crop((168,135,344,305)).resize((50,48));board.paste(tile,(160+j*234,133+i*144))
  report[k]={'git_blob':gitsha(raw),'mask_sha256':sha(p.read_bytes()),'mask_pixels':sum(v>0 for v in m.getdata()),'recolor_tests':3,'alpha_preserved':True,'outside_mask_unchanged':True}
 board.save(out/'NAIN-02B-comparatifs.png');(out/'NAIN-02B-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':run(sys.argv[1],sys.argv[2])
