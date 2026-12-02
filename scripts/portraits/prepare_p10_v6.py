import json
from PIL import Image, ImageChops, ImageDraw
from production_pipeline import ROOT, run, archive, sha
A=ROOT/'assets/portraits/species/human/male'; old='P10-v5'; name='P10-v6'
base=A/'base/human-male-base-original.png'; assert sha(base)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
# At x=215 (left) and x=296 (right), the lower contour begins to diverge from the jaw.
# Retain the existing texture and upper trims, changing alpha only at the tips.
gate=Image.new('L',(512,512)); d=ImageDraw.Draw(gate)
d.rectangle((0,0,213,511),fill=255); d.rectangle((298,0,511,511),fill=255)
for x,v in [(214,192),(215,64),(296,64),(297,192)]: d.line((x,0,x,511),fill=v)
def trim(im):
 out=im.copy(); out.putalpha(ImageChops.multiply(im.getchannel('A'),gate)); assert out.convert('RGB').tobytes()==im.convert('RGB').tobytes(); return out
sdir=A/'sources/facial-hair'/name;sdir.mkdir(parents=True,exist_ok=True)
master=trim(Image.open(A/'sources/facial-hair'/old/f'{old}-master.png'));master.save(sdir/f'{name}-master.png')
cfg=json.loads((ROOT/'scripts/portraits/production-manifests'/f'{old}.json').read_text());cfg['component']=name
changes={}
for f in cfg['faces']:
 p=ROOT/f['component']; im=Image.open(p); layer=trim(im); changes[f['id']]={'prior_sha256':sha(p),'removed_alpha_pixels':sum(v>0 for v in ImageChops.subtract(im.getchannel('A'),layer.getchannel('A')).getdata())}
 for key,sub,img,suffix in [('component','parts',layer,'layer'),('color_mask','masks',layer.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{f["id"]}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);img.save(p);f[key]=str(p.relative_to(ROOT))
m=ROOT/'scripts/portraits/production-manifests'/f'{name}.json';m.write_text(json.dumps(cfg,indent=2)+'\n');out=ROOT/'_bmad-output/test-artifacts/portraits/production'/name;report=run(m,out)
(out/'extraction-audit.json').write_text(json.dumps({'source_version':old,'source_status':'V4 isolated artistic source, not direct template edit','cut_columns':[215,296],'method':'alpha only, two pixel antialias at tips, no geometry change','changes':changes,'artistic_validation':'pending'},indent=2));archive(out)
print(changes,report['faces'])
# Crops from actual outputs, no generation.
sheet=Image.new('RGB',(800,720),'#e9e9e9')
for i,b in enumerate(['B01','B03','B07','B10']):
 im=Image.open(out/f'{name}-{b}.png').crop((168,190,340,345)).resize((384,345),Image.Resampling.LANCZOS);sheet.paste(im,(i%2*400,i//2*360))
sheet.save('/mnt/data/P10-v6-details.png')
