from pathlib import Path
import sys, zipfile, io, json, shutil, hashlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
import os
D=Path(os.environ.get('BB_INPUT_DIR','/mnt/data')); ROOT=D/'BB-R03-COLLECTION'; PILOT=D/'BB-R03-PILOT-02'; EV='_bmad-output/test-artifacts/teams/banners'; BASE='assets/teams/banners'; S=ROOT/'scripts/teams/banners'; E=ROOT/EV
S.mkdir(parents=True,exist_ok=True); E.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(PILOT/'scripts/teams/banners')); import recolor_emblems_r03 as r
from recolor_emblems_r03 import smooth, colorize, apply_painted, paste
shutil.copy2(PILOT/'scripts/teams/banners/recolor_emblems_r03.py',S/'recolor_emblems_r03.py')
sha=lambda x:hashlib.sha256(x).hexdigest()
load=lambda z,p: np.array(Image.open(io.BytesIO(z.read(p))).convert('RGBA'))
backup=zipfile.ZipFile(D/'BB-bannieres-sauvegarde-complete-2026-12-07.zip'); PZ=zipfile.ZipFile(D/'BB-emblemes-R03-PILOT-02.zip')
def make_roles(id,orig,neutral,draft):
 a=neutral[:,:,3];v=a>0;g=neutral[:,:,0].astype(float); rr,gg,bb=orig[:,:,:3].astype(float).transpose(2,0,1)
 red=ndi.gaussian_filter(draft.astype(float)/255,.65); accent=smooth(red,.24,.63); ink=(1-smooth(g,39,92))*(1-smooth(red,.08,.42)); rule='Pigments D02 et masque préparatoire N02'
 if id in {'E035','E081','E050V','E055V','E058V','E055','E014','E024','E072'}:
  ink*=.10; rule+='; pigment principal sombre recolorable'
 if id in {'E014','E024','E035','E049','E049V','E050','E051','E051V','E053','E053V','E054','E054V','E075','E027','E072','E058V'}:
  accent*=0;rule+='; motif monochrome conservé'
 if id in {'E002','E004','E017','E026','E070','E079','E057V'}:
  lab,k=ndi.label(a>100); sizes=np.bincount(lab.ravel());sizes[0]=0
  if k>1:
   main=lab==sizes.argmax(); pieces=(a>100)&~main
   if pieces.sum()>max(20,main.sum()*.05):
    accent=np.maximum(accent,(ndi.distance_transform_edt(~pieces)<ndi.distance_transform_edt(~main)).astype(float));rule+='; composants détachés en accent'
 if id in {'E067','E069','E076','E087'}:
  accent=np.maximum(accent,(1-smooth(g,85,155))*smooth(g,20,45));ink*=.68;rule+='; détails foncés recolorables'
 if id in {'E059','E062','E065','E068','E071','E074','E077','E085'}:
  warm=smooth(rr-gg,22,55)*smooth(gg-bb,15,48)*smooth(rr-bb,45,95)
  if ((warm>.65)&v).sum()>v.sum()*.05 and ((warm<.25)&v).sum()>v.sum()*.15:
   accent=np.maximum(accent,warm*.85);rule+='; séparation des pigments chauds'
 p=np.rint(np.clip(ink,0,1)*255).astype('uint8');p[~v]=0
 s=np.rint(np.clip(accent,0,1)*(255-p)).astype('uint8');s[~v]=0
 m=np.where(v,255-p.astype(int)-s.astype(int),0).astype('uint8')
 return (m,s,p),rule
records=[]; tiles=[]
for plate in range(1,7):
 with zipfile.ZipFile(D/f'BB-P{plate:02}-emblemes-peints-N02.zip') as z:
  rep=json.loads(z.read(EV+f'/rapport-p{plate:02}-n02.json'))
  for item in rep['results']:
   id=item['id'].upper();key=id.lower();var=key.endswith('v'); n=int(key[1:4]); path=item.get('output_path',f'{BASE}/emblems/{key}/emblem.png'); folder=ROOT/Path(path).parent;folder.mkdir(parents=True,exist_ok=True)
   raw=z.read(path); neutral=load(z,path); orig=load(backup,path.replace('emblem.png','cutout.png')); draft=np.array(Image.open(io.BytesIO(z.read(f'{EV}/p{plate:02}-n02-role-drafts/{key}.png'))).convert('L'))
   assert sha(raw)==item['n02_sha256']; assert sha(backup.read(path.replace('emblem.png','cutout.png')))==item['source_sha256']; a=neutral[:,:,3]; assert np.array_equal(a,orig[:,:,3]);assert np.array_equal(neutral[:,:,0],neutral[:,:,1]) and np.array_equal(neutral[:,:,1],neutral[:,:,2]);assert a.any()
   names=['primary','secondary','protected']; pilot=not var and n in r.IDS
   if pilot:
    pref=f'{BASE}/emblems/{key}/'; assert raw==PZ.read(pref+'emblem-neutral.png'); masks=tuple(np.array(Image.open(io.BytesIO(PZ.read(pref+f'mask-{k}.png'))).convert('L')) for k in names); rule='R03-PILOT-02 validé, identique octet pour octet'
    for k in names:(folder/f'mask-{k}.png').write_bytes(PZ.read(pref+f'mask-{k}.png'))
   else:
    masks,rule=make_roles(id,orig,neutral,draft)
    for k,mask in zip(names,masks):Image.fromarray(mask).save(folder/f'mask-{k}.png',optimize=True)
   (folder/'emblem-neutral.png').write_bytes(raw)
   assert np.array_equal(sum(m.astype(int) for m in masks),np.where(a>0,255,0)); assert all(not m[a==0].any() for m in masks)
   paints=[colorize(neutral,masks,*p) for p in [('#dac39a','#78302e'),('#d4ad54','#304e75')]];assert all(np.array_equal(p[:,:,3],a) for p in paints)
   coverage={k:round(float((m.astype(float)*a).sum()/255/a.sum()),4) for k,m in zip(names,masks)}
   rec={'id':id,'label':item['label'],'plate':plate,'variant_of':f'E{n:03}' if var else None,'stage':'R03-COLLECTION','status':'pilot_approved' if pilot else 'candidate','path':str(folder.relative_to(ROOT)),'neutral_sha256':sha(raw),'mask_sha256':{k:sha((folder/f'mask-{k}.png').read_bytes()) for k in names},'rule':rule,'mask_semantics':'Relative role weights, sum=255 on alpha>0, 0 outside. Multiply by source alpha once.','coverage':coverage,'alpha_exact':True,'gray_exact':True,'partition_exact':True,'pilot_preserved':pilot,'preview_alpha_exact':True}
   records.append(rec); tiles.append((rec,neutral,masks,paints));print(id,coverage,flush=True)
assert len(records)==98 and len({q['id'] for q in records})==98 and sum(q['pilot_preserved'] for q in records)==8
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16); title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',27)
for plate in range(1,7):
 subset=[t for t in tiles if t[0]['plate']==plate]; cols=4 if len(subset)==16 else 5; rows=(len(subset)+cols-1)//cols
 for theme,bg,fg in [('clair','#e8e4dc','#232323'),('sombre','#292b30','#efefef')]:
  c=Image.new('RGB',(cols*330,rows*280+52),bg);dr=ImageDraw.Draw(c);dr.text((15,10),f'BB — R03 | P{plate:02} — 2 palettes de peinture',font=title,fill=fg)
  for i,(q,neutral,m,paints) in enumerate(subset):
   x=i%cols*330;y=52+i//cols*280;dr.text((x+165,y+10),q['id']+' · '+q['label'],font=font,fill=fg,anchor='mt')
   for j,im in enumerate(paints):paste(c,Image.fromarray(im),x+j*165,y+37,160,220)
   dr.text((x+82,y+255),'Ivoire / rouge',font=font,fill=fg,anchor='mm');dr.text((x+247,y+255),'Or / bleu',font=font,fill=fg,anchor='mm')
  c.save(E/f'r03-p{plate:02}-{theme}.jpg',quality=93,subsampling=0)
# Persist report before render stage.
(E/'batch-records.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
for q in records:(ROOT/q['path']/'meta.json').write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n')
if Path(__file__).resolve()!=(S/'build_r03_collection.py').resolve(): shutil.copy2(__file__,S/'build_r03_collection.py')
