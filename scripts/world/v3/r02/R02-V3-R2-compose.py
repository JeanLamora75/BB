from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import hashlib, json, zipfile, io, collections
root=Path(__file__).parent
archive=root/'github-actions-artifact-16684468299.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='a9d983c1f679a7aebf0bad63cbb9085d4896f1b4310d89a626c5e827231f2a00'
base=Image.open(root/'carte_fantastique_peinte_des_terres_sauvages.png').convert('RGBA'); w,h=base.size
sizes={'M':75,'V':48,'P':30}
expected={'M':'446fd6e9f75acd3cf09b72b8d175cbc3f849668b','V':'4c610e5a4e3fafa32d84a6c98d286c78d1576420','P':'cf2e5a782c9858e5052b27dbe19115641da39c8a'}
with zipfile.ZipFile(archive) as z:
    raw=z.read('lab/world/assets/geometry/pilot.mjs'); geo=json.loads(raw.decode().split('export const pilot = ')[1].split(';')[0])
    m=json.loads(z.read('lab/world/assets/manifest.json'))['assets']['RUN-R02-standard-map-default']; a,b,c,d,e,f=m['transform']
    sprites={}
    for k,width in sizes.items():
        blob=z.read(f'assets/world/destinations/B04-{k}01.png'); assert hashlib.sha1(f'blob {len(blob)}\0'.encode()+blob).hexdigest()==expected[k]
        pic=Image.open(io.BytesIO(blob)).convert('RGBA'); alpha=pic.getchannel('A'); bbox=alpha.point(lambda x:255 if x>16 else 0).getbbox(); pic=pic.crop(bbox); pic=pic.resize((width,round(width*pic.height/pic.width)),Image.Resampling.LANCZOS); sprites[k]=pic
positions=[]
for p in geo['destinations']:
    x=(a*p['x']+c*p['y']+e)*w/m['width']; y=(b*p['x']+d*p['y']+f)*h/m['height']
    if 0<=x<w and 0<=y<h and p['category'] in sizes: positions.append((x,y,p))
assert collections.Counter(p['category'] for x,y,p in positions)=={'M':10,'V':43,'P':25}
shadow=Image.new('RGBA',(w,h)); draw=ImageDraw.Draw(shadow)
for x,y,p in positions:
    width=sizes[p['category']]; draw.ellipse((x-width*.40,y-width*.075,x+width*.40,y+width*.075),fill=(28,23,14,115))
shadow=shadow.filter(ImageFilter.GaussianBlur(2.5))
layer=shadow.copy()
for x,y,p in sorted(positions,key=lambda t:t[1]):
    pic=sprites[p['category']]; layer.alpha_composite(pic,(round(x-pic.width/2),round(y-pic.height)))
layer.save(root/'R02-V3-R2-calque.png'); result=Image.alpha_composite(base,layer); result.save(root/'R02-V3-R2-montage.png')
proof={'sourceArchiveSha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'geometrySha256':hashlib.sha256(raw).hexdigest(),'backgroundSha256':hashlib.sha256((root/'carte_fantastique_peinte_des_terres_sauvages.png').read_bytes()).hexdigest(),'sizes':sizes,'dimensions':[w,h],'destinations':[{'id':p['id'],'category':p['category'],'official':[p['x'],p['y']],'anchor':[x,y]} for x,y,p in positions]}; (root/'R02-V3-R2-preuves.json').write_text(json.dumps(proof,indent=2))
print('Verified',collections.Counter(p['category'] for x,y,p in positions), result.size)