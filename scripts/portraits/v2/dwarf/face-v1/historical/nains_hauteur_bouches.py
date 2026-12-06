from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, itertools as it, hashlib,json,zipfile,io
p=Path(__file__).parent; sha=lambda b:hashlib.sha256(b).hexdigest()
z=zipfile.ZipFile(p/'nains_qualification_23.zip'); prev=json.load(open(p/'nains_raccords23_rapport.json')); raw={Path(n).name.split('-')[0]:z.read(n) for n in z.namelist() if n.endswith('-layer.png')}; assert {k:sha(v) for k,v in raw.items()}==prev['assets']; basebytes=z.read('reprise_yeux_lot/base-512.png'); assert sha(basebytes)==prev['base']; base=Image.open(io.BytesIO(basebytes)).convert('RGBA'); layers={k:Image.open(io.BytesIO(v)).convert('RGBA') for k,v in raw.items()}; ids={k:sorted(i for i in raw if i.startswith(k)) for k in 'ENBS'}; alpha={k:np.asarray(v.getchannel('A')) for k,v in layers.items()}
def shifted(i,dy):
 im=Image.new('RGBA',(512,512)); im.paste(layers[i],(0,dy));return im
old=prev['mouth_offsets']; new=old.copy(); changes=[]
for n,b in it.product(ids['N'],ids['B']):
 k=n+'/'+b; y,x=np.where(alpha[b]>=128); center=float(np.average(y,weights=alpha[b][y,x])); bottom=int(np.where(alpha[n]>=128)[0].max()); target=301+(bottom-285); d=old[k];
 # Only move upwards if the weighted mouth center is below the proposed target; keep at least 2 pixels of separation between strong supports and no new overlap at alpha 64.
 for cand in range(d-1,max(-14,d-8)-1,-1):
  if center+d<=target or center+cand<target-0.5:break
  if y.min()+cand-bottom<2:break
  a=np.asarray(shifted(b,cand).getchannel('A')); 
  if np.any((a>=64)&(alpha[n]>=64)):break
  d=cand
 new[k]=d
 if d!=old[k]:changes.append(dict(pair=k,before=old[k],after=d,center_before=round(center+old[k],2),center_after=round(center+d,2)))
def compose(c,dy):
 e,n,b,s=c; im=base.copy();
 for k in prev['orders'][e+'/'+n]:im.alpha_composite(layers[e if k=='E' else n]);
 im.alpha_composite(shifted(b,dy));im.alpha_composite(shifted(s,prev['brow_offsets'][e+'/'+s]));return im
records=[]; prior={tuple(r['ids']):r for r in prev['records']}; cache={};
for c in it.product(*ids.values()):
 e,n,b,s=c;k=n+'/'+b; a=compose(c,old[k]);assert sha(a.tobytes())==prior[c]['after']; v=compose(c,new[k]); aa=np.array(a);vv=np.array(v); mask=(np.asarray(shifted(b,old[k]).getchannel('A'))>0)|(np.asarray(shifted(b,new[k]).getchannel('A'))>0); assert np.array_equal(aa[~mask],vv[~mask]); records.append(dict(ids=c,before=sha(a.tobytes()),after=sha(v.tobytes()),mouth_before=old[k],mouth_after=new[k]))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16); paths=[]
for page in range((len(changes)+7)//8):
 sel=changes[page*8:page*8+8]; board=Image.new('RGB',(1080,290*((len(sel)+1)//2)), '#eeeae5');d=ImageDraw.Draw(board)
 for j,r in enumerate(sel):
  n,b=r['pair'].split('/'); idx=page*8+j;c=(ids['E'][idx%5],n,b,ids['S'][idx%6]);x=j%2*540;y=j//2*290;d.text((x+5,y+4),' '.join(c),font=font,fill='black');
  for i,key in enumerate(['before','after']):
   d.text((x+5+i*270,y+23),('Avant' if i==0 else 'Après')+f' : {r[key]:+} px',font=font,fill='black');board.paste(compose(c,r[key]).convert('RGB').crop((145,125,370,350)).resize((250,250)),(x+5+i*270,y+40))
 f=p/f'nains_bouches_hauteur_{page+1}.png';board.save(f);paths.append(f)
report=dict(status='exploratory_pending_artistic_review',assets=prev['assets'],base=prev['base'],orders=prev['orders'],brow_offsets=prev['brow_offsets'],mouth_offsets=new,changes=changes,records=records);f=p/'nains_bouches_hauteur.json';f.write_text(json.dumps(report,indent=2));
with zipfile.ZipFile(p/'nains_bouches_hauteur.zip','w',zipfile.ZIP_DEFLATED) as out:
 for x in [p/'nains_qualification_23.zip',p/'nains_raccords23_rapport.json',Path(__file__),f,*paths]:out.write(x,x.name)
print('changes',len(changes),'changed renders',sum(r['before']!=r['after'] for r in records),'distinct',len(set(r['after'] for r in records)), 'additional shifts',sorted(set(r['after']-r['before'] for r in changes)));print(changes)
