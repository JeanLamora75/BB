import argparse,zipfile,io,hashlib,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
P='assets/portraits/species/dwarf/male/'
IDS=['N01','N02','N04','N05','N11','N12']
SHAS=['fe65206a6d98cdab3bc58ffc810a6ea75afd353c','475d69c9ecd582150b4a5664128081a0cd2210b6','f95ce8ee8f68905dad54ac28a56a6f08168e3235','79fae0582c0e4aa0824113d7c02f62a827906c99','303c05a0585788c09320bf89a3d6090c56b50129','fe648553177b124fd1c7e586ef5d7abf9c322145']
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('source_zip');p.add_argument('output');a=p.parse_args();out=Path(a.output);out.mkdir(parents=True,exist_ok=True);z=zipfile.ZipFile(a.source_zip);read=lambda x:z.read(P+x);load=lambda x:Image.open(io.BytesIO(read(x))).convert('RGBA');base=load('base/dwarf-male-base-512-v1.png'); assert git(read('base/dwarf-male-base-512-v1.png'))=='ccc1919bf0da3eebfb8850408e89d22e20063f5b';board=Image.new('RGB',(1100,6*165+55),'#eeeae5');d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17); heads=['Original','Masque cutané','Ivoire (essai)','Rosé (essai)','Brun (essai)'];
 for i,h in enumerate(heads):d.text((100+i*200,15),h,font=font,fill='black')
 reports=[]
 for j,(n,sha) in enumerate(zip(IDS,SHAS)):
  raw=read('parts/noses/'+n+'-layer.png');assert git(raw)==sha;im=load('parts/noses/'+n+'-layer.png');alpha=im.getchannel('A');assert im.size==(512,512);mask=Image.new('L',im.size); vals=[]
  for r,g,b,al in im.getdata():
   # Exclude dark ink / deep nostril shadow; smooth transitions. Skin-specific warm hue guard.
   w=max(0,min(1,(max(r,g,b)-45)/65))*max(0,min(1,(r-b+4)/25))*max(0,min(1,(r-g+8)/22));vals.append(round(255*w) if al else 0)
  mask.putdata(vals);mp=out/P/'masks/noses'/f'{n}-skin-candidate.png';mp.parent.mkdir(parents=True,exist_ok=True);mask.save(mp);assert all(not m or al for m,al in zip(mask.getdata(),alpha.getdata()));orig=Image.alpha_composite(base,im);crop=(195,216,317,307);d.text((12,55+j*165+55),n,font=font,fill='black');imgs=[orig,Image.merge('RGBA',(mask,mask,mask,Image.new('L',im.size,255)))];
  for factors in [(1.02,1.35,1.9),(1.0,1.14,1.48),(.60,.54,.48)]:
   dst=Image.new('RGBA',im.size);dst.putdata([tuple(round(c+(min(255,c*f)-c)*m/255) for c,f in zip(px[:3],factors))+(px[3],) for px,m in zip(im.getdata(),vals)]);assert dst.getchannel('A').tobytes()==alpha.tobytes();assert all(x==y for x,y,m in zip(im.getdata(),dst.getdata(),vals) if m==0);comp=Image.alpha_composite(base,dst);assert all(x==y for x,y,m in zip(orig.getdata(),comp.getdata(),vals) if m==0);imgs.append(comp)
  for i,img in enumerate(imgs):
   c=img.crop(crop).convert('RGB').resize((183,137),Image.Resampling.NEAREST);board.paste(c,(100+i*200,55+j*165))
  reports.append({'id':n,'git_blob':sha,'mask_sha256':hashlib.sha256(mp.read_bytes()).hexdigest(),'mask_nonzero':sum(v>0 for v in vals),'alpha_preserved':True,'outside_mask_changed':0,'variants':3})
 board.save(out/'NAIN-02C-comparatifs.png');(out/'audit.json').write_text(json.dumps(reports,indent=2));print(json.dumps(reports))
if __name__=='__main__':main()
