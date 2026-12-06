from pathlib import Path
import hashlib,json,zipfile,io,shutil
import numpy as np, cv2
from PIL import Image,ImageDraw,ImageFont
ROOT=Path('/mnt/data'); OUT=ROOT/'Equipements-humains-TQ-final'; PACK=OUT/'lot'; OUT.mkdir(exist_ok=True)
oldpack=ROOT/'Equipements-humains-textures-v2'/'lot'
zip_src=ROOT/'BB-HUM-TQ-equipements-valides(1).zip'
basefile=next(ROOT.glob('Homme*png'))
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
sha_bytes=lambda b:hashlib.sha256(b).hexdigest()
blob=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
BASE_SHA='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
assert sha(basefile)==BASE_SHA
base=Image.open(basefile).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
basea=np.asarray(base)
blur=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
def lum(x):return cv2.cvtColor(x[:,:,:3].astype(np.uint8),cv2.COLOR_RGB2GRAY).astype(np.float32)
def texture(donor,box,seed):
 a=np.array(Image.open(donor).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS).crop(box));assert a[:,:,3].min()>=220
 y=lum(a);grain=np.clip(y-blur(y,1.8),-14,14);grain-=grain.mean()
 rng=np.random.default_rng(seed);step=24;size=48;acc=np.zeros((560,560),np.float32);weights=acc.copy();win=np.outer(np.hanning(size),np.hanning(size)).astype(np.float32)
 padded=cv2.copyMakeBorder(grain,64,64,64,64,cv2.BORDER_REFLECT_101)
 for yy in range(0,513,step):
  for xx in range(0,513,step):
   i=int(rng.integers(0,padded.shape[0]-size+1));j=int(rng.integers(0,padded.shape[1]-size+1));patch=padded[i:i+size,j:j+size]
   if rng.integers(2):patch=patch[:,::-1]
   acc[yy:yy+size,xx:xx+size]+=patch*win;weights[yy:yy+size,xx:xx+size]+=win
 g=(acc/np.maximum(weights,1e-6))[24:536,24:536];return np.clip(g*(5.2/max(g.std(),1)),-15,15)
def recolor(a,masks,palette):
 out=a.copy(); y=lum(a);rgb=a[:,:,:3].astype(np.float32)
 for m,c in zip(masks,palette):
  w=m[:,:,None].astype(np.float32)/255.; target=np.clip(y[:,:,None]/145*np.array(c),0,255);rgb=rgb*(1-w)+target*w
 out[:,:,:3]=np.rint(np.clip(rgb,0,255)).astype(np.uint8);return Image.fromarray(out)
def save(rel,a):
 p=PACK/rel;p.parent.mkdir(parents=True,exist_ok=True);Image.fromarray(a).save(p);return sha(p)
catrel=Path('scripts/portraits/v2/catalogues/human-male-equipment-staging.json')
catalog=json.loads((oldpack/catrel).read_text()); assert len(catalog['components'])==8
report={'source_commit_verified':'36f27b528cfb96b16866a1cd86bb200bfee89bcc','base_sha256':BASE_SHA,'official_cli_executed':False,'runtime_integration':False,'new_files_published':False,'components':{},'prior_components_local_sha256_verified':[]}
for c in catalog['components']:
 assert sha(oldpack/c['path'])==c['sha256']
 for m in c['colorRoles'].values():assert sha(oldpack/m['path'])==m['sha256']
 report['prior_components_local_sha256_verified'].append(c['id'])
known={'TQ-A01':['67cb938a67245cd89d3a8ae26253a3e5f5dd3c09','1cf03320c1827e397ef2a165187da1cee11933e3','ec2bf05cf3214ca99746e460ea6548f7717af914'],'TQ-C01':['fa9e0c19746bdf947ac82646fe96b1e5c0a61ada','1dbec406dc203547b75ee1a2bf9f4e7206d07c73','a426ca51516a77ad5ff3cc3c73abdebabd1a6cad']}
old={};new={};masksall={}
with zipfile.ZipFile(zip_src) as z:
 assert z.testzip() is None
 v=json.loads(z.read(next(n for n in z.namelist() if n.endswith('/validation.json'))))
 for idx,c in enumerate(v['components']):
  cid=c['componentId'];paths=[c['layer'],*c['colorMasksDraft'].values()];raw=[z.read(p) for p in paths];assert [blob(b) for b in raw]==known[cid];assert sha_bytes(raw[0])==c['sha256']
  a=np.array(Image.open(io.BytesIO(raw[0])).convert('RGBA'));alpha=a[:,:,3];orig=[np.array(Image.open(io.BytesIO(b)).convert('L')) for b in raw[1:]];assert a.shape==(512,512,4)
  y=lum(a);rgb=a[:,:,:3].astype(np.float32);sat=rgb.max(2)-rgb.min(2)
  # Close only small holes in draft masks, on opaque neutral steel; preserve existing assignment.
  m=[]
  for k,o in enumerate(orig):
   closed=cv2.morphologyEx(o,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5) if idx==0 else (3,3)))
   candidate=np.where((alpha>=250)&(sat<55)&(orig[1-k]==0),closed,o).astype(np.uint8);m.append(np.minimum(candidate,alpha))
  overlap=(m[0]>0)&(m[1]>0); win=(orig[0]>0)|((orig[1]==0)&(m[0]>=m[1]));m[0][overlap&~win]=0;m[1][overlap&win]=0
  if idx==0:
   # Reconstruct the chest stripe after emblem removal: the historical draft
   # retained only fragments of the original stripe. Protect hardware by
   # limiting the reconstruction to the central, opaque steel panel.
   yy,xx=np.indices(alpha.shape)
   count,labels,stats,_=cv2.connectedComponentsWithStats((m[1]>0).astype(np.uint8),8)
   specks=np.isin(labels,[i for i in range(1,count) if stats[i,cv2.CC_STAT_AREA]<45])
   m[1][specks]=0
   central=(yy>=402)&(xx>=242)&(xx<=274)&(alpha>=250)&(sat<55)
   m[1][central]=alpha[central];m[0][central]=0
   # Ensure no isolated secondary fragments from the removed emblem remain
   # in the adjacent central plastron, without recoloring leather or trim.
   adjacent=(yy>=402)&(xx>=218)&(xx<=297)&~central&(m[1]>0)
   m[0][adjacent & (sat<55)]=m[1][adjacent & (sat<55)];m[1][adjacent]=0
  assert not np.any((m[0]>0)&(m[1]>0)); assert not np.any((np.maximum(*m)>0)&(alpha==0))
  # Limit texture transfer to interior paintable steel, with feathered boundaries.
  dist=[cv2.distanceTransform(((k>96)&(alpha>=250)).astype(np.uint8),cv2.DIST_L2,5) for k in m]
  w=np.clip((np.maximum(*dist)-1.4)/2.8,0,1)*np.clip((105-sat)/60,0,1)*np.clip((y-28)/40,0,1)
  flat=np.clip((10-blur(np.abs(y-blur(y,1.5)),2.6))/8,0,1)
  donor,box=(('armure_en_acier_patiné_détaillée.png',(220,365,286,428)) if idx==0 else ('casque_médiéval_en_acier_brossé.png',(188,120,216,151)))
  g=texture(ROOT/donor,box,1740+idx);delta=g*(.65+.95*flat)
  out=a.copy();out[:,:,:3]=np.rint(np.clip(rgb+(delta[:,:,None]-.45*(rgb-y[:,:,None]))*w[:,:,None],0,255)).astype(np.uint8)
  changed=np.any(out[:,:,:3]!=a[:,:,:3],axis=2);assert np.array_equal(out[:,:,3],alpha);assert not np.any(changed&(w==0));assert not np.any(changed&(alpha==0))
  folder='armor' if idx==0 else 'helmets';root=Path('assets/portraits/species/human/male');layerrel=root/'parts'/'equipment'/folder/(cid+'-layer.png');maskrels=[root/'masks'/'equipment'/folder/(cid+'-team-'+k+'-mask.png') for k in ('primary','secondary')]
  hashes=[save(layerrel,out)]+[save(p,a) for p,a in zip(maskrels,m)]
  old[cid]=Image.fromarray(a);new[cid]=Image.fromarray(out);masksall[cid]=m
  report['components'][cid]={'source_path':paths[0],'source_sha256':sha_bytes(raw[0]),'source_git_blobs_verified':known[cid],'result_sha256':hashes[0],'donor':donor,'donor_sha256':sha(ROOT/donor),'changed_rgb':int(changed.sum()),'alpha_identical':True,'changed_outside_metal_support':0,'mask_overlap':0,'mask_outside_alpha':0,'mask_pixels_adjusted':[int((x!=q).sum()) for x,q in zip(m,orig)]}
  catalog['components'].append({'id':cid,'slot':c['categoryId'],'path':layerrel.as_posix(),'sha256':hashes[0],'colorRoles':{f'team-{k}':{'path':p.as_posix(),'sha256':h} for k,p,h in zip(('primary','secondary'),maskrels,hashes[1:])},'status':'texture_candidate'})
  for label,im in [('avant',Image.alpha_composite(base,old[cid])),('neutre',Image.alpha_composite(base,new[cid]))]: im.save(OUT/(cid+'-'+label+'.png'))
armor,helmet='TQ-A01','TQ-C01';support=(np.asarray(new[armor])[:,:,3]>0)|(np.asarray(new[helmet])[:,:,3]>0)
def compose(layers):return Image.alpha_composite(Image.alpha_composite(base,layers[0]),layers[1])
ims=[compose([old[armor],old[helmet]]),compose([new[armor],new[helmet]])]
for palette in [((42,79,161),(229,168,35)),((150,35,43),(225,215,183))]:ims.append(compose([recolor(np.asarray(new[k]),masksall[k],palette) for k in [armor,helmet]]))
for im,label in zip(ims,['avant','neutre','bleu-or','rouge-ivoire']):
 assert not np.any(np.any(np.asarray(im)!=basea,axis=2)&~support);im.save(OUT/('TQ-'+label+'.png'))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);sheet=Image.new('RGB',(1024,1104),'#f1eeeb');d=ImageDraw.Draw(sheet)
for i,(im,label) in enumerate(zip(ims,['Avant harmonisation','Après harmonisation','Bleu et or','Rouge et ivoire'])):
 x=i%2*512;y=i//2*552;sheet.paste(im.convert('RGB'),(x,y+40));d.text((x+12,y+9),label,font=font,fill='#23262c')
sheet.save(OUT/'TQ-comparatif.png')
catalog['positions']['trois-quarts']={'armor':armor,'helmet':helmet,'status':'candidate'}
catalog['components'].sort(key=lambda c:(['TQ','BLQ','BLZ','LAN','REC'].index(c['id'].split('-')[0]),c['id']))
assert len(catalog['components'])==10
(PACK/catrel).parent.mkdir(parents=True,exist_ok=True);(PACK/catrel).write_text(json.dumps(catalog,indent=2,ensure_ascii=False)+'\n')
report['base_unchanged']=sha(basefile)==BASE_SHA;report['assemblages_tq']=4
proof=PACK/'_bmad-output/test-artifacts/portraits/equipment/human-male-textures-v2-TQ';proof.mkdir(parents=True,exist_ok=True)
(proof/'rapport.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');shutil.copy2(OUT/'TQ-comparatif.png',proof/'TQ-comparatif.png');shutil.copy2(__file__,proof/'complete_TQ.py')
(proof/'README.md').write_text('Complément différentiel : six PNG TQ et catalogue de staging des dix équipements. Déposer à la racine du dépôt sans supprimer les huit autres équipements ni les sources TQ historiques. Validation artistique finale TQ après harmonisation et intégration native Portrait Lab/CLI V2 encore requises. Script dépendant du ZIP original, du gabarit et des deux donneurs de texture locaux, non inclus dans ce complément.\n')
(proof/'SHA256SUMS.txt').write_text(''.join(f'{sha(p)}  {p.relative_to(PACK).as_posix()}\n' for p in sorted(PACK.rglob('*')) if p.is_file() and p.name!='SHA256SUMS.txt'))
zipout=OUT/'BB-human-male-equipment-TQ-complement.zip'
with zipfile.ZipFile(zipout,'w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(PACK.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(PACK))
with zipfile.ZipFile(zipout) as z:assert z.testzip() is None
print(json.dumps(report,indent=2)); print(zipout,zipout.stat().st_size)
