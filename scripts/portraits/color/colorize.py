from pathlib import Path
import argparse,json,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from prototype import PALETTE,recolor,mask_for,sha
VERSIONS=['C01','C02','C03','C04','C05','C06-v2','C07-v4','C08-v8','C09','C10-v2','C11','C12-v6','C13']
def candidate_mask(a,v):
 m=mask_for(a,v); y,x=np.indices(m.shape); r,g,b=a[:,:,:3].astype(float).transpose(2,0,1)
 # Preserve probable skin in shaved regions; masks remain candidates pending visual review.
 if v in ('C01','C03','C09'):
  region=np.ones(m.shape,bool) if v=='C01' else ((x<218)|(x>294))&(y>155) if v=='C03' else (y<155)
  skin=(r>105)&(g>65)&(g/r.clip(1)>.38)&(b/r.clip(1)>.20)
  m[region&skin]=0
 return m

def tint(a,m,name):
 if name!='Poivre et sel': return recolor(a,m,PALETTE[name])
 # Coherent elongated locks, rather than a repeating fine checker pattern. Not actual strand segmentation.
 y,x=np.indices(m.shape); rng=np.random.default_rng(42)
 field=Image.fromarray(rng.integers(0,256,(24,64),dtype=np.uint8)).resize((512,512),Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(2))
 f=np.asarray(field,dtype=float); w=np.clip((f-115)/55,0,1)*.85
 dark=recolor(a,m,'514B45'); grey=recolor(a,m,'C3C4C5'); result=dark.copy(); result[:,:,:3]=np.rint(dark[:,:,:3]*(1-w[:,:,None])+grey[:,:,:3]*w[:,:,None]).astype('uint8');result[m==0]=a[m==0];return result

def main():
 p=argparse.ArgumentParser();p.add_argument('--assets',type=Path,required=True);p.add_argument('--faces',type=Path,required=True);p.add_argument('--out',type=Path,required=True);args=p.parse_args(); A,F,O=args.assets,args.faces,args.out
 masks=O/'assets/portraits/species/human/male/masks/hair/color-candidates'; reports=O/'_bmad-output/test-artifacts/portraits/color'; masks.mkdir(parents=True,exist_ok=True);reports.mkdir(parents=True,exist_ok=True)
 bp=F/'base/human-male-base-original.png'; digest=sha(bp);assert digest=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
 base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
 paths=[F/'parts'/folder/(id+'-layer.png') for folder,id in [('eyebrows','S01'),('eyes','E01'),('noses','N01'),('mouths','B10')]]; hashes={str(p):sha(p) for p in paths}
 for path in paths: base.alpha_composite(Image.open(path).convert('RGBA'))
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16) if Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf').exists() else ImageFont.load_default(); tests=[]; summaries=[]; overview=Image.new('RGB',(5*240,3*268),'#f4f2ee'); od=ImageDraw.Draw(overview)
 for j,v in enumerate(VERSIONS):
  path=A/'parts/hair'/(v+'-layer.png');before=sha(path);a=np.array(Image.open(path));assert a.shape==(512,512,4);m=candidate_mask(a,v);assert not np.any((m>0)&(a[:,:,3]==0));Image.fromarray(m).save(masks/(v+'-color-mask.png'));sheet=Image.new('RGB',(4*270,4*290),'#f4f2ee');d=ImageDraw.Draw(sheet); orig=base.copy();orig.alpha_composite(Image.fromarray(a));original=np.array(orig)
  for i,name in enumerate(PALETTE):
   b=tint(a,m,name);assert np.array_equal(a[:,:,3],b[:,:,3]);assert np.array_equal(a[m==0],b[m==0]); c=base.copy();c.alpha_composite(Image.fromarray(b));diff=np.any(np.array(c)!=original,axis=2);assert not np.any(diff&(m==0)); crop=c.crop((80,45,432,397)).resize((256,256),Image.Resampling.LANCZOS);x=i%4*270;y=i//4*290;sheet.paste(crop,(x+7,y),crop);d.text((x+10,y+260),name,fill='black',font=font);tests.append({'hair':v,'color':name,'alpha_unchanged':True,'outside_mask_changed':0,'changed_pixels':int(diff.sum())})
   if name=='Poivre et sel':
    xx=j%5*240;yy=j//5*268;overview.paste(crop.resize((232,232)),(xx+4,yy));od.text((xx+8,yy+237),v,fill='black',font=font)
  assert sha(path)==before;summaries.append({'hair':v,'sha256':before,'mask_pixels':int((m>0).sum()),'excluded_pixels':int(((a[:,:,3]>0)&(m==0)).sum())});sheet.save(reports/(v+'-palette.png'))
 assert sha(bp)==digest and all(sha(Path(p))==h for p,h in hashes.items());overview.save(reports/'poivre-et-sel.png');(reports/'audit.json').write_text(json.dumps({'base_sha256':digest,'tests':tests,'masks':summaries,'scope':'Exploratory; no semantic skin certification, eyebrow sync or game runtime integration. Salt and pepper is procedural grouped variation, not actual strand segmentation.'},ensure_ascii=False,indent=2));(O/'scripts/portraits/color/palette.json').write_text(json.dumps(PALETTE,ensure_ascii=False,indent=2));print(len(tests),'tests passed')
if __name__=='__main__':main()
