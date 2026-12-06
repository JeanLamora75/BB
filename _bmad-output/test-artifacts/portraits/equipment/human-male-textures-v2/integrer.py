from pathlib import Path
import hashlib, json, shutil, zipfile
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parent.parent
OUT=Path(__file__).resolve().parent
V1=ROOT/'Equipements-humains-textures-v1'
PACK=OUT/'lot'
SHA_BASE='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
COMMIT='7cbbd5cf302a9b4715d299d8f1fa3bc71293c501'
SOURCES={
 'BLQ-A01':('armure_en_acier_patiné_détaillée.png',(220,365,286,428),'BLQ-A01-candidat/encolure-v2'),
 'BLQ-C01':('casque_médiéval_en_acier_brossé.png',(188,120,216,151),'BLQ-C01-candidat'),
 'BLZ-A01':('plastron_blitzer_en_acier_patiné.png',(218,380,290,450),'BLZ-A01-candidat'),
 'BLZ-C01':('casque_de_football_américain_en_acier_brossé.png',(190,109,215,151),'BLZ-C01-lisse'),
 'LAN-A01':('armure_neutre_vieillie_en_acier_et_cuir.png',(192,373,268,439),'LAN-A01-candidat'),
 'LAN-C01':('casque_de_métal_patiné_en_style_bd.png',(194,121,222,150),'LAN-C01-candidat'),
 'REC-A01':('armure_de_receveur_usée_en_acier_et_cuir.png',(210,367,290,420),'REC-A01-v4'),
 'REC-C01':('casque_de_football_américain_en_acier_patiné.png',(193,139,220,180),'REC-C01-candidat')}
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
basefile=next(ROOT.glob('Homme*png')); assert sha(basefile)==SHA_BASE
base=Image.open(basefile).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19)
blur=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
def lum(x): return cv2.cvtColor(x[:,:,:3].astype(np.uint8),cv2.COLOR_RGB2GRAY).astype(np.float32)
def load(p,mode):
 im=Image.open(p); assert im.size==(512,512); return np.array(im.convert(mode))
def texture(donor,box,seed):
 a=np.array(Image.open(donor).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS).crop(box)); assert np.min(a[:,:,3])>=220
 y=lum(a); grain=y-blur(y,1.8); grain=np.clip(grain,-14,14); grain-=grain.mean()
 # Overlap-add randomly offset, mirrored samples from the actual steel patch.
 rng=np.random.default_rng(seed); h,w=grain.shape; step=24; size=48; acc=np.zeros((560,560),np.float32); weights=acc.copy(); win=np.outer(np.hanning(size),np.hanning(size)).astype(np.float32)
 padded=cv2.copyMakeBorder(grain,64,64,64,64,cv2.BORDER_REFLECT_101)
 for yy in range(0,513,step):
  for xx in range(0,513,step):
   i=int(rng.integers(0,padded.shape[0]-size+1));j=int(rng.integers(0,padded.shape[1]-size+1)); patch=padded[i:i+size,j:j+size]
   if rng.integers(2):patch=patch[:,::-1]
   acc[yy:yy+size,xx:xx+size]+=patch*win;weights[yy:yy+size,xx:xx+size]+=win
 g=(acc/np.maximum(weights,1e-6))[24:536,24:536]; return np.clip(g*(5.2/max(g.std(),1)), -15,15)
def recolor(a,masks,palette):
 x=a.copy(); y=lum(a); rgb=a[:,:,:3].astype(np.float32)
 for mask,c in zip(masks,palette):
  w=mask[:,:,None].astype(np.float32)/255.; target=np.clip(y[:,:,None]/145*np.array(c),0,255);rgb=rgb*(1-w)+target*w
 x[:,:,:3]=np.rint(np.clip(rgb,0,255)).astype(np.uint8);return Image.fromarray(x)
report={'source_commit_reference':COMMIT,'base_sha256':SHA_BASE,'official_cli_executed':False,'publication_verified':False,'missing':['TQ-A01','TQ-C01'],'method':'Transfert local de hautes fréquences RGB depuis les huit références artistiques V2; aucun pixel alpha modifié; assemblage Pillow.', 'components':{}}
oldlayers={};newlayers={}; all_masks={};catalog={'schema':'bb-equipment-spike-staging-v1','status':'candidate_pending_official_v2_integration','speciesId':'human','gender':'male','templateId':'human-male-png-v1','templateRevision':1,'templateSha256':SHA_BASE,'canvas':[512,512],'positions':{},'components':[]}
for i,(cid,(donor,box,original_dir)) in enumerate(SOURCES.items()):
 src=V1/cid; p=src/(cid+'-layer.png'); a=load(p,'RGBA'); original=load(ROOT/original_dir/p.name,'RGBA'); alpha=a[:,:,3];assert np.array_equal(alpha,original[:,:,3]);
 roles=('primary','secondary'); paths=[src/(cid+'-team-'+k+'-mask.png') for k in roles]; masks=[load(q,'L') for q in paths];
 # Preserve the approved role map; remove any out-of-support pixels only if present.
 m1,m2=[np.minimum(m,alpha) for m in masks]; overlap=(m1>0)&(m2>0); winner=m1>=m2;m1[overlap&~winner]=0;m2[overlap&winner]=0
 m=[m1,m2]; assert not np.any((m1>0)&(m2>0));assert not np.any((np.maximum(*m)>0)&(alpha==0))
 y=lum(a); rgb=a[:,:,:3].astype(np.float32); sat=rgb.max(2)-rgb.min(2)
 distances=[cv2.distanceTransform(((z>96)&(alpha>=250)).astype(np.uint8),cv2.DIST_L2,5) for z in m]
 w=np.clip((np.maximum(*distances)-1.4)/2.8,0,1)*np.clip((105-sat)/60,0,1)*np.clip((y-28)/40,0,1)
 fine=y-blur(y,1.5); local=blur(np.abs(fine),2.6); flat=np.clip((10-local)/8,0,1)
 heavy=cid in ('LAN-A01','REC-A01','REC-C01'); g=texture(ROOT/donor,box,1729+i)
 delta=g*(.40+.48*flat) if not heavy else g*(.65+.95*flat)
 if heavy:
  # Restore mottled painted zones, without replacing the broad light/shadow model.
  mid=blur(y,1.4)-blur(y,5.0);delta-=.30*flat*np.clip(mid,-16,16)
 target=rgb+delta[:,:,None]-(.20 if not heavy else .65)*(rgb-y[:,:,None]);out=a.copy();out[:,:,:3]=np.rint(np.clip(rgb+(target-rgb)*w[:,:,None],0,255)).astype(np.uint8)
 changed=np.any(out[:,:,:3]!=a[:,:,:3],axis=2);assert np.array_equal(out[:,:,3],original[:,:,3]);assert not np.any(changed&(w==0));assert not np.any(changed&(np.maximum(*m)==0))
 cat='armor' if '-A' in cid else 'helmets'; slot='armor' if cat=='armor' else 'helmet'; root=Path('assets/portraits/species/human/male');layerrel=root/'parts'/'equipment'/cat/(cid+'-layer.png');maskrels=[root/'masks'/'equipment'/cat/(cid+'-team-'+k+'-mask.png') for k in roles]
 for rel,arr in zip([layerrel]+maskrels,[out]+m): dest=PACK/rel;dest.parent.mkdir(parents=True,exist_ok=True);Image.fromarray(arr).save(dest)
 oldlayers[cid]=Image.fromarray(original);newlayers[cid]=Image.fromarray(out);all_masks[cid]=m
 old=Image.alpha_composite(base,oldlayers[cid]);new=Image.alpha_composite(base,newlayers[cid]);assert not np.any(np.any(np.array(old)!=np.array(new),axis=2)&(alpha==0))
 r={'source_v1_sha256':sha(p),'source_original_sha256':sha(ROOT/original_dir/p.name),'donor':donor,'donor_sha256':sha(ROOT/donor),'donor_box_512':box,'result_sha256':sha(PACK/layerrel),'alpha_identical_to_original':True,'changed_rgb_vs_v1':int(changed.sum()),'changed_outside_metal_support':0,'changed_outside_alpha':0,'mask_overlap':0,'mask_outside_alpha':0,'mask_pixels_adjusted':[int(np.sum(x!=z)) for x,z in zip(m,masks)],'size':[512,512]}
 report['components'][cid]=r
 catalog['components'].append({'id':cid,'slot':slot,'path':layerrel.as_posix(),'sha256':r['result_sha256'],'colorRoles':{f'team-{k}':{'path':q.as_posix(),'sha256':sha(PACK/q)} for k,q in zip(roles,maskrels)},'status':'texture_candidate'})
 for name,im in [('neutre',new),('bleu-or',Image.alpha_composite(base,recolor(out,m,((42,79,161),(229,168,35))))),('rouge-ivoire',Image.alpha_composite(base,recolor(out,m,((150,35,43),(225,215,183)))) )]:
  dest=OUT/cid;dest.mkdir(exist_ok=True);im.save(dest/(cid+'-'+name+'.png'))
for pos,prefix in [('trois-quarts','TQ'),('bloqueur','BLQ'),('blitzer','BLZ'),('lanceur','LAN'),('receveur','REC')]:
 catalog['positions'][pos]={'armor':None if prefix=='TQ' else prefix+'-A01','helmet':None if prefix=='TQ' else prefix+'-C01','status':'missing_sources' if prefix=='TQ' else 'candidate'}
 if prefix=='TQ':continue
 a,c=prefix+'-A01',prefix+'-C01'; old=Image.alpha_composite(Image.alpha_composite(base,oldlayers[a]),oldlayers[c]);new=Image.alpha_composite(Image.alpha_composite(base,newlayers[a]),newlayers[c]);colors=[]
 for palette in [((42,79,161),(229,168,35)),((150,35,43),(225,215,183))]:colors.append(Image.alpha_composite(Image.alpha_composite(base,recolor(np.array(newlayers[a]),all_masks[a],palette)),recolor(np.array(newlayers[c]),all_masks[c],palette)))
 support=(np.array(newlayers[a])[:,:,3]>0)|(np.array(newlayers[c])[:,:,3]>0);assert not np.any(np.any(np.array(new)!=np.array(base),axis=2)&~support)
 sheet=Image.new('RGB',(2048,548),'#f1eeeb');d=ImageDraw.Draw(sheet)
 for j,(im,label) in enumerate(zip([old,new]+colors,['Avant harmonisation','Après passe 2','Bleu et or','Rouge et ivoire'])):sheet.paste(im.convert('RGB'),(512*j,36));d.text((512*j+10,8),prefix+' | '+label,font=font,fill='#23262c')
 sheet.save(OUT/(prefix+'-comparatif.png'))
report['base_unchanged']=sha(basefile)==SHA_BASE
(OUT/'rapport.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
catpath=PACK/'scripts/portraits/v2/catalogues/human-male-equipment-staging.json';catpath.parent.mkdir(parents=True,exist_ok=True);catpath.write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
proof=PACK/'_bmad-output/test-artifacts/portraits/equipment/human-male-textures-v2';proof.mkdir(parents=True,exist_ok=True);shutil.copy2(OUT/'rapport.json',proof/'rapport.json');shutil.copy2(__file__,proof/'integrer.py')
for p in OUT.glob('*-comparatif.png'):shutil.copy2(p,proof/p.name)
(proof/'README.md').write_text('Lot partiel, huit équipements. Chemins proposés selon le seed de rangement Architecture Spine et le modèle parts/masks. Catalogue de staging, non conforme par déclaration au schéma natif V2 et non chargé par Portrait Lab. TQ-A01 et TQ-C01 manquants. Pas de publication ni de CLI officielle exécutée. Le script de transfert requiert les sources de travail originales et les donneurs indiqués dans le rapport; les PNG livrés sont directement réutilisables comme calques.\n')
(proof/'SHA256SUMS.txt').write_text(''.join(f'{sha(p)}  {p.relative_to(PACK).as_posix()}\n' for p in sorted(PACK.rglob('*')) if p.is_file() and p.name!='SHA256SUMS.txt'))
zip_path=OUT/'BB-human-male-equipment-textures-v2-partiel.zip'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(PACK.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(PACK))
with zipfile.ZipFile(zip_path) as z:assert z.testzip() is None
print(json.dumps({k:{'rgb':v['changed_rgb_vs_v1'],'mask_adjusted':v['mask_pixels_adjusted']} for k,v in report['components'].items()}));print(zip_path,zip_path.stat().st_size)
