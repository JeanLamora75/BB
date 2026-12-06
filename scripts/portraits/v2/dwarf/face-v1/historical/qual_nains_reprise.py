from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,itertools,hashlib,json,zipfile,collections
p=Path(__file__).parent
folders=dict(E='reprise_yeux_lot',N='reprise_nez_lot',B='reprise_bouches_lot',S='reprise_sourcils_lot')
sha=lambda b:hashlib.sha256(b).hexdigest()
files={f.stem.split('-')[0]:f for d in folders.values() for f in (p/d).glob('*-layer.png')}; ids={k:sorted(i for i in files if i.startswith(k)) for k in folders}; assert list(map(len,ids.values()))==[5,6,6,6]
basefile=p/folders['E']/'base-512.png';base=Image.open(basefile).convert('RGBA'); layers={i:Image.open(f).convert('RGBA') for i,f in files.items()}; assert all(im.size==(512,512) for im in layers.values()); original=p/'nain_musclé_sans_visage_en_gros_plan.png';assert base.tobytes()==Image.open(original).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS).tobytes()
initial={i:sha(f.read_bytes()) for i,f in files.items()}; masks={i:np.array(im.getchannel('A')) for i,im in layers.items()}; pairs={}; counts={};
for a,b in itertools.combinations(ids,2):
 vals={(i,j):int(np.count_nonzero((masks[i]>=64)&(masks[j]>=64))) for i in ids[a] for j in ids[b]};pairs.update(vals);counts[a+b]={'pairs':len(vals),'overlap_pairs':sum(v>0 for v in vals.values()),'pixels':sum(vals.values()),'max':max(vals.values())}
print(counts,flush=True)
# No automatic avoidance: blending of anatomical shading can be desirable.
def compose(c):
 im=base.copy()
 for i in c:im.alpha_composite(layers[i])
 return im
records=[]; combos=list(itertools.product(*ids.values())); assert len(combos)==1080
for c in combos:
 im=compose(c); overlap=sum(pairs[a,b] for a,b in itertools.combinations(c,2)); records.append(dict(ids=c,rgba_sha256=sha(im.tobytes()),overlap_pixels_pairwise=overlap))
assert initial=={i:sha(f.read_bytes()) for i,f in files.items()}
# show worst overlaps and balanced controls, 12 each
worst=sorted(records,key=lambda r:r['overlap_pixels_pairwise'],reverse=True); selected=[]
for j in range(12):
 c=(ids['E'][j%5],ids['N'][j%6],ids['B'][(j+j//6)%6],ids['S'][(j*5+j//6)%6]);selected.append(next(r for r in records if tuple(r['ids'])==c))
for r in worst:
 if r not in selected and len(selected)<24:selected.append(r)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
for page in range(2):
 board=Image.new('RGB',(4*320,3*350),'#eeeeee');d=ImageDraw.Draw(board)
 for j,r in enumerate(selected[page*12:(page+1)*12]):
  x=j%4*320;y=j//4*350;d.text((x+5,y+5),' '.join(r['ids']),font=font,fill='black');d.text((x+5,y+23),f"Chevauchement : {r['overlap_pixels_pairwise']} px",font=font,fill='black');board.paste(compose(r['ids']).convert('RGB').resize((308,308)),(x+6,y+42))
 board.save(p/f'nains_qualification_23_planche_{page+1}.png')
report=dict(base_sha256=sha(basefile.read_bytes()),original_sha256=sha(original.read_bytes()),layers=initial,threshold=64,pairs=counts,total=len(records),distinct=len(set(r['rgba_sha256'] for r in records)),with_overlap=sum(r['overlap_pixels_pairwise']>0 for r in records),records=records)
(p/'nains_qualification_23.json').write_text(json.dumps(report,indent=2));print({k:v for k,v in report.items() if k not in ('records','layers')},flush=True)
with zipfile.ZipFile(p/'nains_qualification_23.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in [basefile,original,*files.values(),p/'nains_qualification_23.json',p/'qual_nains_reprise.py',*[p/f'nains_qualification_23_planche_{i}.png' for i in (1,2)]]:z.write(f,f.relative_to(p))
