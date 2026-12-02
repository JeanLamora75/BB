from pathlib import Path
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
import hashlib,json
ROOT=Path(__file__).resolve().parent; SRC=ROOT/'source'; OUT=ROOT/'resultats'; OUT.mkdir(exist_ok=True)
SKIN='F8E1D2 F2CEB4 E8C2AD E9BA93 E0AF88 D5A981 C99B73 BD905F B68156 A8734C 96613F 845638 714831 583A2B 402B24'.split()
HAIR='211E21 382922 563D2C 795237 A37C50 B79A5F D9BE83 A94F2F C27643 8B8584 E1DDD4 686362'.split()
IRIS='493127 956C43 76503A 688A57 5B86B3 8B969E C48D35 8DB7CB'.split()
W=np.array([.2126,.7152,.0722]); yy,xx=np.mgrid[:512,:512]
def read(n):return np.array(Image.open(SRC/n).convert('RGBA'))
def rgb(s):return np.array([int(s[i:i+2],16) for i in (0,2,4)],float)
def poly(pts):
 m=np.zeros((512,512),np.uint8);cv2.fillPoly(m,[np.array(pts,np.int32)],255);return m/255.
def ramp(a,l,h):return np.clip((a-l)/(h-l),0,1)
def ell(x,y,rx,ry):return np.clip((1-np.sqrt(((xx-x)/rx)**2+((yy-y)/ry)**2))*4,0,1)
def save_mask(n,m):Image.fromarray(np.uint8(np.round(m*255))).save(OUT/('mask-'+n+'.png'))
def tone(a,m,target,ref):
 # Piecewise RGB ramp: preserve deep ink and fine luminance texture, compress specular highlights.
 x=a[:,:,:3].astype(float); l=x@W; t=rgb(target); r=rgb(ref); pivot=r@W
 if target==ref:return a.copy()
 lo=np.clip(l/pivot,0,1); hi=np.clip((l-pivot)/(255-pivot),0,1)
 y=lo[:,:,None]*t+(1-t/255)*255*hi[:,:,None]*.72
 # keep deepest blacks and near-neutral specular pixels independent of hue
 strength=m*ramp(l,8,35); z=x+(y-x)*strength[:,:,None]
 out=a.copy();out[:,:,:3]=np.uint8(np.round(np.clip(z,0,255)));assert np.array_equal(a[:,:,3],out[:,:,3]);assert np.array_equal(a[m==0],out[m==0]);return out
layers=['base.png']+[f'{k}-{i:04}.png' for k in ['rides','yeux','sourcils','nez','bouche','barbe','cicatrices','peintures','coiffure'] for i in [1,2]]+['fond-capillaire-0001.png']
A={n:read(n) for n in layers}; masks={}
for n,a in A.items():
 x=a[:,:,:3].astype(float);r,g,b=x.transpose(2,0,1);l=x@W; valid=(a[:,:,3]>0); skin=ramp(r-g,1,16)*ramp(g-b,0,12)*valid
 roles={}; kind=n.split('-')[0]
 if kind in ['coiffure','fond','sourcils']:roles['hair']=valid.astype(float)
 elif kind=='barbe':
  # dark local strands plus dense lower beard, not the orange skin between strands
  local=cv2.GaussianBlur(l,(0,0),2.2); hair=np.maximum(ramp(local-l,8,38),ramp(125-l,0,75))*valid
  if '0002' in n:hair=np.maximum(hair,ramp(155-l,0,75)*valid)
  roles['hair']=hair;roles['skin']=skin*(1-hair)
 elif kind=='yeux':
  reg=np.maximum(ell(225,211,5.5,4.2),ell(290,211,5.5,4.2)); sat=x.max(2)-x.min(2)
  if '0002' in n:reg=np.maximum(ell(224,211,5.5,4.2),ell(288,211,5.5,4.2))
  iris=reg*ramp(sat,9,30)*ramp(l,18,42)*(1-ramp(l,155,205))*valid
  roles['iris']=iris;roles['skin']=skin*(1-iris)
 elif kind=='peintures':pass
 else:roles['skin']=skin
 masks[n]=roles
 for k,m in roles.items():save_mask(k+'-'+n[:-4],m)
# secondary masks are deliberately restricted to cloth panels; metal edging and leather excluded.
armor_masks={}; armor_src={}
for name in ['rouge','bleue']:
 a=read('armure-'+name+'.png');armor_src[name]=a;x=a[:,:,:3].astype(float);r,g,b=x.transpose(2,0,1);valid=a[:,:,3]>0;l=x@W
 if name=='rouge':
  m1=ramp(r-g,23,55)*ramp(r-b,25,60)*(1-ramp(g/r.clip(1),.64,.8))*valid
  region=poly([(124,408),(150,397),(174,432),(196,444),(155,480),(133,470)])+poly([(178,378),(212,380),(230,427),(210,438),(196,420)])+poly([(388,408),(362,397),(338,432),(316,444),(357,480),(379,470)])+poly([(334,378),(300,380),(282,427),(302,438),(316,420)])
  m2=np.clip(region,0,1)*ramp(l,105,155)*(1-ramp(r-b,75,105))*valid
 else:
  m1=ramp(b-r,9,36)*ramp(b-g,4,22)*valid
  region=poly([(200,409),(230,414),(174,511),(141,511)])
  m2=region*ramp(l,100,150)*(1-ramp(b-r,0,25))*valid
 m2*=1-m1
 # protect neutral hardware, warm leather and exposed skin in primary; secondary only within selected cloth polygons
 protection=((m1+m2)==0)&valid
 armor_masks[name]=(m1,m2,protection)
 save_mask(name+'-primaire',m1);save_mask(name+'-secondaire',m2);save_mask(name+'-protections',protection.astype(float))
def layer(n,skin,hair,iris):
 a=A[n].copy()
 for role,m in masks[n].items():
  t,ref={'skin':(skin,'DF945C'),'hair':(hair,'563D2C'),'iris':(iris,'956C43' if '0001' in n else '5B86B3')}[role];a=tone(a,m,t,ref)
 return Image.fromarray(a)
def armor(name,p,q):
 a=armor_src[name];m1,m2,prot=armor_masks[name];r=tone(a,m1,p,'A83B35' if name=='rouge' else '315B9F');r=tone(r,m2,q,'E7D8B8');assert np.array_equal(a[prot],r[prot]);return Image.fromarray(r)
def portrait(s,h,i,p,q,variant=1,arm='rouge'):
 seq=['base.png',f'rides-{variant:04}.png',f'yeux-{variant:04}.png','sourcils-0001.png',f'nez-{variant:04}.png',f'bouche-{variant:04}.png',f'barbe-{variant:04}.png'];im=layer(seq[0],s,h,i)
 for n in seq[1:]:im=Image.alpha_composite(im,layer(n,s,h,i))
 im=Image.alpha_composite(im,armor(arm,p,q))
 if variant==1:im=Image.alpha_composite(im,layer('fond-capillaire-0001.png',s,h,i))
 return Image.alpha_composite(im,layer(f'coiffure-{variant:04}.png',s,h,i))
font=ImageFont.load_default(size=17) if hasattr(ImageFont,'load_default') else None
records=[]
def board(name,cases,cols=4,crop=None):
 tile=256 if crop is None else 240; ht=tile+30; b=Image.new('RGB',(cols*tile,((len(cases)+cols-1)//cols)*ht),'#e7e1d8');d=ImageDraw.Draw(b)
 for j,(label,im) in enumerate(cases):
  im.save(OUT/f'{name}-{j+1:02}.png');v=im.crop(crop) if crop else im.copy();v.thumbnail((tile,tile),Image.Resampling.LANCZOS);x=j%cols*tile;y=j//cols*ht;b.paste(v,(x+(tile-v.width)//2,y+(tile-v.height)//2),v);d.text((x+8,y+tile+5),label,fill='#222',font=font)
 b.save(ROOT/f'{name}.png')
baseargs=['C99B73','563D2C','956C43','A83B35','E7D8B8']
for name,pals,index in [('carnations',SKIN,0),('cheveux',HAIR,1),('iris',IRIS,2)]:
 cases=[]
 for j,v in enumerate(pals):
  args=baseargs.copy();args[index]=v;cases.append((f'{j+1:02} · #{v}',portrait(*args)));records.append({'test':name,'palette':v,'args':args})
 board(name,cases,5 if index==0 else 4,(175,190,335,235) if index==2 else None)
teamcases=[]
for n in ['rouge','bleue']:
 for p,q in [('A83B35','E7D8B8'),('315B9F','E7D8B8'),('A83B35','DFAB32'),('315B9F','DFAB32')]:teamcases.append((f'{n} #{p}/#{q}',armor(n,p,q)))
board('equipes',teamcases,4,(0,280,512,512))
# Verify independent channels at full-weight pixels (overlapping fractional edges are intentionally blended).
for name,(m1,m2,pr) in armor_masks.items():
 a=np.array(armor(name,'315B9F','E7D8B8'));b=np.array(armor(name,'315B9F','DFAB32'));assert np.array_equal(a[m2==0],b[m2==0]);c=np.array(armor(name,'397C4C','E7D8B8'));assert np.array_equal(a[m1==0],c[m1==0])
board('joueurs',[(f'Joueur {j+1}',portrait(s,h,i,p,q,v,a)) for j,(s,h,i,p,q,v,a) in enumerate([('F2CEB4','D9BE83','5B86B3','397C4C','E7D8B8',1,'rouge'),('C99B73','563D2C','688A57','A83B35','E7D8B8',1,'rouge'),('714831','211E21','493127','315B9F','DFAB32',2,'bleue'),('402B24','8B8584','8B969E','714890','D7DCE0',2,'bleue'),('BD905F','A94F2F','C48D35','252525','CC3333',1,'rouge'),('845638','686362','76503A','397C4C','D7DCE0',2,'bleue')])],3)
report={'source_sha256':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in SRC.glob('*.png')},'tests':{'skin':15,'hair':12,'iris':8,'armor':8,'mixed':6,'alpha_preserved':True,'team_independence':True},'palettes':records,'mask_pixels':{n:{k:int((m>.1).sum()) for k,m in roles.items()} for n,roles in masks.items()},'limitations':'Estimated pigment masks; secondary armor zones deliberately restricted; no guarantee every rivet excluded. Original facial seams remain; no texture synthesis or geometry change. No helmet assets in source. No runtime or GitHub.'}
(ROOT/'rapport.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
