"""R02 first exploratory BB-GFX V2 map; immutable Git sources, Pillow composition."""
import argparse, hashlib, io, json
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt, label
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps, ImageFont
from scripts.world.v2.ter01 import exact_commit
from scripts.portraits.v2.resolver import _blob, _json_blob
from scripts.world.v2.terrain_pilot_r3 import terrain_plane, noise

MANIFEST = 'scripts/world/v2/manifests/r02-p01-r2.json'
def sha(b): return hashlib.sha256(b).hexdigest()
def js(raw): return json.loads(raw.decode().split('=',1)[1].strip().rstrip(';'))
def run(commit,out,pct):
    root=Path('.')
    exact_commit(root,commit)
    m=_json_blob(root,commit,MANIFEST)
    cat=_json_blob(root,commit,m['catalogue'])
    source=cat['sourceCommit']; exact_commit(root,source)
    assert source==m['sourceCommit']
    data={}; evidence={}
    for res in cat['resources']:
        p=res['path']; b=_blob(root,source,p)
        assert hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==res['gitBlobSha']
        data[p]=b; evidence[p]={'sha256':sha(b),'gitBlobSha':res['gitBlobSha']}
    def im(p): return Image.open(io.BytesIO(data[p])).convert('RGBA')
    def find(prefix): return next(p for p in data if Path(p).name.startswith(prefix))
    geo_raw=data[m['geometryPath']]
    geo=json.loads(geo_raw.decode().split('export const pilot = ',1)[1].split(';',1)[0])
    ids=next(r['territoryIds'] for r in geo['regions'] if r['regionId']=='R02')
    assert set(ids)=={'ID','MT','WY','UT','CO'}
    asset=json.loads(data[m['runtimeManifest']])['assets'][m['runtimeAsset']]
    basepath='lab/world/assets/'+asset['path']
    assert sha(data[basepath])==asset['sha256']
    old=im(basepath); w,h=old.size
    assert (w,h)==(asset['width'],asset['height'])
    a,b,c,d,e,f=asset['transform']
    def pt(p): return (a*p['x']+c*p['y']+e,b*p['x']+d*p['y']+f)
    masks={k:Image.new('1',(w,h)) for r in geo['regions'] for k in r['territoryIds']}
    for s in geo['surfaces']:
        k=s['territoryId']
        if k not in masks: continue
        shape=Image.new('1',(w,h))
        for ring in s['rings']:
            one=Image.new('1',(w,h)); ImageDraw.Draw(one).polygon([pt(p) for p in ring],fill=1)
            shape=ImageChops.logical_xor(shape,one)
        masks[k]=ImageChops.logical_or(masks[k],shape)
    masks={k:v for k,v in masks.items() if v.getbbox()}
    visible_ids=list(masks)
    selected=Image.new('1',(w,h))
    for k in ids: selected=ImageChops.logical_or(selected,masks[k])
    selected_lm=np.asarray(selected.convert('L'))>0
    assert any(k not in ids for k in visible_ids)
    land=Image.new('1',(w,h))
    for mask in masks.values(): land=ImageChops.logical_or(land,mask)
    land=land.convert('L'); lm=np.asarray(land)>0
    assert lm.any()
    official_land=land.copy(); official_lm=lm.copy()
    # Graphic support only: close narrow gaps, not gameplay polygons.
    # Explicit polygon interior rings remain protected.
    holes=Image.new('1',(w,h))
    for sf in geo['surfaces']:
        for ring in sf['rings'][1:]:
            ImageDraw.Draw(holes).polygon([pt(p) for p in ring],fill=1)
    hole_lm=(np.asarray(holes)>0)&~official_lm
    # Restrict additions to narrow inter-island gaps. Compute distances to the
    # two closest distinct original land components, not the outer coastline.
    components,ncomp=label(official_lm)
    d1=np.full((h,w),np.inf); d2=d1.copy()
    nearest=np.zeros((h,w),np.int16)
    for k in range(1,ncomp+1):
        dk=distance_transform_edt(components!=k)
        better=dk<d1
        d2=np.where(better,d1,np.minimum(d2,dk))
        nearest=np.where(better,k,nearest)
        d1=np.minimum(d1,dk)
    # Opposing-shore distance approximates local original channel width.
    # Limit the operation to gaps up to 100 px and retain a central channel.
    radius=int(m['visualGapRadiusPx']); pad=radius+2
    padded=np.pad(official_lm,pad,mode='edge')
    expanded=distance_transform_edt(~padded)<=radius
    closed=(distance_transform_edt(expanded)>radius)[pad:-pad,pad:-pad]
    eligible=closed & ~official_lm & ~hole_lm & ((d1+d2)<=2*radius)
    target=eligible & (d1 <= (pct/200.0)*(d1+d2))
    # No merging: retain at least a one-pixel water separator between owners.
    from scipy.ndimage import maximum_filter, minimum_filter
    border=maximum_filter(nearest,size=3)!=minimum_filter(nearest,size=3)
    lm=official_lm | (target & ~border)
    assert label(lm)[1]==ncomp, 'Archipelago topology changed'
    added=lm & ~official_lm
    assert added.any() and not np.any(official_lm & ~lm)
    assert not np.any(added & hole_lm)
    land=Image.fromarray(np.uint8(lm)*255)
    gap_mask=Image.fromarray(np.uint8(added)*255)
    # No hydrographic inference from historical RGB: retain only explicit geometry holes.
    old_components=label(official_lm)[1]; new_components=label(lm)[1]
    refraw=data['assets/world/maps/inland-r2.png']
    reference_ok=sha(refraw)==m['referenceSha256']
    # The pilot reference is not transplanted geographically. Record its integrity.
    rng=np.random.default_rng(m['seed'])
    X=(np.arange(w,dtype=np.float32)[None,:]-e)/a
    Y=(np.arange(h,dtype=np.float32)[:,None]-f)/d
    def field(points):
        return np.maximum.reduce([amp*np.exp(-.5*(((X-x)/sx)**2+((Y-y)/sy)**2)) for x,y,sx,sy,amp in points])
    ridge=field([(302,170,24,43,1),(353,218,25,48,1),(390,285,30,40,.9),(399,355,23,48,1),(374,420,32,28,1)])
    arid=field([(348,334,27,42,1),(414,263,27,26,.8),(337,393,25,22,.8)])
    plains=field([(503,155,38,43,1),(511,359,32,49,1),(492,437,39,29,.9)])
    n=noise(rng,(20,18),(w,h))
    scores=np.stack([.45+.7*plains+.13*n,.2+1.12*ridge-.38*arid+.12*n,.1+.9*ridge**3+.2*n,.18+1.2*arid-.3*ridge+.12*n])
    weights=np.exp((scores-scores.max(axis=0))/.16); weights/=weights.sum(axis=0)
    rgb=np.zeros((h,w,3),np.float32)
    for i,prefix in enumerate(['TER01-A-R2-1024','TER02-A-1024','TER03-A-1024','TER04-A-1024']):
        rgb+=terrain_plane(im(find(prefix)),w,h,137*i,384)*weights[i,...,None]
    surface=Image.fromarray(np.uint8(np.clip(rgb,0,255))).convert('RGBA')
    watermask=Image.fromarray(np.uint8(hole_lm)*255)
    allowed=land.copy()
    terrain=old.copy(); terrain.paste(surface,(0,0),allowed)
    # Reserve destination and route corridors from illustration placement.
    safe=official_land.copy(); dr=ImageDraw.Draw(safe)
    dest=[p for p in geo['destinations'] if p['territoryId'] in visible_ids and 0<=pt(p)[0]<w and 0<=pt(p)[1]<h]
    for p in dest:
        x,y=pt(p); dr.ellipse((x-19,y-19,x+19,y+19),fill=0)
    lines=[]
    for rid in ['R01','R02','R03','R04','R05']:
        roads=js(data[f'lab/world/assets/roads/{rid}.mjs']); nodes={n['id']:n for n in roads['nodes']}
        for seg in roads['segments']:
            if seg['from'] in nodes and seg['to'] in nodes:
                line=[pt(nodes[seg['from']]),pt(nodes[seg['to']])]
                if max(p[0] for p in line)<0 or min(p[0] for p in line)>=w or max(p[1] for p in line)<0 or min(p[1] for p in line)>=h: continue
                lines.append(line); dr.line(line,fill=0,width=9)
    safe=np.asarray(safe.filter(ImageFilter.MinFilter(5)))>0
    layers={k:Image.new('RGBA',(w,h)) for k in ['relief','vegetation']}
    occ=np.zeros((h,w),bool); records=[]
    sprites={}
    for p in data:
        if '/mountains/REL' in p or '/hills/REL' in p or '/vegetation/VEG' in p:
            pic=im(p); alpha=pic.getchannel('A'); bbox=alpha.point(lambda x:255 if x>16 else 0).getbbox()
            assert bbox and alpha.getextrema()[0]<255
            sprites[p]=pic.crop(bbox)
    def place(family,prob,count,width_range,layer,overlap):
        keys=[p for p in sprites if Path(p).name.startswith(family)]
        assert keys
        weights=np.maximum(prob,0)*safe
        flat=weights.ravel().astype(np.float64); flat/=flat.sum()
        jobs=[]
        for idx in rng.choice(flat.size,size=count*12,p=flat):
            y,x=divmod(int(idx),w)
            jobs.append((y,x,int(rng.integers(*width_range)),keys[int(rng.integers(len(keys)))]))
        accepted=[]
        for y,x,width,key in jobs:
            sp=sprites[key]; pic=sp.resize((width,max(1,round(sp.height*width/sp.width))),Image.Resampling.LANCZOS)
            xx=x-width//2; yy=y-pic.height//2
            if xx<0 or yy<0 or xx+width>w or yy+pic.height>h: continue
            support=np.asarray(pic.getchannel('A'))>0
            sl=np.s_[yy:yy+pic.height,xx:xx+width]
            if np.any(support&~safe[sl]): continue
            core=np.asarray(pic.getchannel('A'))>90
            if (core&occ[sl]).sum()>max(1,core.sum())*overlap: continue
            occ[sl]|=core
            accepted.append((y,xx,yy,pic,key))
            if len(accepted)>=count: break
        for y,xx,yy,pic,key in sorted(accepted,key=lambda q:q[0]):
            layers[layer].alpha_composite(pic,(xx,yy))
            records.append({'source':key,'layer':layer,'position':[xx,yy],'size':list(pic.size)})
        assert accepted, family
    place('REL01',ridge**3,38,(90,160),'relief',.37)
    place('REL02',ridge*.65+arid*.45,35,(65,115),'relief',.23)
    place('VEG01',ridge**1.4*(1-.65*arid),85,(37,75),'vegetation',.12)
    place('VEG02',np.maximum(.05,ridge*(1-ridge)*2)*(1-arid),20,(32,58),'vegetation',.12)
    place('VEG09',arid+.3*plains,32,(30,65),'vegetation',.12)
    final=terrain.copy()
    for layer in layers.values():
        assert not np.any((np.asarray(layer.getchannel('A'))>0)&~safe)
        final=Image.alpha_composite(final,layer)
    assert np.array_equal(np.asarray(final)[~lm],np.asarray(old)[~lm])
    assert np.array_equal(np.asarray(final)[np.asarray(watermask)>0],np.asarray(old)[np.asarray(watermask)>0])
    # Routes, state outlines and markers are review-only, kept separate from background.
    review=final.copy(); overlay=Image.new('RGBA',(w,h)); draw=ImageDraw.Draw(overlay)
    # Do not draw the historical double shoreline as political borders in this graphic review.
    for line in lines: draw.line(line,fill=(73,53,35,210),width=4)
    for line in lines: draw.line(line,fill=(225,191,126,255),width=2)
    for p in dest:
        x,y=pt(p); key='B04-'+p['category']+'01'
        matches=[q for q in data if Path(q).name==key+'.png']
        if not matches: continue
        marker=im(matches[0]); marker.thumbnail((30,30),Image.Resampling.LANCZOS)
        overlay.alpha_composite(marker,(round(x-marker.width/2),round(y-marker.height)))
    review=Image.alpha_composite(review,overlay)
    out.mkdir(parents=True, exist_ok=False)
    for name,pic in [('R02-fond',final),('R02-revue',review),('land-mask',land),('official-land-mask',official_land),('visual-gap-mask',gap_mask),('water-protection',watermask),('terrain',terrain),('layer-relief',layers['relief']),('layer-vegetation',layers['vegetation']),('layer-interactions',overlay)]:
        pic.save(out/(name+'.png'))
    review.convert('RGB').save(out/'R02-apercu.jpg',quality=94)
    proof={'pipeline':m['pipeline'],'executionCommit':commit,'sourceCommit':source,'manifestPath':MANIFEST,'cataloguePath':m['catalogue'],'sources':evidence,'geometrySha256':sha(geo_raw),'transform':asset['transform'],'size':[w,h],'states':ids,'visibleTerritories':visible_ids,'neighborLandPixels':int((official_lm&~selected_lm).sum()),'targetReductionPercent':pct,'visualGapPixels':int(added.sum()),'officialLandPixels':int(official_lm.sum()),'visualLandPixels':int(lm.sum()),'protectedHolePixels':int(hole_lm.sum()),'officialComponents':int(old_components),'visualComponents':int(new_components),'referenceInlandHashMatches':reference_ok,'placements':records,'destinations':len(dest),'roadSegments':len(lines),'outputsSha256':{p.name:sha(p.read_bytes()) for p in out.iterdir()},'artisticStatus':'PENDING_HUMAN','technicalStatus':'CANDIDATE_COMPOSED','compatibilityStatus':'PENDING','notes':'P01-R2 local distance-ratio narrowing target, not a measured uniform width reduction; original land components preserved. Illustrative state-inspired distribution. Exploratory extension, no general BB-GFX certification.'}
    (out/'composition-evidence.json').write_text(json.dumps(proof,indent=2)+'\n')
    print(json.dumps({k:proof[k] for k in ['size','states','referenceInlandHashMatches','destinations','roadSegments','outputsSha256']}))
    print('placements',len(records))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--commit',required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--pct',type=int,choices=[30,45,60],required=True);a=p.parse_args();run(a.commit,a.output,a.pct)
