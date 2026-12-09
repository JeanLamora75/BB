from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont,ImageEnhance,ImageChops,ImageFilter
import csv,hashlib,xml.etree.ElementTree as ET,re,struct,io,json,copy,math
import cairosvg,numpy as np
from shapely.geometry import Polygon,Point,box,LineString
from shapely.ops import unary_union

P=Path('/mnt/data'); root=P/'BB-WORLD-WL03-livraison'
cat=json.loads((root/'scripts/world/catalogues/wl03.json').read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
src=P/'WL03-1b-regions.svg'; ds=P/'WL02-destinations-50.csv'
sha_svg,sha_csv=sha(src),sha(ds)
assert sha_svg==cat['geometry']['sha256']
assert sha_csv=='500e0c49ac57e458eb8678380d56551f3603ffc34230d9af3fcfeeab74a903cc'
rows={r['id']:r for r in cat['resources']}; assert len(rows)==32
for r in rows.values():
    for v in [r['original'],r['preferred']]:
        assert sha(root/v['path'])==v['sha256']

ns='{http://www.w3.org/2000/svg}'
tree=ET.parse(src).getroot()
all_dest=list(csv.DictReader(ds.open()))
out=P/'WL03-C03-V2'; out.mkdir(exist_ok=True)
font_path='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
def font(n): return ImageFont.truetype(font_path,n)

def path_data(g):
    if g.geom_type=='Polygon':
        return ' '.join('M '+' L '.join(f'{x:.12g},{y:.12g}' for x,y in a.coords)+' Z' for a in [g.exterior,*g.interiors])
    return ' '.join(path_data(p) for p in g.geoms)

def build_region(region_id):
    return tree.find(ns+f'g[@id="region-{region_id}"]').findall(ns+'path')

def compute_fingerprint(paths):
    h=2166136261; verts=0; shapes={}; territories={}
    for p in paths:
        rings=[]
        for ring in re.split(r'M\s*', p.get('d'))[1:]:
            pts=[tuple(map(float,a)) for a in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)', ring)]
            rings.append(pts); verts+=len(pts)
            for x,y in pts:
                for n in (x,y):
                    for b in struct.pack('>d', n):
                        h=((h^b)*16777619)&0xffffffff
            h=((h^249)*16777619)&0xffffffff
        h=((h^250)*16777619)&0xffffffff
        poly=Polygon(rings[0],rings[1:])
        t=p.get('data-territory')
        shapes[p.get('id')[8:]]=(t,poly)
        territories.setdefault(t,[]).append(poly)
    return h,verts,shapes,territories

CONFIG={
 'R08':{'name':'Sud-Est','expected':7,'palette':['#b2b77b','#d3ac75','#c8ae80','#9baa75','#d2bc86'],'ornament':'B05-O02','summary':'C03-V2 • 5 territoires • 7 destinations • Littoraux et forêts', 'territory_assets':{t:ks for t,ks in [('FL',['B03-F05','B03-F03','B03-F01']),('GA',['B03-F06','B03-F05','B02-M07','B03-F03']),('IND-04',['B03-F03','B03-F01']),('NC',['B02-M03','B03-F05','B03-F04','B02-M07']),('SC',['B03-F05','B03-F03','B02-M07'])]},'manual_labels':{}},
 'R09':{'name':'Atlantique central','expected':0,'palette':['#d0b77f','#aab58a','#cfac79','#b7c195','#bfa781','#a0af79','#cfb77d'],'ornament':'B05-O02','summary':'C03-V2 • 7 territoires • 0 destination • Collines et Appalaches','territory_assets':{t:['B02-M03','B03-F05','B03-F04','B02-M07'] if t in ('PA','VA','WV') else ['B03-F03','B03-F05','B02-M07'] for t in ['DE','IND-03','MD','NJ','PA','VA','WV']},'manual_labels':{}},
 'R10':{'name':'Nord-Est','expected':7,'palette':['#cab181','#b0bc92','#98ad88','#c8b78b','#b6ad78','#d0b58a','#a4ad7e'],'ornament':'B05-O03','summary':'C03-V2 • 7 territoires • 7 destinations • Forêts et reliefs nordiques','territory_assets':{t:['B03-F04','B02-M03','B03-F06','B02-M07','B03-F05'] if t in ('ME','NH','NY','VT') else ['B03-F03','B03-F05','B02-M07'] for t in ['CT','MA','ME','NH','NY','RI','VT']},'manual_labels':{}}
}
TERR_NAMES={'FL':'FLORIDE','GA':'GÉORGIE','IND-04':'IND-04','NC':'CAROLINE DU NORD','SC':'CAROLINE DU SUD','DE':'DELAWARE','IND-03':'IND-03','MD':'MARYLAND','NJ':'NEW JERSEY','PA':'PENNSYLVANIE','VA':'VIRGINIE','WV':'VIRGINIE-OCC.','CT':'CONNECTICUT','MA':'MASSACHUSETTS','ME':'MAINE','NH':'NEW HAMPSHIRE','NY':'NEW YORK','RI':'RHODE ISLAND','VT':'VERMONT'}
MARKER_ASSET={'M':'B04-M01','V':'B04-V01','P':'B04-P01','L':'B04-L01'}
MARKER_W={'M':31,'V':24,'P':20,'L':21}

reports=[]

for rid,cfg in CONFIG.items():
    paths=build_region(rid)
    fp,verts,shapes,terr=compute_fingerprint(paths)
    assert (fp,len(paths))=={"R08":(4101061561,31),"R09":(780661912,16),"R10":(4278483138,26)}[rid]
    union={t:unary_union(v) for t,v in terr.items()}
    dest=[r for r in all_dest if r['territoire'] in terr]
    assert len(dest)==cfg['expected']
    for r in dest:
        pt=Point(float(r['x']), float(r['y']))
        t,p=shapes[r['surface']]
        assert t==r['territoire'] and p.contains(pt) and sum(q.contains(pt) for _,q in shapes.values())==1
    bounds=unary_union(list(union.values())).bounds
    x0,y0,x1,y1=bounds
    pad=68; scale=3
    vx,vy=x0-pad,y0-pad
    W=math.ceil((x1-x0+2*pad)*scale); H=math.ceil((y1-y0+2*pad)*scale)
    vb=f'{vx} {vy} {W/scale} {H/scale}'
    top,bottom=112,82
    used=set()
    def xy(x,y): return round((x-vx)*scale), round((y-vy)*scale)
    def asset(k): used.add(k); return Image.open(root/rows[k]['preferred']['path']).convert('RGBA')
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

    # labels and markers
    d=ImageDraw.Draw(im)
    blocked=[ornament_box,box(12,12,165,165)]
    leaders=[]
    label_records=[]
    anchors=[]
    for r in sorted(dest, key=lambda r:(float(r['y']), float(r['x']))):
        x,y=float(r['x']),float(r['y'])
        if rid=='R10' and r['territoire']=='RI':
            anchors.append({'name':r['nom_americain'],'screen':xy(x,y),'cat':r['categorie'],'pos':None,'size':None}); continue
        pos,sz=stamp(MARKER_ASSET[r['categorie']],x,y,MARKER_W[r['categorie']],anchor=True)
        blocked.append(box(pos[0]-4,pos[1]-4,pos[0]+sz[0]+4,pos[1]+sz[1]+4))
        anchors.append({'name':r['nom_americain'],'screen':xy(x,y),'cat':r['categorie'],'pos':pos,'size':sz})
    if rid=='R10':
        # group medallion represents the two close destinations without moving either anchor
        px,py=xy(1258.25,274); d=ImageDraw.Draw(im)
        d.ellipse((px-18,py-46,px+18,py-10),fill='#94704a',outline='#32241b',width=3)
        d.text((px,py-28),'2',font=font(24),anchor='mm',fill='#fff0c8')
        blocked.append(box(px-20,py-48,px+20,py-8))
    # little anchor dots
    for a in anchors:
        px,py=a['screen']; d.ellipse((px-4,py-4,px+4,py+4), fill='#8d3a2d', outline='#fff3d6')

    def add_label(text,p,f,manual=None,city=False,territory=None):
        w=float(f.getlength(text))+14; h=f.size+12
        candidates=[]
        if manual:
            dx,dy=manual
            candidates.append((p[0]+dx,p[1]+dy))
        radii=[18,28,42,58,80,110,150,200,250] if city else [0,26,48,78,118,170,225]
        degrees=[-35,35,-90,90,145,-145,0,180,60,-60,120,-120]
        for rad in radii:
            for deg in degrees:
                a=math.radians(deg)
                cx=p[0]+math.cos(a)*(rad+w/2 if rad else 0)
                cy=p[1]+math.sin(a)*(rad+h/2 if rad else 0)
                candidates.append((cx,cy))
        best=None; score=1e18
        for cx,cy in candidates:
            b=box(cx-w/2, cy-h/2, cx+w/2, cy+h/2)
            if not box(12,12,W-12,H-12).covers(b):
                continue
            overlaps=sum(b.intersects(o) for o in blocked)
            if overlaps: continue
            dist=math.hypot(cx-p[0],cy-p[1])
            terrain_overlap=sum(b.intersects(o) for o in occupied)
            q=(max(b.bounds[0],min(p[0],b.bounds[2])),max(b.bounds[1],min(p[1],b.bounds[3])))
            line=LineString([p,q])
            crossing=sum(line.crosses(o) for o in blocked)+sum(line.crosses(o) for o in leaders)
            inside=territory is None or union[territory].covers(Point(vx+cx/scale,vy+cy/scale))
            s=terrain_overlap*350+dist+crossing*180+(0 if inside else 110)
            if s<score:
                score=s; best=(cx,cy,b,q,line,inside,terrain_overlap)
        if not best:
            raise RuntimeError((rid,text))
        cx,cy,b,q,line,inside,terrain_overlap=best
        label_records.append({"text":text,"box":list(b.bounds),"overlap_with_prior":0,"terrain_overlap":terrain_overlap,"inside_territory":inside})
        blocked.append(b)
        if city or not inside:
            leaders.append(line)
            d.line([p,q], fill='#f0dfb4', width=5)
            d.line([p,q], fill='#4c3927', width=2)
        # warmer parchment halo enhances comics look
        d.text((cx,cy), text, font=f, anchor='mm', fill='#35261a', stroke_width=4, stroke_fill='#f2e1b7')

    for a in anchors:
        add_label(a['name'], a['screen'], font(25), cfg['manual_labels'].get(a['name']), city=True)
    # territory names after city labels, but avoid blockers
    for t,g in sorted(union.items(),key=lambda z:z[1].area):
        rp=g.representative_point()
        add_label(TERR_NAMES[t], xy(rp.x,rp.y), font(22),territory=t)

    # frame and parchment surround
    frame_tex=ImageOps.fit(asset('B01-P02').convert('RGB'), (W, H+top+bottom))
    frame_tex=ImageEnhance.Contrast(frame_tex).enhance(1.1)
    canvas=frame_tex.convert('RGBA')
    canvas.alpha_composite(im, (0,top))
    dc=ImageDraw.Draw(canvas)
    dc.rounded_rectangle((4,top,W-5,H+top-2), radius=7, outline='#2b2118', width=5)
    title_font=font(min(42,int(W/36))); sub_font=font(min(22,int(W/49))); code_font=font(27)
    dc.text((30,56), f'BB WORLD LAB — {cfg["name"].upper()}', font=title_font, anchor='lm', fill='#39271c')
    dc.text((W-25,56), rid, font=code_font, anchor='rm', fill='#39271c')
    dc.text((30, H+top+bottom//2), cfg['summary'], font=sub_font, anchor='lm', fill='#39271c')

    full=out/f'{rid}.png'; preview=out/f'{rid}-apercu.png'
    canvas.convert('RGB').save(full, quality=95)
    pv=canvas.copy(); pv.thumbnail((1050,1050)); pv.convert('RGB').save(preview, quality=92)
    reports.append({
        'region':rid,'name':cfg['name'],'surfaces':len(paths),'vertices':verts,'fingerprint':fp,
        'territories':list(terr),'destinations':[{'name':r['nom_americain'],'territory':r['territoire'],'x':r['x'],'y':r['y'],'category':r['categorie']} for r in dest],
        'assets_used':sorted(used),'labels':label_records,'placements':placements,'grouped_destinations':['Jamestown','Fort Adams'] if rid=='R10' else [],'dimensions':canvas.size,'sha256':sha(full)
    })
    print('done',rid, canvas.size, len(placements), len(dest))

assert sha(src)==sha_svg and sha(ds)==sha_csv
(out/'controle.json').write_text(json.dumps({
    'source_commit':cat['source_commit'],'source_blob':cat['source_blob'],'geometry_sha256':sha_svg,'destinations_sha256':sha_csv,
    'assets_checked':32,'preferred_revisions_checked':6,'regions':reports,'certification':'exploratory'
}, ensure_ascii=False, indent=2))
