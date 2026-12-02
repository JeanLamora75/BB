from pathlib import Path
import argparse,json,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from colorize import tint, VERSIONS, PALETTE,sha

def resolve_colors(hair, eyebrows=None, facial_hair=None):
    """None inherits hair; explicit palette names override independently."""
    result={'hair':hair,'eyebrows':hair if eyebrows is None else eyebrows,'facial_hair':hair if facial_hair is None else facial_hair}
    if any(v not in PALETTE for v in result.values()): raise ValueError('Unknown palette color')
    return result

def load(p):
    im=Image.open(p); assert im.mode=='RGBA' and im.size==(512,512),p
    return np.array(im)

def check(a,b,m):
    assert np.array_equal(a[:,:,3],b[:,:,3]); assert np.array_equal(a[m==0],b[m==0]); assert not np.any((m>0)&(a[:,:,3]==0))

def main():
    p=argparse.ArgumentParser();p.add_argument('--assets',type=Path,required=True);p.add_argument('--faces',type=Path,required=True);p.add_argument('--masks',type=Path,required=True);p.add_argument('--out',type=Path,required=True);q=p.parse_args();A,F,M,O=q.assets,q.faces,q.masks,q.out
    reports=O/'_bmad-output/test-artifacts/portraits/color-sync';reports.mkdir(parents=True,exist_ok=True)
    dest=O/'assets/portraits/species/human/male/masks/eyebrows/color-candidates';dest.mkdir(parents=True,exist_ok=True)
    bp=F/'base/human-male-base-original.png'; hashes={bp:sha(bp)};assert hashes[bp]=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
    base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
    for folder,id in [('eyes','E01'),('noses','N01'),('mouths','B10')]:
        path=F/'parts'/folder/(id+'-layer.png'); hashes[path]=sha(path);base.alpha_composite(Image.fromarray(load(path)))
    eyes=load(F/'parts/eyes/E01-layer.png'); brows={}; tests=[]; summaries=[]
    for i in range(1,11):
        id=f'S{i:02}';path=F/'parts/eyebrows'/(id+'-layer.png');hashes[path]=sha(path);a=load(path);mp=F/'masks/eyebrows'/(id+'-color-mask.png')
        if mp.exists():
            hashes[mp]=sha(mp);m=np.array(Image.open(mp).convert('L'));origin='existing mask copied'
        else:
            m=np.where(a[:,:,3]>0,255,0).astype('uint8');origin='candidate alpha support; semantic review required'
        assert m.shape==(512,512);assert not np.any((m>0)&(a[:,:,3]==0));Image.fromarray(m).save(dest/(id+'-color-mask.png'))
        variants={}
        for name in PALETTE:
            b=tint(a,m,name);check(a,b,m);variants[name]=b;tests.append({'brow':id,'color':name,'outside_mask_changed':0,'alpha_unchanged':True})
        brows[id]=(a,m,variants);summaries.append({'brow':id,'mask_origin':origin,'source_sha256':hashes[path],'mask_pixels':int((m>0).sum()),'overlap_opaque_eyes_E01':int(((a[:,:,3]>0)&(eyes[:,:,3]==255)).sum())})
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16) if Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf').exists() else ImageFont.load_default()
    def compose(h,b):
        c=base.copy();c.alpha_composite(Image.fromarray(b));c.alpha_composite(Image.fromarray(h));return c
    def sheet(items, path, cols=4):
        canvas=Image.new('RGB',(cols*270,((len(items)+cols-1)//cols)*292),'#f4f2ee');d=ImageDraw.Draw(canvas)
        for i,(label,c) in enumerate(items):
            x=i%cols*270;y=i//cols*292;crop=c.crop((80,45,432,397)).resize((256,256),Image.Resampling.LANCZOS);canvas.paste(crop,(x+7,y),crop);d.text((x+8,y+258),label,fill='black',font=font)
        canvas.save(path)
    sync=[]; examples=[]; independent=[]; a_b,m_b,bv=brows['S01']
    for v in VERSIONS:
        hp=A/'parts/hair'/(v+'-layer.png');mp=M/(v+'-color-mask.png');hashes[hp]=sha(hp);hashes[mp]=sha(mp);a=load(hp);m=np.array(Image.open(mp).convert('L'));orig=np.array(compose(a,a_b));items=[]
        for name in PALETTE:
            cfg=resolve_colors(name);h=tint(a,m,cfg['hair']);b=bv[cfg['eyebrows']];check(a,h,m);c=compose(h,b);delta=np.any(np.array(c)!=orig,axis=2);assert not np.any(delta&((m==0)&(m_b==0)));sync.append({'hair':v,'brow':'S01','color':name,'outside_union_changed':0});items.append((name,c))
            if name in ('Noir','Blond doré','Gris argenté','Violet') and v in ('C02','C07-v4','C10-v2','C11'):examples.append((v+' / '+name,c))
        sheet(items,reports/(v+'-synchronized.png'))
        if v=='C07-v4':
            for hc,bc in [('Noir','Noir'),('Noir','Gris argenté'),('Blond doré','Blond doré'),('Blond doré','Brun foncé'),('Violet','Violet'),('Violet','Noir')]:
                cfg=resolve_colors(hc,bc);h=tint(a,m,cfg['hair']);b=bv[cfg['eyebrows']];c=compose(h,b);assert not np.any(np.any(np.array(c)!=orig,axis=2)&(m==0)&(m_b==0));independent.append((hc+' / '+bc,c))
    sheet(examples,reports/'synchronisation.png');sheet(independent,reports/'couleurs-independantes.png',2)
    # all eyebrow pairs as isolated assets, not a claim of geometric compatibility with every eye pair
    grid=Image.new('RGB',(16*108,10*48+34),'#f4f2ee');d=ImageDraw.Draw(grid)
    for j,(id,(a,m,variants)) in enumerate(brows.items()):
        for i,(name,b) in enumerate(variants.items()):
            crop=Image.fromarray(b).crop((195,182,317,216)).resize((100,28),Image.Resampling.LANCZOS);x=i*108;y=j*48+34;grid.paste(crop,(x,y),crop);d.text((x+2,y+28),id,fill='black')
            if j==0:d.text((x+2,5),name,fill='black')
    grid.save(reports/'sourcils-160.png')
    assert all(sha(p)==h for p,h in hashes.items());assert resolve_colors('Noir','Blond doré')['eyebrows']=='Blond doré';assert resolve_colors('Noir')['facial_hair']=='Noir'
    (reports/'audit.json').write_text(json.dumps({'base_sha256':hashes[bp],'source_integrity':True,'eyebrow_tests':tests,'synchronized_tests':sync,'independent_examples':len(independent),'masks':summaries,'scope':'Candidate masks; no full eye/brow geometry audit, semantic skin certification, facial hair recoloring or game runtime integration. S07/S10 use alpha support only. No generated imagery.'},ensure_ascii=False,indent=2))
    print(len(tests),len(sync),len(independent))
if __name__=='__main__':main()
