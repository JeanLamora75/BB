"""H04: R03 paint roles plus conditional neutral outline; exact source alpha.
Run: python recolor_emblems_r03.py /mnt/data OUTPUT_ROOT
Requires Pillow, numpy, scipy; uses the validated N02 archives and C02/R02 backup.
"""
from pathlib import Path
import sys, io, zipfile, json, hashlib, importlib.util, shutil
import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont
from scipy import ndimage as ndi
BASE='assets/teams/banners'; EV='_bmad-output/test-artifacts/teams/banners'
IDS={1:'Ballon ovale',5:'Casque',10:'Crâne et ballon',18:'Couronne et lauriers',25:'Chaîne brisée',43:'Champignon',57:'Crâne et cubitus',78:'Symbole nucléaire'}
RES=Image.Resampling.LANCZOS

def smooth(x,a,b):
 t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def image(z,p): return Image.open(io.BytesIO(z.read(p)))
def sha(x): return hashlib.sha256(x).hexdigest()
def roles(n,orig,neutral,draft):
 a=neutral[:,:,3]; v=a>0; g=neutral[:,:,0].astype(float); r,gg,b=orig[:,:,:3].astype(float).transpose(2,0,1)
 y,x=np.indices(a.shape,dtype=float); yy,xx=np.where(v); x=(x-xx.min())/max(1,xx.max()-xx.min()); y=(y-yy.min())/max(1,yy.max()-yy.min())
 # Relative role map: sum 255 wherever the source alpha is nonzero, never multiplied by alpha twice.
 red=ndi.gaussian_filter(draft.astype(float)/255,.65); accent=smooth(red,.24,.63)
 ink=(1-smooth(g,39,92))*(1-smooth(red,.08,.42))
 if n==5:
  # The right-hand face guard is secondary, the shell remains primary.
  accent=smooth(x-(.48+.15*(.55-y)),0,.035)*smooth(y,.46,.54)
 elif n==18:
  # The central crown and star are primary; the two detached branches are secondary.
  # Classify whole connected painted pieces, using their centroid to avoid splitting leaves.
  lab,k=ndi.label(a>100); accent=np.zeros_like(g)
  for i in range(1,k+1):
   sel=lab==i; cy,cx=y[sel].mean(),x[sel].mean()
   if sel.sum()>10 and (cx<.29 or cx>.71): accent[sel]=1
  accent=np.maximum(accent,np.maximum(1-smooth(x,.18,.23),smooth(x,.77,.82)))
  accent=ndi.gaussian_filter(accent,.55)
 elif n==57:
  # Skull primary, crossed forearms secondary; there is a gap between them.
  lab,k=ndi.label(a>100); sizes=np.bincount(lab.ravel()); sizes[0]=0; skull=lab==sizes.argmax(); pieces=(a>100)&~skull
  accent=(ndi.distance_transform_edt(~pieces)<ndi.distance_transform_edt(~skull)).astype(float)
 elif n==78:
  # Dark radiation sectors are real pigment, not black contours. Protect only the rim.
  rad=np.sqrt(((x-.5)/.5)**2+((y-.5)/.5)**2)
  dark=1-smooth(g,76,121)
  accent=dark*(1-smooth(rad,.80,.91))
  ink=dark*smooth(rad,.80,.91)
 # Keep structural ink neutral; paint accent from original chroma takes precedence over black protection.
 p=np.uint8(np.rint(np.clip(ink,0,1)*255)); p[~v]=0
 s=np.uint8(np.rint(np.clip(accent,0,1)*(255-p))); s[~v]=0
 m=np.where(v,255-p.astype(int)-s.astype(int),0).astype(np.uint8)
 return m,s,p

def colorize(neutral, masks, primary,secondary):
 g=neutral[:,:,0].astype(np.float32); a=neutral[:,:,3]; m,s,p=[x.astype(np.float32)/255 for x in masks]
 def shade(col,w):
  c=np.array(ImageColor.getrgb(col),dtype=np.float32)
  # Role-relative exposure: preserves texture, avoids turning originally dark accent into black.
  good=(w>.7)&(a>160); mid=float(np.median(g[good])) if good.any() else 140.
  delta=np.clip((g-mid)/max(65,mid),-.85,.8)
  return c[None,None,:]*(1+np.minimum(delta,0)[:,:,None]*.83)+(255-c)[None,None,:]*np.maximum(delta,0)[:,:,None]*.53
 rgb=shade(primary,m)*m[:,:,None]+shade(secondary,s)*s[:,:,None]+g[:,:,None]*p[:,:,None]
 return np.dstack((np.uint8(np.rint(np.clip(rgb,0,255))),a))

def apply_painted(banner,shape,wear,paint,geo,team_colors,width_fraction=.68, placement=None, *, neutral_fallback=True, diagnostics=None):
 f,t,l,h,a=shape; arr=np.array(banner); before=arr.copy(); yy,xx=np.where(f>240)
 x0,x1=np.percentile(xx,[1,99]); y0,y1=np.percentile(yy,[1,99]); cx=(x0+x1)/2;cy=y0+.40*(y1-y0)
 im=Image.fromarray(paint); im=im.crop(im.getchannel('A').getbbox()); k=min(width_fraction*(x1-x0)/im.width,.40*(y1-y0)/im.height)
 if placement is None:
  iw,ih=max(1,round(im.width*k)),max(1,round(im.height*k)); left,top=round(cx-iw/2),round(cy-ih/2)
 else:
  left,top,iw,ih=placement
 im=im.resize((iw,ih),RES)
 full=Image.new('RGBA',(1024,1024)); full.paste(im,(left,top))
 rgba=np.asarray(full,dtype=np.float32); alpha=rgba[:,:,3]/255; prem=rgba[:,:,:3]*alpha[:,:,None]
 relief=ndi.gaussian_filter(l,4); gy,gx=np.gradient(relief); Y,X=np.indices(f.shape,dtype=np.float32); coords=[Y+np.clip(gy*.8,-2,2),X+np.clip(gx*.8,-2,2)]
 alpha=ndi.map_coordinates(alpha,coords,order=1,mode='constant'); prem=np.stack([ndi.map_coordinates(prem[:,:,i],coords,order=1,mode='constant') for i in range(3)],axis=2)
 rgb=np.divide(prem,alpha[:,:,None],out=np.zeros_like(prem),where=alpha[:,:,None]>1e-6)
 q=l/128; sh=np.minimum(q,1)**.90; hi=np.maximum(q-1,0)
 rgb=np.clip(rgb*sh[:,:,None]+(255-rgb)*(.40*hi[:,:,None]),0,255)
 ha=h[:,:,3].astype(np.float32); textile=np.divide(arr[:,:,:3].astype(np.float32)*a[:,:,None]-h[:,:,:3]*ha[:,:,None],f[:,:,None],out=np.zeros_like(rgb),where=f[:,:,None]>0); textile=np.clip(textile,0,255)
 micro=l-ndi.gaussian_filter(l,1.2); strength=np.clip(.96+.004*micro,.79,.99)*(wear.astype(np.float32)/255)**.55*np.clip(1-t/np.maximum(f,1),0,1)
 # Two painted strokes: outer contrasts with cloth, inner with nearest pigment.
 core=alpha>.45; dist,idx=ndi.distance_transform_edt(~core,return_indices=True)
 c1,c2=[np.array(ImageColor.getrgb(c),dtype=np.float32) for c in team_colors]
 def shade(c): return np.clip(c*sh[:,:,None]+(255-c)*(.40*hi[:,:,None]),0,255)
 c1,c2=shade(c1),shade(c2); weights=np.array([.2126,.7152,.0722],dtype=np.float32)
 bg=ndi.gaussian_filter(textile@weights,1.5); y1,y2=c1@weights,c2@weights
 outer=np.where((np.abs(y1-bg)>=np.abs(y2-bg))[:,:,None],c1,c2)
 near=(rgb@weights)[tuple(idx)]
 inner=np.where((np.abs(y1-near)>=np.abs(y2-near))[:,:,None],c1,c2)
 # H04: conditional neutral pigment. Contrast is a luma proxy, not a visibility guarantee.
 sample=(dist>=4.5)&(dist<=6.5)&(f>=220)&(t<20)&(alpha<.15)&(strength>.25)
 available=np.maximum(np.abs(y1-bg),np.abs(y2-bg))
 weak_fraction=float(np.mean(available[sample]<42)) if sample.any() else 0.
 palette_gap=abs(float(np.array(ImageColor.getrgb(team_colors[0]))@weights)-float(np.array(ImageColor.getrgb(team_colors[1]))@weights))
 use_neutral=bool(neutral_fallback and sample.sum()>=24 and weak_fraction>=.60 and palette_gap<60)
 neutral_choice=None
 if use_neutral:
  # Select one neutral ink per emblem against textile and nearest pigment.
  scores=[]
  for value in (38,224):
   ink=shade(np.full(3,value,dtype=np.float32)); yl=ink@weights
   score=np.minimum(np.abs(yl-bg),np.abs(yl-near))[sample]
   scores.append(float(np.percentile(score,25)))
  neutral_choice=(38,224)[int(scores[1]>scores[0])]
  outer=shade(np.full(3,neutral_choice,dtype=np.float32))
 ring=np.clip((8-dist)/1.5,0,1)*(1-alpha)*strength
 inner_ring=np.clip(((2.8 if use_neutral else 4.1)-dist)/1.25,0,1)*(1-alpha)*strength
 if diagnostics is not None:
  diagnostics.update(neutral_used=use_neutral,neutral_value=neutral_choice,weak_fraction=weak_fraction,palette_luma_gap=palette_gap,edge_sample_pixels=int(sample.sum()))
 textile=textile*(1-ring[:,:,None])+outer*ring[:,:,None]
 textile=textile*(1-inner_ring[:,:,None])+inner*inner_ring[:,:,None]
 mix=alpha*strength
 textile=textile*(1-mix[:,:,None])+rgb*mix[:,:,None]
 composed=np.divide(textile*f[:,:,None]+h[:,:,:3]*ha[:,:,None],a[:,:,None],out=np.zeros_like(rgb),where=a[:,:,None]>0)
 affected=((mix>0)|(ring>0))&(f>0); arr[affected,:3]=np.rint(np.clip(composed,0,255))[affected].astype('uint8')
 if diagnostics is not None:
  delta=np.abs((arr[:,:,:3]@weights)[sample]-(before[:,:,:3]@weights)[sample]); diagnostics['edge_mean_luma_delta']=float(delta.mean()) if delta.size else None
  diagnostics['edge_median_luma_delta']=float(np.median(delta)) if delta.size else None
 assert np.array_equal(arr[:,:,3],before[:,:,3]) and np.array_equal(arr[f==0],before[f==0]) and np.array_equal(arr[~affected],before[~affected])
 return Image.fromarray(arr),int(affected.sum())

def paste(c,im,x,y,w,h):
 im=im.copy(); im.thumbnail((w,h),RES); c.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2),im if im.mode=='RGBA' else None)

def run(data,root):
 ev=root/EV; ev.mkdir(parents=True,exist_ok=True); script=root/'scripts/teams/banners';script.mkdir(parents=True,exist_ok=True)
 if Path(__file__).resolve()!=(script/'recolor_emblems_r03.py').resolve(): shutil.copyfile(__file__,script/'recolor_emblems_r03.py')
 backup=data/'BB-bannieres-sauvegarde-complete-2026-12-07.zip'; z=zipfile.ZipFile(backup); work=root.parent/'r03-pilot02-input';work.mkdir(exist_ok=True)
 for p in z.namelist():
  if p.startswith(BASE+'/shapes/') and p.split('/')[-1] in ['base.png','fabric-mask.png','trim-mask.png','lighting.png','hardware.png','wear-mask.png'] or p.startswith(BASE+'/motifs/') or p=='scripts/teams/banners/motifs.py': z.extract(p,work)
 spec=importlib.util.spec_from_file_location('motifs',work/'scripts/teams/banners/motifs.py'); motifs=importlib.util.module_from_spec(spec);spec.loader.exec_module(motifs)
 combos=[('b01','m01','#78302e','#dac39a'),('b02','m03','#304e75','#d4ad54'),('b04','m09','#3c5a3d','#ded3b6')]
 banners=[]
 for b,m,c1,c2 in combos:
  folder=work/BASE/'shapes'/b; sh=motifs.load_shape(folder); wear=np.array(Image.open(folder/'wear-mask.png').convert('L')); geo=motifs.geometry(sh[0],sh[3],sh[2],b); mo=motifs.load_motif(work/BASE/'motifs'/f'{m}.json'); ban=motifs.render(sh,mo,c1,c2,geo=geo,wear=wear,shape_id=b); banners.append((sh,wear,geo,ban,c1,c2,b,m))
 rec=[]; images=[]; renders=[]
 for n,label in IDS.items():
  e=f'e{n:03}'; plate=1 if n<=16 else 2 if n<=32 else 3 if n<=48 else 4 if n<=58 else 5; f=f'{BASE}/emblems/{e}/'; folder=root/f;folder.mkdir(parents=True,exist_ok=True)
  with zipfile.ZipFile(data/f'BB-P{plate:02}-emblemes-peints-N02.zip') as nz:
   raw=nz.read(f+'emblem.png'); d=next(x for x in nz.namelist() if 'role-drafts/' in x and x.endswith('/'+e+'.png')); draft=np.array(image(nz,d).convert('L')); neutral=np.array(Image.open(io.BytesIO(raw)).convert('RGBA'))
  orig=np.array(image(z,f+'cutout.png').convert('RGBA')); assert np.array_equal(neutral[:,:,3],orig[:,:,3]); assert np.array_equal(neutral[:,:,0],neutral[:,:,1]) and np.array_equal(neutral[:,:,1],neutral[:,:,2]); assert draft.shape==neutral.shape[:2]
  masks=roles(n,orig,neutral,draft); a=neutral[:,:,3]; assert np.array_equal(sum(x.astype(int) for x in masks),np.where(a>0,255,0)); folder.joinpath('emblem-neutral.png').write_bytes(raw)
  for name,mask in zip(['primary','secondary','protected'],masks): Image.fromarray(mask).save(folder/f'mask-{name}.png',optimize=True)
  colors=[('#dac39a','#78302e'),('#d4ad54','#304e75')]; paints=[colorize(neutral,masks,*c) for c in colors]; assert all(np.array_equal(p[:,:,3],a) for p in paints)
  # Store illustrative preview under evidence, not in production directories.
  previews=ev/'r03-pilot-02-previews';previews.mkdir(exist_ok=True); Image.fromarray(paints[0]).save(previews/f'{e}-preview-duo.png')
  meta={'id':e.upper(),'stage':'R03-PILOT-02','status':'candidate','neutral_sha256':sha(raw),'mask_semantics':'Relative role weights, sum=255 on alpha>0, 0 outside. Multiply by source alpha once at composition.','roles':['primary','secondary','protected'],'weighted_coverage':{name:round(float((mask.astype(float)*a).sum()/255/a.sum()),4) for name,mask in zip(['primary','secondary','protected'],masks)},'alpha_matches_d02':True,'gray_exact':True,'masks_partition_exact':True,'preview_alpha_exact':True}
  folder.joinpath('meta.json').write_text(json.dumps(meta,indent=2)+'\n'); rec.append(meta)
  images.append((e,label,Image.fromarray(neutral),*[Image.fromarray(x).convert('RGB') for x in masks],*[Image.fromarray(x) for x in paints]))
  row=[]
  for sh,wear,geo,ban,c1,c2,b,m in banners:
   # Swap paint roles relative to team colours for a dark primary field (documented display choice).
   paint=colorize(neutral,masks,c2,c1); comp,changed=apply_painted(ban,sh,wear,paint,geo,(c1,c2)); assert changed>0
   comp.save(previews/f'{e}-{b}-{m}.png',optimize=True);row.append(comp); meta.setdefault('tests',[]).append({'shape':b,'motif':m,'changed_pixels':changed,'alpha_exact':True,'nontextile_exact':True})
  folder.joinpath('meta.json').write_text(json.dumps(meta,indent=2)+'\n');renders.append((e,label,row))
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20); title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',30)
 for theme,bg,fg in [('clair','#e8e4dc','#232323'),('sombre','#292b30','#efefef')]:
  c=Image.new('RGB',(1400,4*282+65),bg); d=ImageDraw.Draw(c);d.text((20,15),'BB — R03-PILOT-02 | Peinture recolorée (2 palettes)',font=title,fill=fg)
  for i,(e,label,neut,ma,mb,mp,p1,p2) in enumerate(images):
   x=i%2*700;y=65+i//2*282; d.text((x+350,y+13),e.upper()+' · '+label,font=font,fill=fg,anchor='mm');
   for j,(im,lab) in enumerate([(neut,'N02'),(p1,'Ivoire / rouge'),(p2,'Or / bleu')]): paste(c,im,x+j*230,y+32,224,210);d.text((x+j*230+115,y+255),lab,font=font,fill=fg,anchor='mm')
  c.save(ev/f'r03-pilot-02-{theme}.jpg',quality=94,subsampling=0)
 c=Image.new('RGB',(1200,8*195+55),'#e8e4dc'); d=ImageDraw.Draw(c); d.text((20,10),'BB — R03-PILOT-02 | Masques relatifs A / B / protégé',font=title,fill='#232323')
 for i,(e,label,neut,ma,mb,mp,p1,p2) in enumerate(images):
  y=55+i*195;d.text((10,y+5),e.upper()+' · '+label,font=font,fill='#232323')
  for j,(im,lab) in enumerate([(neut,'N02'),(ma,'A'),(mb,'B'),(mp,'Protégé')]):paste(c,im,j*300,y+30,288,142);d.text((j*300+150,y+180),lab,font=font,fill='#232323',anchor='mm')
 c.save(ev/'r03-pilot-02-masques.jpg',quality=94,subsampling=0)
 c=Image.new('RGB',(1440,4*375+60),'#26282c');d=ImageDraw.Draw(c);d.text((20,12),'BB — R03-PILOT-02 | 24 assemblages Pillow sur R02 / C02',font=title,fill='white')
 for i,(e,label,row) in enumerate(renders):
  x=i%2*720;y=60+i//2*375;d.text((x+360,y+12),e.upper()+' · '+label,font=font,fill='white',anchor='mm')
  for j,im in enumerate(row):paste(c,im.crop(im.getchannel("A").getbbox()),x+j*240,y+30,236,315);d.text((x+j*240+120,y+352),combos[j][0].upper()+' / '+combos[j][1].upper(),font=font,fill='white',anchor='mm')
 c.save(ev/'r03-pilot-02-assemblages.jpg',quality=94,subsampling=0)
 report={'stage':'R03-PILOT-02','status':'candidate','count':len(rec),'checks':{'neutral_exact':8,'alpha_preserved':8,'relative_masks_partition_exact':8,'banner_alpha_and_nontextile_exact':24},'notes':['E078 est le symbole nucléaire, E068 le masque à gaz.','Pas de changement des fichiers N02 ni des moteurs C02.','Les masques sont relatifs, pas des alphas indépendants.','Les aperçus inversent les deux couleurs de peinture par rapport au textile pour les palettes testées.','Double liseré adaptatif (8 px extérieur, 4,1 px intérieur sur canevas 1024), deux couleurs équipe uniquement, appliqué au rendu sans modification des PNG. Contraste à valider sur les motifs complexes.','Les variantes ne sont pas incluses dans ce pilote.'],'results':rec}
 (ev/'rapport-r03-pilot-02.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n'); print(json.dumps(report['checks']));print([(r['id'],r['weighted_coverage']) for r in rec])
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]))
