"""Decorative-only adaptations of immutable WL03 C01/C02-V2/C03-V2/C04-V2 recipes.
No label, destination, lock, group or gameplay drawing. Historical random seeds retained."""
from PIL import Image,ImageOps,ImageDraw,ImageEnhance,ImageChops,ImageFilter
import xml.etree.ElementTree as ET,copy,math,io
import cairosvg,numpy as np
from shapely.geometry import Point,box
from shapely.ops import unary_union
ns='{http://www.w3.org/2000/svg}'
CONFIG_1={
 'R05':{
   'name':'Golfe du Mexique','expected':9,
   'palette':['#bb7a59','#cf996b','#d5b07a','#9cab71'],
   'ornament':'B05-O02',
   'summary':'C02-V2 • 4 territoires • 9 destinations • Ouest aride, côtes humides',
   'territory_assets':{
      'TX':['B02-M06','B02-M06','B02-M07','B02-M03','B03-F03','B03-F01'],
      'LA':['B03-F06','B03-F05','B03-F04','B03-F03','B02-M07'],
      'MS':['B03-F05','B03-F03','B03-F01','B02-M07'],
      'AL':['B03-F05','B03-F03','B03-F01','B02-M07'],
   },
   'manual_labels':{
      'Houston':(38,-5),'Dallas':(-24,-30),'San Antonio':(-38,18),
      'Marfa':(-56,-8),'Alpine':(12,26),'Fort Davis':(-42,-35),
      'New Orleans':(46,-18),'Grand Isle':(44,24),'Poverty Point':(54,-42),
   }
 },
 'R06':{
   'name':'Grands Lacs','expected':6,
   'palette':['#95ad72','#c6b17d','#89a7b0','#cab07a','#b7c697','#9fb4c3','#d1ba8a'],
   'ornament':'B05-O03',
   'summary':'C02-V2 • 7 territoires • 6 destinations • Forêts nordiques et lacs',
   'territory_assets':{
      'MN':['B03-F06','B03-F04','B03-F02','B02-M07','B03-F05'],
      'WI':['B03-F04','B03-F05','B03-F02','B02-M07'],
      'MI':['B03-F06','B03-F04','B03-F02','B02-M07'],
      'IL':['B03-F03','B03-F05','B02-M07','B03-F01'],
      'IN':['B03-F03','B03-F05','B02-M07'],
      'OH':['B03-F03','B03-F05','B02-M07'],
      'IND-01':['B03-F04','B03-F02','B03-F05','B02-M07'],
   },
   'manual_labels':{
      'Chicago':(44,-18),'Springfield':(-44,12),'Galena':(-46,-28),
      'Cairo':(48,18),'Grand Marais':(-44,-18),'Grand Portage':(52,-34),
   }
 },
 'R07':{
   'name':'Centre-Est','expected':0,
   'palette':['#cab27a','#a6b37a','#d3bb8a','#91a36d','#b7c590'],
   'ornament':'B05-O04',
   'summary':'C02-V2 • 5 territoires • 0 destination • Collines et forêts mixtes',
   'territory_assets':{
      'IA':['B03-F03','B03-F05','B02-M07','B03-F01'],
      'MO':['B03-F05','B03-F03','B02-M03','B02-M07'],
      'AR':['B03-F05','B03-F03','B02-M03','B03-F01'],
      'KY':['B03-F05','B03-F03','B02-M03','B03-F01'],
      'TN':['B03-F05','B03-F03','B02-M03','B03-F01'],
   },
   'manual_labels':{}
 }
}
CONFIG_2={
 'R08':{'name':'Sud-Est','expected':7,'palette':['#b2b77b','#d3ac75','#c8ae80','#9baa75','#d2bc86'],'ornament':'B05-O02','summary':'C03-V2 • 5 territoires • 7 destinations • Littoraux et forêts', 'territory_assets':{t:ks for t,ks in [('FL',['B03-F05','B03-F03','B03-F01']),('GA',['B03-F06','B03-F05','B02-M07','B03-F03']),('IND-04',['B03-F03','B03-F01']),('NC',['B02-M03','B03-F05','B03-F04','B02-M07']),('SC',['B03-F05','B03-F03','B02-M07'])]},'manual_labels':{}},
 'R09':{'name':'Atlantique central','expected':0,'palette':['#d0b77f','#aab58a','#cfac79','#b7c195','#bfa781','#a0af79','#cfb77d'],'ornament':'B05-O02','summary':'C03-V2 • 7 territoires • 0 destination • Collines et Appalaches','territory_assets':{t:['B02-M03','B03-F05','B03-F04','B02-M07'] if t in ('PA','VA','WV') else ['B03-F03','B03-F05','B02-M07'] for t in ['DE','IND-03','MD','NJ','PA','VA','WV']},'manual_labels':{}},
 'R10':{'name':'Nord-Est','expected':7,'palette':['#cab181','#b0bc92','#98ad88','#c8b78b','#b6ad78','#d0b58a','#a4ad7e'],'ornament':'B05-O03','summary':'C03-V2 • 7 territoires • 7 destinations • Forêts et reliefs nordiques','territory_assets':{t:['B03-F04','B02-M03','B03-F06','B02-M07','B03-F05'] if t in ('ME','NH','NY','VT') else ['B03-F03','B03-F05','B02-M07'] for t in ['CT','MA','ME','NH','NY','RI','VT']},'manual_labels':{}}
}
CONFIG_3={
 'R11':{'name':'Alaska','expected':3,'palette':['#a9b5b8'],'ornament':'B05-O02','summary':'C04-V2 • 35 surfaces • 3 destinations • Reliefs enneigés et taïga','territory_assets':{'AK':['B02-M05','B02-M05','B02-M04','B03-F04','B02-M05','B03-F06','B02-M05','B03-F04','B02-M04','B03-F02','B02-M05','B02-M07']},'manual_labels':{}},
 'R12':{'name':'Hawaï','expected':3,'palette':['#aeb77a'],'ornament':'B05-O03','summary':'C04-V2 • 10 surfaces • 3 destinations • Reliefs insulaires et végétation','territory_assets':{'HI':['B02-M01','B03-F05','B02-M02','B03-F06','B02-M07','B03-F03','B03-F01']},'manual_labels':{}}
}
def path_data(g):
    if g.geom_type=='Polygon':
        return ' '.join('M '+' L '.join(f'{x:.12g},{y:.12g}' for x,y in a.coords)+' Z' for a in [g.exterior,*g.interiors])
    return ' '.join(path_data(p) for p in g.geoms)
pd=path_data

def early(rid,paths,terr,dest,asset):
    territories=terr
    union={t:unary_union(v) for t,v in terr.items()}
    palette=['#a9af78','#c6b67a','#d5a071','#d8bc80','#b8a98a']
    bounds=unary_union(list(union.values())).bounds;x0,y0,x1,y1=bounds; pad=65; scale=3; vx=x0-pad;vy=y0-pad; W=math.ceil((x1-x0+2*pad)*scale);H=math.ceil((y1-y0+2*pad)*scale);vb=f'{vx} {vy} {W/scale} {H/scale}';top=110;bottom=80
    def xy(x,y):return round((x-vx)*scale),round((y-vy)*scale)
    def crop(k):
     a=asset(k);return a.crop(a.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox())
    def render(e):
     r=ET.Element(ns+'svg',{'viewBox':vb,'width':str(W),'height':str(H)});r.extend(e);return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r),output_width=W,output_height=H))).convert('RGBA')
    masks={}
    for t in union:
     elems=[ET.Element(ns+'path',{'d':pd(union[t]),'fill':'white','fill-rule':'evenodd'})]
     for p in paths:
      if p.get('data-territory')==t:q=copy.deepcopy(p);q.set('fill','white');elems.append(q)
     masks[t]=render(elems).getchannel('A')
    land=Image.new('L',(W,H))
    for m in masks.values():land=ImageChops.lighter(land,m)
    a=asset('B01-O02').convert('RGB'); a=ImageOps.fit(a,(max(1,W//2),max(1,H//2)));ocean=Image.new('RGB',(W,H))
    for j in range(3):
     for i in range(3):ocean.paste(a,(i*a.width,j*a.height))
    im=Image.blend(ImageEnhance.Contrast(ocean).enhance(.5),Image.new('RGB',(W,H),'#28505b'),.48).convert('RGBA');paper=ImageEnhance.Contrast(ImageOps.fit(asset('B01-P02').convert('RGB'),(W,H))).enhance(1.25);colors={t:palette[i] for i,t in enumerate(territories)}
    for t,m in masks.items():
     tex=ImageOps.colorize(ImageOps.grayscale(paper),'#624329','#ffe0a2',mid=colors[t],midpoint=165);im.paste(tex,(0,0),m)
    def stamp(k,x,y,w,t=None,anchor=False,opacity=1):
     a=crop(k);a=a.resize((round(w*scale),round(a.height*w*scale/a.width)),Image.Resampling.LANCZOS);al=a.getchannel('A');rgb=a.convert('RGB')
     if t:rgb=Image.blend(ImageEnhance.Color(rgb).enhance(.94),Image.new('RGB',a.size,colors[t]),.10)
     a=rgb.convert('RGBA');a.putalpha(al.point(lambda v:round(v*opacity)));px,py=xy(x,y);pos=(px-a.width//2,py-(a.height if anchor else a.height//2));layer=Image.new('RGBA',(W,H));layer.alpha_composite(a,pos)
     if t:
      raw=layer.getchannel('A');shade=Image.new('L',(W,H));shade.paste(raw,(0,4));shade=ImageChops.multiply(shade.filter(ImageFilter.GaussianBlur(5)),masks[t]).point(lambda v:round(v*.23));shadow=Image.new('RGBA',(W,H),'#59432b');shadow.putalpha(shade);im.alpha_composite(shadow);layer.putalpha(ImageChops.multiply(raw,masks[t]))
     elif not anchor:layer.putalpha(ImageChops.multiply(layer.getchannel('A'),ImageChops.invert(land)))
     im.alpha_composite(layer);return pos,a.size
    # Terrain themes, placed on actual land using containment and distance from destinations.
    rng=np.random.default_rng(int(rid[1:])); placements=[]; occupied=[]; maskarrays={t:np.asarray(m) for t,m in masks.items()}; citypts=[xy(float(r['x']),float(r['y'])) for r in dest]
    for t,g in union.items():
     gx,gy,gX,gY=g.bounds; area=g.area; n=max(1,min(5,round(area/7000)))
     keys= (['B02-M04','B02-M03','B03-F04','B02-M05','B03-F05'] if rid=='R02' else ['B02-M06','B02-M07','B02-M02','B02-M06'] if rid=='R03' else ['B02-M07','B03-F03','B03-F01','B02-M07'])
     for j in range(n):
      k=keys[j%len(keys)];a=crop(k);best=None
      for w in [min(85,max(25,math.sqrt(area)*.49)),min(60,max(18,math.sqrt(area)*.34)),min(40,max(12,math.sqrt(area)*.22))]:
       ww=round(w*scale);hh=round(a.height*ww/a.width);aa=np.asarray(a.getchannel('A').resize((ww,hh)),dtype=float);total=aa.sum()
       for _ in range(180):
        x,y=rng.uniform(gx,gX),rng.uniform(gy,gY);px,py=xy(x,y);l,u=px-ww//2,py-hh//2;b=box(l-5,u-5,l+ww+5,u+hh+5)
        if l<0 or u<0 or l+ww>W or u+hh>H or any(b.intersects(z) for z in occupied) or any(b.distance(Point(p))<40 for p in citypts):continue
        coverage=float((aa*maskarrays[t][u:u+hh,l:l+ww]/255).sum()/total)
        if coverage>=.985:best=(x,y,w,coverage,b);break
       if best:break
      if best:
       x,y,w,c,b=best;stamp(k,x,y,w,t,opacity=.96);occupied.append(b);placements.append(dict(asset=k,territory=t,x=x,y=y,width=w,coverage=c))
    im.alpha_composite(render([ET.Element(ns+'path',{'d':pd(q),'fill':'none','stroke':'#33291f','stroke-width':'2','stroke-linejoin':'round'}) for q in union.values()]))
    # Compass in clear margin, clipped to ocean.
    stamp('B05-O01',vx+29,vy+30,45)
    return im.convert('RGB'), {'dimensions':[W,H],'viewBounds':[vx,vy,W/scale,H/scale],'transform':[scale,0,0,scale,-vx*scale,-vy*scale],'frame':[top,bottom],'placements':placements}

def group1(rid,paths,terr,dest,asset):
    cfg=CONFIG_1[rid]
    union={t:unary_union(v) for t,v in terr.items()}
    bounds=unary_union(list(union.values())).bounds
    x0,y0,x1,y1=bounds
    pad=68; scale=3
    vx,vy=x0-pad,y0-pad
    W=math.ceil((x1-x0+2*pad)*scale); H=math.ceil((y1-y0+2*pad)*scale)
    vb=f'{vx} {vy} {W/scale} {H/scale}'
    top,bottom=112,82
    def xy(x,y): return round((x-vx)*scale), round((y-vy)*scale)
    def crop(k):
        a=asset(k)
        bbox=a.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
        return a.crop(bbox)
    def render(elements):
        r=ET.Element(ns+'svg',{'viewBox':vb,'width':str(W),'height':str(H)})
        r.extend(elements)
        return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r), output_width=W, output_height=H))).convert('RGBA')

    masks={}
    for t in union:
        elems=[ET.Element(ns+'path',{'d':path_data(union[t]),'fill':'white','fill-rule':'evenodd'})]
        for p in paths:
            if p.get('data-territory')==t:
                q=copy.deepcopy(p); q.set('fill','white'); elems.append(q)
        masks[t]=render(elems).getchannel('A')
    land=Image.new('L',(W,H))
    for m in masks.values(): land=ImageChops.lighter(land,m)
    inv_land=ImageChops.invert(land)

    # softer ocean with reduced repetition
    ocean_base=asset('B01-O02').convert('RGB')
    ocean_tile=ImageOps.fit(ocean_base, (max(1,W//2), max(1,H//2)))
    ocean_mirror=ImageOps.mirror(ocean_tile)
    ocean_flip=ImageOps.flip(ocean_tile)
    ocean=Image.new('RGB',(W,H))
    patch=[ocean_tile,ocean_mirror,ocean_flip,ImageOps.flip(ocean_mirror)]
    idx=0
    for j in range(0,H,ocean_tile.height):
        for i in range(0,W,ocean_tile.width):
            ocean.paste(patch[idx%4], (i,j)); idx+=1
    ocean=ImageEnhance.Contrast(ocean).enhance(0.42)
    ocean=Image.blend(ocean, Image.new('RGB',(W,H),'#244b5a'), 0.6)
    ocean=ImageEnhance.Color(ocean).enhance(0.80)
    ocean=Image.blend(ocean, Image.new('RGB',(W,H),'#365d6a'), 0.18)
    im=ocean.convert('RGBA')

    # land textures stronger and more varied
    paper=asset('B01-P02').convert('RGB')
    paper=ImageOps.fit(paper,(W,H))
    paper=ImageEnhance.Contrast(paper).enhance(1.34)
    paper=ImageEnhance.Color(paper).enhance(0.92)
    fine=paper.filter(ImageFilter.GaussianBlur(0.6))
    colors={t:cfg['palette'][i%len(cfg['palette'])] for i,t in enumerate(terr)}
    for t,m in masks.items():
        gray=ImageOps.grayscale(fine)
        tex=ImageOps.colorize(gray,'#60442e','#f8e4b5',mid=colors[t], midpoint=150)
        tex=Image.blend(tex, Image.new('RGB',(W,H), colors[t]), 0.15)
        tex=ImageEnhance.Contrast(tex).enhance(1.06)
        tex=ImageEnhance.Color(tex).enhance(1.08)
        # subtle parchment grain overlay preserves style while strengthening textures
        grain=ImageChops.multiply(tex, Image.blend(tex, paper, 0.36))
        im.paste(grain,(0,0),m)
    # subtle vignette on land for comics mood
    vign=Image.new('L',(W,H),0)
    dv=ImageDraw.Draw(vign)
    dv.ellipse((-W*0.05,-H*0.08,W*1.05,H*1.08), fill=180)
    vign=ImageChops.invert(vign).filter(ImageFilter.GaussianBlur(55)).point(lambda v:int(v*0.22))
    vig=Image.new('RGBA',(W,H),'#6b4b2d'); vig.putalpha(ImageChops.multiply(vign,land))
    im.alpha_composite(vig)

    mask_arrays={t:np.asarray(m) for t,m in masks.items()}
    city_pts=[xy(float(r['x']),float(r['y'])) for r in dest]
    occupied=[]; placements=[]
    rng=np.random.default_rng(int(rid[1:])*1701+22)

    def stamp(key,x,y,w,territory=None,anchor=False,opacity=1.0,color_blend=0.0):
        a=crop(key)
        nw=round(w*scale); nh=round(a.height*nw/a.width)
        a=a.resize((nw,nh), Image.Resampling.LANCZOS)
        alpha=a.getchannel('A')
        rgb=a.convert('RGB')
        if territory and color_blend:
            rgb=Image.blend(rgb, Image.new('RGB',a.size,colors[territory]), color_blend)
        a=rgb.convert('RGBA'); a.putalpha(alpha.point(lambda v: round(v*opacity)))
        px,py=xy(x,y)
        pos=(px-a.width//2, py-(a.height if anchor else a.height//2))
        layer=Image.new('RGBA',(W,H)); layer.alpha_composite(a,pos)
        raw=layer.getchannel('A')
        if territory:
            shade=Image.new('L',(W,H)); shade.paste(raw,(0,5))
            shade=ImageChops.multiply(shade.filter(ImageFilter.GaussianBlur(6)), masks[territory]).point(lambda v: round(v*0.24))
            shadow=Image.new('RGBA',(W,H),'#58402c'); shadow.putalpha(shade)
            im.alpha_composite(shadow)
            layer.putalpha(ImageChops.multiply(raw, masks[territory]))
        elif not anchor:
            layer.putalpha(ImageChops.multiply(raw, inv_land))
        im.alpha_composite(layer)
        return pos,a.size

    # better terrain placement: clustered, region-specific identity
    for t,g in union.items():
        gx,gy,gX,gY=g.bounds; area=g.area
        keys=cfg['territory_assets'][t]
        base_n=max(2, min(7, round(area/5200)))
        if rid=='R05' and t=='TX': base_n=max(base_n,5)
        if rid=='R06' and t in ('MN','MI','WI'): base_n=max(base_n,5)
        if rid=='R07': base_n=max(base_n,3)
        # fixed thematic anchor zones to accent identity
        zone_bias=[]
        if rid=='R05' and t=='TX':
            zone_bias=[(gx+(gX-gx)*0.28, gy+(gY-gy)*0.46), (gx+(gX-gx)*0.22, gy+(gY-gy)*0.68)]
        elif rid=='R06' and t in ('MN','MI','WI','IND-01'):
            zone_bias=[(gx+(gX-gx)*0.45, gy+(gY-gy)*0.35)]
        elif rid=='R07':
            zone_bias=[(gx+(gX-gx)*0.52, gy+(gY-gy)*0.42)]
        for j in range(base_n):
            key=keys[j % len(keys)]
            a=crop(key)
            widths=[]
            if key.startswith('B02'): widths=[min(92,max(24, math.sqrt(area)*0.43)), min(66,max(17, math.sqrt(area)*0.31)), min(44,max(12, math.sqrt(area)*0.22))]
            else: widths=[min(84,max(22, math.sqrt(area)*0.38)), min(58,max(16, math.sqrt(area)*0.28)), min(38,max(11, math.sqrt(area)*0.18))]
            placed=None
            for w in widths:
                ww=round(w*scale); hh=round(a.height*ww/a.width)
                aa=np.asarray(a.getchannel('A').resize((ww,hh)), dtype=float); total=aa.sum()
                # try thematic biased points first
                tries=[]
                for zx,zy in zone_bias:
                    tries.extend([(rng.normal(zx,(gX-gx)*0.10), rng.normal(zy,(gY-gy)*0.10)) for _ in range(18)])
                tries.extend([(rng.uniform(gx,gX), rng.uniform(gy,gY)) for _ in range(240)])
                for x,y in tries:
                    px,py=xy(x,y); l,u=px-ww//2,py-hh//2
                    if l<0 or u<0 or l+ww>W or u+hh>H: continue
                    b=box(l-6,u-6,l+ww+6,u+hh+6)
                    if any(b.intersects(o) for o in occupied): continue
                    if any(b.distance(Point(p))<46 for p in city_pts): continue
                    coverage=float((aa*mask_arrays[t][u:u+hh,l:l+ww]/255).sum()/total)
                    if coverage>=0.986:
                        placed=(x,y,w,coverage,b,key); break
                if placed: break
            if placed:
                x,y,w,c,b,key=placed
                stamp(key,x,y,w,territory=t,opacity=0.97,color_blend=0.06 if key.startswith('B03') else 0.03)
                occupied.append(b)
                placements.append({'asset':key,'territory':t,'x':x,'y':y,'width':w,'coverage':c})

    # borders and coastline stronger
    border_elems=[]
    for p in paths:
        q=copy.deepcopy(p); q.set('fill','none'); q.set('stroke','#3c2f23'); q.set('stroke-width','2.2'); q.set('stroke-linejoin','round'); border_elems.append(q)
    for t,g in union.items():
        border_elems.append(ET.Element(ns+'path',{'d':path_data(g),'fill':'none','stroke':'#241a12','stroke-width':'3.7','stroke-linejoin':'round'}))
    im.alpha_composite(render(border_elems))

    # ornaments
    stamp('B05-O01', vx+28, vy+28, 46)
    stamp(cfg['ornament'], x1+6, y0+24, 38 if cfg['ornament']!='B05-O04' else 34)
    return im.convert('RGB'), {'dimensions':[W,H],'viewBounds':[vx,vy,W/scale,H/scale],'transform':[scale,0,0,scale,-vx*scale,-vy*scale],'frame':[top,bottom],'placements':placements}

def group2(rid,paths,terr,dest,asset):
    cfg=CONFIG_2[rid]
    union={t:unary_union(v) for t,v in terr.items()}
    bounds=unary_union(list(union.values())).bounds
    x0,y0,x1,y1=bounds
    pad=68; scale=3
    vx,vy=x0-pad,y0-pad
    W=math.ceil((x1-x0+2*pad)*scale); H=math.ceil((y1-y0+2*pad)*scale)
    vb=f'{vx} {vy} {W/scale} {H/scale}'
    top,bottom=112,82
    def xy(x,y): return round((x-vx)*scale), round((y-vy)*scale)
    crops={}
    def crop(k):
        if k in crops: return crops[k]
        a=asset(k)
        bbox=a.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
        crops[k]=a.crop(bbox)
        return crops[k]
    def render(elements):
        r=ET.Element(ns+'svg',{'viewBox':vb,'width':str(W),'height':str(H)})
        r.extend(elements)
        return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r), output_width=W, output_height=H))).convert('RGBA')

    masks={}
    for t in union:
        elems=[ET.Element(ns+'path',{'d':path_data(union[t]),'fill':'white','fill-rule':'evenodd'})]
        for p in paths:
            if p.get('data-territory')==t:
                q=copy.deepcopy(p); q.set('fill','white'); elems.append(q)
        masks[t]=render(elems).getchannel('A')
    land=Image.new('L',(W,H))
    for m in masks.values(): land=ImageChops.lighter(land,m)
    inv_land=ImageChops.invert(land)

    # softer ocean with reduced repetition
    ocean_base=asset('B01-O02').convert('RGB')
    ocean=ImageOps.fit(ocean_base,(W,H))
    ocean=ImageEnhance.Contrast(ocean).enhance(0.42)
    ocean=Image.blend(ocean, Image.new('RGB',(W,H),'#244b5a'), 0.6)
    ocean=ImageEnhance.Color(ocean).enhance(0.80)
    ocean=Image.blend(ocean, Image.new('RGB',(W,H),'#365d6a'), 0.18)
    im=ocean.convert('RGBA')

    # land textures stronger and more varied
    paper=asset('B01-P02').convert('RGB')
    paper=ImageOps.fit(paper,(W,H))
    paper=ImageEnhance.Contrast(paper).enhance(1.34)
    paper=ImageEnhance.Color(paper).enhance(0.92)
    fine=paper.filter(ImageFilter.GaussianBlur(0.6))
    colors={t:cfg['palette'][i%len(cfg['palette'])] for i,t in enumerate(terr)}
    for t,m in masks.items():
        gray=ImageOps.grayscale(fine)
        tex=ImageOps.colorize(gray,'#60442e','#f8e4b5',mid=colors[t], midpoint=150)
        tex=Image.blend(tex, Image.new('RGB',(W,H), colors[t]), 0.15)
        tex=ImageEnhance.Contrast(tex).enhance(1.06)
        tex=ImageEnhance.Color(tex).enhance(1.08)
        # subtle parchment grain overlay preserves style while strengthening textures
        grain=ImageChops.multiply(tex, Image.blend(tex, paper, 0.36))
        im.paste(grain,(0,0),m)
    # subtle vignette on land for comics mood
    vign=Image.new('L',(W,H),0)
    dv=ImageDraw.Draw(vign)
    dv.ellipse((-W*0.05,-H*0.08,W*1.05,H*1.08), fill=180)
    vign=ImageChops.invert(vign).filter(ImageFilter.GaussianBlur(55)).point(lambda v:int(v*0.22))
    vig=Image.new('RGBA',(W,H),'#6b4b2d'); vig.putalpha(ImageChops.multiply(vign,land))
    im.alpha_composite(vig)

    mask_arrays={t:np.asarray(m) for t,m in masks.items()}
    city_pts=[xy(float(r['x']),float(r['y'])) for r in dest]
    occupied=[]; placements=[]
    rng=np.random.default_rng(int(rid[1:])*1701+22)

    def stamp(key,x,y,w,territory=None,anchor=False,opacity=1.0,color_blend=0.0):
        a=crop(key)
        nw=round(w*scale); nh=round(a.height*nw/a.width)
        a=a.resize((nw,nh), Image.Resampling.LANCZOS)
        alpha=a.getchannel('A')
        rgb=a.convert('RGB')
        if territory and color_blend:
            rgb=Image.blend(rgb, Image.new('RGB',a.size,colors[territory]), color_blend)
        a=rgb.convert('RGBA'); a.putalpha(alpha.point(lambda v: round(v*opacity)))
        px,py=xy(x,y)
        pos=(px-a.width//2, py-(a.height if anchor else a.height//2))
        layer=Image.new('RGBA',(W,H)); layer.alpha_composite(a,pos)
        raw=layer.getchannel('A')
        if territory:
            shade=Image.new('L',(W,H)); shade.paste(raw,(0,5))
            shade=ImageChops.multiply(shade.filter(ImageFilter.GaussianBlur(6)), masks[territory]).point(lambda v: round(v*0.24))
            shadow=Image.new('RGBA',(W,H),'#58402c'); shadow.putalpha(shade)
            im.alpha_composite(shadow)
            layer.putalpha(ImageChops.multiply(raw, masks[territory]))
        elif not anchor:
            layer.putalpha(ImageChops.multiply(raw, inv_land))
        im.alpha_composite(layer)
        return pos,a.size

    # better terrain placement: clustered, region-specific identity
    for t,g in union.items():
        gx,gy,gX,gY=g.bounds; area=g.area
        keys=cfg['territory_assets'][t]
        base_n=max(2, min(9, round(area/2800)))
        if rid=='R09' and t in ('PA','VA','WV'): base_n=max(base_n,5)
        if rid=='R10' and t in ('ME','NH','NY','VT'): base_n=max(base_n,5)
        if rid=='R08' and t in ('GA','NC','SC'): base_n=max(base_n,4)
        zone_bias=[]
        if rid=='R09' and t in ('PA','VA','WV'):
            zone_bias=[(gx+(gX-gx)*.37,gy+(gY-gy)*.40),(gx+(gX-gx)*.55,gy+(gY-gy)*.60)]
        elif rid=='R10' and t in ('ME','NH','NY','VT'):
            zone_bias=[(gx+(gX-gx)*.50,gy+(gY-gy)*.30)]
        elif rid=='R08' and t in ('GA','NC','SC'):
            zone_bias=[(gx+(gX-gx)*.35,gy+(gY-gy)*.35)]
        for j in range(base_n):
            key=keys[j % len(keys)]
            a=crop(key)
            widths=[]
            if key.startswith('B02'): widths=[min(92,max(24, math.sqrt(area)*0.43)), min(66,max(17, math.sqrt(area)*0.31)), min(44,max(12, math.sqrt(area)*0.22)),min(30,max(10,math.sqrt(area)*.15))]
            else: widths=[min(84,max(22, math.sqrt(area)*0.38)), min(58,max(16, math.sqrt(area)*0.28)), min(38,max(11, math.sqrt(area)*0.18)),min(27,max(10,math.sqrt(area)*.14))]
            placed=None
            for w in widths:
                ww=round(w*scale); hh=round(a.height*ww/a.width)
                aa=np.asarray(a.getchannel('A').resize((ww,hh)), dtype=float); total=aa.sum()
                # try thematic biased points first
                tries=[]
                for zx,zy in zone_bias:
                    tries.extend([(rng.normal(zx,(gX-gx)*0.10), rng.normal(zy,(gY-gy)*0.10)) for _ in range(18)])
                tries.extend([(rng.uniform(gx,gX), rng.uniform(gy,gY)) for _ in range(240)])
                for x,y in tries:
                    px,py=xy(x,y); l,u=px-ww//2,py-hh//2
                    if l<0 or u<0 or l+ww>W or u+hh>H: continue
                    b=box(l-6,u-6,l+ww+6,u+hh+6)
                    if any(b.intersects(o) for o in occupied): continue
                    if any(b.distance(Point(p))<55 for p in city_pts): continue
                    coverage=float((aa*mask_arrays[t][u:u+hh,l:l+ww]/255).sum()/total)
                    if coverage>=0.986:
                        placed=(x,y,w,coverage,b,key); break
                if placed: break
            if placed:
                x,y,w,c,b,key=placed
                stamp(key,x,y,w,territory=t,opacity=0.97,color_blend=0.06 if key.startswith('B03') else 0.03)
                occupied.append(b)
                placements.append({'asset':key,'territory':t,'x':x,'y':y,'width':w,'coverage':c})

    # borders and coastline stronger
    border_elems=[]
    for t,g in union.items():
        border_elems.append(ET.Element(ns+'path',{'d':path_data(g),'fill':'none','stroke':'#241a12','stroke-width':'2.2','stroke-linejoin':'round'}))
    im.alpha_composite(render(border_elems))

    # ornaments
    stamp('B05-O01', vx+28, vy+28, 46)
    ornament_pos=(vx+30,vy+(H/scale)-35) if rid=='R08' else (x1+18,y0+12)
    op,os=stamp(cfg['ornament'], *ornament_pos, 38)
    ornament_box=box(op[0]-5,op[1]-5,op[0]+os[0]+5,op[1]+os[1]+5)
    return im.convert('RGB'), {'dimensions':[W,H],'viewBounds':[vx,vy,W/scale,H/scale],'transform':[scale,0,0,scale,-vx*scale,-vy*scale],'frame':[top,bottom],'placements':placements}

def group3(rid,paths,terr,dest,asset):
    cfg=CONFIG_3[rid]
    union={t:unary_union(v) for t,v in terr.items()}
    bounds=unary_union(list(union.values())).bounds
    x0,y0,x1,y1=bounds
    pad=68; scale=4 if rid=='R12' else 3
    vx,vy=x0-pad,y0-pad
    W=math.ceil((x1-x0+2*pad)*scale); H=math.ceil((y1-y0+2*pad)*scale)
    vb=f'{vx} {vy} {W/scale} {H/scale}'
    top,bottom=112,82
    def xy(x,y): return round((x-vx)*scale), round((y-vy)*scale)
    crops={}
    def crop(k):
        if k in crops: return crops[k]
        a=asset(k)
        bbox=a.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
        crops[k]=a.crop(bbox)
        return crops[k]
    def render(elements):
        r=ET.Element(ns+'svg',{'viewBox':vb,'width':str(W),'height':str(H)})
        r.extend(elements)
        return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r), output_width=W, output_height=H))).convert('RGBA')

    masks={}
    for t in union:
        elems=[ET.Element(ns+'path',{'d':path_data(union[t]),'fill':'white','fill-rule':'evenodd'})]
        for p in paths:
            if p.get('data-territory')==t:
                q=copy.deepcopy(p); q.set('fill','white'); elems.append(q)
        masks[t]=render(elems).getchannel('A')
    land=Image.new('L',(W,H))
    for m in masks.values(): land=ImageChops.lighter(land,m)
    inv_land=ImageChops.invert(land)

    # softer ocean with reduced repetition
    ocean_base=asset('B01-O02').convert('RGB')
    ocean=ImageOps.fit(ocean_base,(W,H))
    ocean=ImageEnhance.Contrast(ocean).enhance(0.30)
    ocean=Image.blend(ocean, Image.new('RGB',(W,H),'#244b5a'), 0.72)
    ocean=ImageEnhance.Color(ocean).enhance(0.80)
    ocean=Image.blend(ocean, Image.new('RGB',(W,H),'#365d6a'), 0.18)
    im=ocean.convert('RGBA')

    # land textures stronger and more varied
    paper=asset('B01-P02').convert('RGB')
    paper=ImageOps.fit(paper,(W,H))
    paper=ImageEnhance.Contrast(paper).enhance(1.34)
    paper=ImageEnhance.Color(paper).enhance(0.92)
    fine=paper.filter(ImageFilter.GaussianBlur(0.6))
    colors={t:cfg['palette'][i%len(cfg['palette'])] for i,t in enumerate(terr)}
    for t,m in masks.items():
        gray=ImageOps.grayscale(fine)
        tex=ImageOps.colorize(gray, '#46515a' if rid=='R11' else '#55442b', '#e3e3d5' if rid=='R11' else '#f8e4b5',mid=colors[t], midpoint=150)
        tex=Image.blend(tex, Image.new('RGB',(W,H), colors[t]), 0.15)
        tex=ImageEnhance.Contrast(tex).enhance(1.06)
        tex=ImageEnhance.Color(tex).enhance(1.08)
        # subtle parchment grain overlay preserves style while strengthening textures
        grain=Image.blend(tex, ImageChops.multiply(tex, Image.blend(tex, paper, 0.25)), 0.25 if rid=='R11' else 0.38)
        im.paste(grain,(0,0),m)
    # subtle vignette on land for comics mood
    vign=Image.new('L',(W,H),0)
    dv=ImageDraw.Draw(vign)
    dv.ellipse((-W*0.05,-H*0.08,W*1.05,H*1.08), fill=180)
    vign=ImageChops.invert(vign).filter(ImageFilter.GaussianBlur(55)).point(lambda v:int(v*0.22))
    vig=Image.new('RGBA',(W,H),'#6b4b2d'); vig.putalpha(ImageChops.multiply(vign,land))
    im.alpha_composite(vig)

    mask_arrays={t:np.asarray(m) for t,m in masks.items()}
    city_pts=[xy(float(r['x']),float(r['y'])) for r in dest]
    occupied=[]; placements=[]
    rng=np.random.default_rng(int(rid[1:])*1701+22)

    def stamp(key,x,y,w,territory=None,anchor=False,opacity=1.0,color_blend=0.0):
        a=crop(key)
        nw=round(w*scale); nh=round(a.height*nw/a.width)
        a=a.resize((nw,nh), Image.Resampling.LANCZOS)
        alpha=a.getchannel('A')
        rgb=a.convert('RGB')
        if territory and color_blend:
            rgb=Image.blend(rgb, Image.new('RGB',a.size,colors[territory]), color_blend)
        a=rgb.convert('RGBA'); a.putalpha(alpha.point(lambda v: round(v*opacity)))
        px,py=xy(x,y)
        pos=(px-a.width//2, py-(a.height if anchor else a.height//2))
        layer=Image.new('RGBA',(W,H)); layer.alpha_composite(a,pos)
        raw=layer.getchannel('A')
        if territory:
            shade=Image.new('L',(W,H)); shade.paste(raw,(0,5))
            shade=ImageChops.multiply(shade.filter(ImageFilter.GaussianBlur(6)), masks[territory]).point(lambda v: round(v*0.24))
            shadow=Image.new('RGBA',(W,H),'#58402c'); shadow.putalpha(shade)
            im.alpha_composite(shadow)
            layer.putalpha(ImageChops.multiply(raw, masks[territory]))
        elif not anchor:
            layer.putalpha(ImageChops.multiply(raw, inv_land))
        im.alpha_composite(layer)
        return pos,a.size

    # better terrain placement: clustered, region-specific identity
    for t,g in union.items():
        gx,gy,gX,gY=g.bounds; area=g.area
        keys=cfg['territory_assets'][t]
        base_n=24 if rid=='R11' else 16
        if rid=='R09' and t in ('PA','VA','WV'): base_n=max(base_n,5)
        if rid=='R10' and t in ('ME','NH','NY','VT'): base_n=max(base_n,5)
        if rid=='R08' and t in ('GA','NC','SC'): base_n=max(base_n,4)
        zone_bias=[(gx+(gX-gx)*.52,gy+(gY-gy)*.50)] if rid=='R11' else []
        if rid=='R09' and t in ('PA','VA','WV'):
            zone_bias=[(gx+(gX-gx)*.37,gy+(gY-gy)*.40),(gx+(gX-gx)*.55,gy+(gY-gy)*.60)]
        elif rid=='R10' and t in ('ME','NH','NY','VT'):
            zone_bias=[(gx+(gX-gx)*.50,gy+(gY-gy)*.30)]
        elif rid=='R08' and t in ('GA','NC','SC'):
            zone_bias=[(gx+(gX-gx)*.35,gy+(gY-gy)*.35)]
        for j in range(base_n):
            key=keys[j % len(keys)]
            a=crop(key)
            widths=[]
            if key.startswith('B02'): widths=[min(92,max(24, math.sqrt(area)*0.43)), min(66,max(17, math.sqrt(area)*0.31)), min(44,max(12, math.sqrt(area)*0.22)),min(30,max(10,math.sqrt(area)*.15)),18,12,8]
            else: widths=[min(84,max(22, math.sqrt(area)*0.38)), min(58,max(16, math.sqrt(area)*0.28)), min(38,max(11, math.sqrt(area)*0.18)),min(27,max(10,math.sqrt(area)*.14)),18,12,8]
            placed=None
            for w in widths:
                ww=round(w*scale); hh=round(a.height*ww/a.width)
                aa=np.asarray(a.getchannel('A').resize((ww,hh)), dtype=float); total=aa.sum()
                # try thematic biased points first
                tries=[]
                for zx,zy in zone_bias:
                    tries.extend([(rng.normal(zx,(gX-gx)*0.10), rng.normal(zy,(gY-gy)*0.10)) for _ in range(18)])
                tries.extend([(rng.uniform(gx,gX), rng.uniform(gy,gY)) for _ in range(650)])
                for x,y in tries:
                    px,py=xy(x,y); l,u=px-ww//2,py-hh//2
                    if l<0 or u<0 or l+ww>W or u+hh>H: continue
                    b=box(l-6,u-6,l+ww+6,u+hh+6)
                    if any(b.intersects(o) for o in occupied): continue
                    if any(b.distance(Point(p))<65 for p in city_pts): continue
                    coverage=float((aa*mask_arrays[t][u:u+hh,l:l+ww]/255).sum()/total)
                    if coverage>=0.986:
                        placed=(x,y,w,coverage,b,key); break
                if placed: break
            if placed:
                x,y,w,c,b,key=placed
                stamp(key,x,y,w,territory=t,opacity=0.97,color_blend=0.06 if key.startswith('B03') else 0.03)
                occupied.append(b)
                placements.append({'asset':key,'territory':t,'x':x,'y':y,'width':w,'coverage':c})

    # borders and coastline stronger
    border_elems=[]
    for t,g in union.items():
        border_elems.append(ET.Element(ns+'path',{'d':path_data(g),'fill':'none','stroke':'#241a12','stroke-width':'2.2','stroke-linejoin':'round'}))
    im.alpha_composite(render(border_elems))

    # ornaments
    stamp('B05-O01', vx+28, vy+28, 46)
    ornament_pos=(vx+32,vy+(H/scale)-34)
    op,os=stamp(cfg['ornament'], *ornament_pos, 38)
    ornament_box=box(op[0]-5,op[1]-5,op[0]+os[0]+5,op[1]+os[1]+5)
    return im.convert('RGB'), {'dimensions':[W,H],'viewBounds':[vx,vy,W/scale,H/scale],'transform':[scale,0,0,scale,-vx*scale,-vy*scale],'frame':[top,bottom],'placements':placements}

