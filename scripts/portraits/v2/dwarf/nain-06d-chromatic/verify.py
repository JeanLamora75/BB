import sys,json,csv,hashlib,zipfile
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
root,skinroot,out=map(Path,sys.argv[1:4]);sys.path.insert(0,str(root))
from scripts.portraits.v2.lab_chromatic import tint
A=Path('assets/portraits/species/dwarf/male');S=Path('assets/portraits/species/dwarf/male-skin-v1');D=Path('scripts/portraits/v2/dwarf/nain-06d-chromatic');dst=out/D;dst.mkdir(parents=True,exist_ok=True)
# Load exact previous skin implementation and composition, without running matrix.
source=skinroot/'scripts/portraits/v2/dwarf/nain-06d-residual/produce_residual.py';prior=Path(sys.argv[4]);saved=sys.argv[:];sys.path.insert(0,str(source.parent));sys.argv=[str(source),str(root),str(prior),str(out/'_scratch')];env={};exec(compile(source.read_text().split('refs={(r[\'color\']')[0],str(source),'exec'),env);sys.argv=saved
L,C,tints,corrected,contexts,bases,new,face=map(env.get,['L','C','tints','corrected','contexts','bases','new','face']);pal=json.loads((root/'assets/portraits/palettes/hair.json').read_text())['hairPalettes'];stats={};rows=[];boards=[];sha=lambda b:hashlib.sha256(b).hexdigest();font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
ids=['H02','H03','H04','H05','H06','H08','H11','H12','P08','P10'];samples={}
for k in ids:
 group='hair' if k.startswith('H') else 'facial-hair';md=A/'masks'/group;oldname=k+('-recolor-nain02h.png' if k=='H04' else '-recolor-candidate.png' if group=='hair' else '-recolor-nain02f.png');old=np.array(Image.open(root/md/oldname));skin=np.array(Image.open(skinroot/S/(k+'-residual-skin-nain06d.png')))>0;assert np.array_equal(skin,env['masks'][k]>0);pro=np.array(Image.open(root/md/(k+('-protection-candidate.png' if group=='hair' else '-protection-nain02f.png'))))>0
 revised=np.where(skin|pro,0,old).astype('uint8');im=Image.fromarray(revised);path=out/md/(k+'-recolor-nain06d.png');path.parent.mkdir(parents=True,exist_ok=True);im.save(path);assert not np.any((revised>0)&skin);assert not np.any((revised>0)&pro);assert np.array_equal(revised[~(skin|pro)],old[~(skin|pro)]);stats[k]={'conflict_before':int(((old>0)&skin).sum()),'conflict_after':0,'remaining':int((revised>0).sum()),'source_mask':str(md/oldname),'revised_mask':str(path.relative_to(out))};assert np.all(revised<=np.asarray(L[k])[:,:,3]);
 for c in C:
  base=tints[c,k];a=np.array(base);unique=set()
  for p in pal:
   stops=[list(bytes.fromhex(p['colors']['hair-'+x][1:])) for x in ('shadow','base','highlight')];v=tint(base,im,stops);b=np.array(v);delta=np.any(a!=b,axis=2);assert np.array_equal(a[:,:,3],b[:,:,3]);assert not np.any(delta&~(revised>0));assert not np.any(delta&(skin|pro));unique.add(sha(v.tobytes()));rows.append([k,c,p['id'],int(delta.sum()),sha(v.tobytes())]);
   if c in ('C01','C05') and p['id'] in ('hair-07','hair-11'):
    h,j=(k,'P02') if group=='hair' else ('H01',k);ctx=contexts[0];f=face(bases[c],new[c],{'ids':ctx});legacy=tint(base,Image.fromarray(np.where(pro,0,old).astype('uint8')),stops);tints[c,k]=legacy;before=corrected(f,c,ctx,h,j);tints[c,k]=v;after=corrected(f,c,ctx,h,j);tints[c,k]=base;samples[k,c,p['id']]=(before,after)
  assert len(unique)==12,(k,c,len(unique))
 print(k,stats[k],flush=True)
for page in range(3):
 subset=ids[page*4:page*4+4];board=Image.new('RGB',(8*192,48+len(subset)*218),'#eeeae6');d=ImageDraw.Draw(board)
 for j,(c,p) in enumerate([(c,p) for c in ('C01','C05') for p in ('hair-07','hair-11')]):d.text((j*384+8,12),c+' / '+p+'  avant / apres',font=font,fill='black')
 for i,k in enumerate(subset):
  y=48+i*218;d.text((8,y),k,font=font,fill='black')
  for j,(c,p) in enumerate([(c,p) for c in ('C01','C05') for p in ('hair-07','hair-11')]):
   for q,v in enumerate(samples[k,c,p]):board.paste(v.convert('RGB').resize((192,192),Image.Resampling.LANCZOS),(j*384+q*192,y+22))
 board.save(dst/f'comparatifs-{page+1}.png')
with (dst/'essais.csv').open('w') as f:w=csv.writer(f);w.writerow(['asset','skin','palette','changed_pixels','rgba_sha256']);w.writerows(rows)
(dst/'audit.json').write_text(json.dumps({'status':'candidate','layers':stats,'layer_trials':len(rows),'portrait_pairs':len(samples),'conflicts_before':sum(x['conflict_before'] for x in stats.values()),'conflicts_after':0,'scope':'10 layers x 6 skins x 12 official hair palettes; 40 contextual pairs; not official engine integration'},indent=2));(dst/'README.md').write_text('NAIN-06D — masques capillaires versionnés, exclusion du support cutané validé et des protections. 720 essais isolés et 40 paires de portraits. Exécuter verify.py avec les arguments root, skinroot (archive résidus extraite), out, prior (archive NAIN-06D extraite). Aucun remplacement de source.\n');(dst/'verify.py').write_bytes(Path(__file__).read_bytes())
files=[p for p in out.rglob('*') if p.is_file() and '_scratch' not in p.parts];(dst/'SHA256SUMS.txt').write_text(''.join(f'{sha(p.read_bytes())}  {p.relative_to(out)}\n' for p in sorted(files)));files.append(dst/'SHA256SUMS.txt');z=out.parent/'NAIN-06D_masques_harmonises.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as f:
 for p in files:f.write(p,p.relative_to(out))
with zipfile.ZipFile(z) as f:assert f.testzip() is None
print(z,len(files),len(rows),len(samples),flush=True)
