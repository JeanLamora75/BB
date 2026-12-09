from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont,ImageEnhance,ImageChops,ImageFilter
import csv,hashlib,xml.etree.ElementTree as ET,re,struct,io,json,copy,math
import cairosvg,numpy as np
from shapely.geometry import Polygon,Point,box
from shapely.ops import unary_union

P=Path('/mnt/data'); root=P/'BB-WORLD-WL03-livraison'
cat=json.loads((root/'scripts/world/catalogues/wl03.json').read_text())
sh=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
src=P/'WL03-1b-regions.svg'; ds=P/'WL02-destinations-50.csv'
before=sh(src); db=sh(ds)
assert before==cat['geometry']['sha256']
assert db=='500e0c49ac57e458eb8678380d56551f3603ffc34230d9af3fcfeeab74a903cc'
rows={r['id']:r for r in cat['resources']}; assert len(rows)==32
for r in rows.values():
    for v in [r['original'],r['preferred']]:
        assert sh(root/v['path'])==v['sha256']
ns='{http://www.w3.org/2000/svg}'; tree=ET.parse(src).getroot(); destinations=list(csv.DictReader(ds.open())); assert len(destinations)==50
out=P/'WL03-C02';out.mkdir(exist_ok=True)
fp='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'; font=lambda n:ImageFont.truetype(fp,n)
configs=[('R05','Golfe du Mexique',9),('R06','Grands Lacs',6),('R07','Centre-Est',0)]
names={'TX':'TEXAS','LA':'LOUISIANE','MS':'MISSISSIPPI','AL':'ALABAMA','MN':'MINNESOTA','WI':'WISCONSIN','MI':'MICHIGAN','IL':'ILLINOIS','IN':'INDIANA','OH':'OHIO','IND-01':'IND-01','IA':'IOWA','MO':'MISSOURI','AR':'ARKANSAS','KY':'KENTUCKY','TN':'TENNESSEE'}
palette=['#c89064','#d7bf7d','#cdaa72','#b9c18c','#8baa7b','#9ba9b8','#d3b68c']
reports=[]

def pd(g):
    if g.geom_type=='Polygon':
        return ' '.join('M '+' L '.join(f'{x:.12g},{y:.12g}' for x,y in a.coords)+' Z' for a in [g.exterior,*g.interiors])
    return ' '.join(pd(p) for p in g.geoms)

for rid,name,nd in configs:
    paths=tree.find(ns+f'g[@id="region-{rid}"]').findall(ns+'path')
    h=2166136261;verts=0; shapes={};territories={}
    def put(v):
        nonlocal_h[0]=((nonlocal_h[0]^v)*16777619)&0xffffffff
    nonlocal_h=[h]
    for p in paths:
        rings=[]
        for ring in re.split(r'M\s*',p.get('d'))[1:]:
            xy0=[tuple(map(float,a)) for a in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',ring)]
            rings.append(xy0);verts+=len(xy0)
            for pt in xy0:
                for n in pt:
                    for b in struct.pack('>d',n): put(b)
            put(249)
        put(250)
        poly=Polygon(rings[0],rings[1:]);t=p.get('data-territory');shapes[p.get('id')[8:]]=(t,poly);territories.setdefault(t,[]).append(poly)
    h=nonlocal_h[0]
    dest=[r for r in destinations if r['territoire'] in territories]; assert len(dest)==nd
    for r in dest:
        pt=Point(float(r['x']),float(r['y']));t,p=shapes[r['surface']];assert t==r['territoire'] and p.contains(pt) and sum(q.contains(pt) for _,q in shapes.values())==1
    union={t:unary_union(p) for t,p in territories.items()}; bounds=unary_union(list(union.values())).bounds;x0,y0,x1,y1=bounds; pad=65; scale=3; vx=x0-pad;vy=y0-pad; W=math.ceil((x1-x0+2*pad)*scale);H=math.ceil((y1-y0+2*pad)*scale); vb=f'{vx} {vy} {W/scale} {H/scale}';top=110;bottom=80;used=set()
    def xy(x,y): return round((x-vx)*scale),round((y-vy)*scale)
    def asset(k):
        used.add(k);return Image.open(root/rows[k]['preferred']['path']).convert('RGBA')
    def crop(k):
        a=asset(k);return a.crop(a.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox())
    def render(e):
        r=ET.Element(ns+'svg',{'viewBox':vb,'width':str(W),'height':str(H)});r.extend(e)
        return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r),output_width=W,output_height=H))).convert('RGBA')
    masks={}
    for t in union:
        elems=[ET.Element(ns+'path',{'d':pd(union[t]),'fill':'white','fill-rule':'evenodd'})]
        for p in paths:
            if p.get('data-territory')==t:
                q=copy.deepcopy(p);q.set('fill','white');elems.append(q)
        masks[t]=render(elems).getchannel('A')
    land=Image.new('L',(W,H))
    for m in masks.values(): land=ImageChops.lighter(land,m)

    # background textures
    ocean_tile=asset('B01-O02').convert('RGB'); ocean_tile=ImageOps.fit(ocean_tile,(max(1,W//2),max(1,H//2)))
    ocean=Image.new('RGB',(W,H))
    for j in range(3):
        for i in range(3): ocean.paste(ocean_tile,(i*ocean_tile.width,j*ocean_tile.height))
    ocean=Image.blend(ImageEnhance.Contrast(ocean).enhance(.48),Image.new('RGB',(W,H),'#294f5d'),.52)
    ocean=ImageEnhance.Color(ocean).enhance(.92)
    im=ocean.convert('RGBA')
    paper=ImageEnhance.Contrast(ImageOps.fit(asset('B01-P02').convert('RGB'),(W,H))).enhance(1.28)
    colors={t:palette[i%len(palette)] for i,t in enumerate(territories)}
    for t,m in masks.items():
        tex=ImageOps.colorize(ImageOps.grayscale(paper),'#5e4129','#f9e3ae',mid=colors[t],midpoint=166)
        tex=ImageEnhance.Color(tex).enhance(1.05)
        im.paste(tex,(0,0),m)

    def stamp(k,x,y,w,t=None,anchor=False,opacity=1):
        a=crop(k)
        a=a.resize((round(w*scale),round(a.height*w*scale/a.width)),Image.Resampling.LANCZOS)
        al=a.getchannel('A');rgb=a.convert('RGB')
        if t:
            rgb=Image.blend(ImageEnhance.Color(rgb).enhance(.95),Image.new('RGB',a.size,colors[t]),.08)
        a=rgb.convert('RGBA');a.putalpha(al.point(lambda v:round(v*opacity)))
        px,py=xy(x,y); pos=(px-a.width//2, py-(a.height if anchor else a.height//2))
        layer=Image.new('RGBA',(W,H)); layer.alpha_composite(a,pos)
        if t:
            raw=layer.getchannel('A')
            shade=Image.new('L',(W,H)); shade.paste(raw,(0,4))
            shade=ImageChops.multiply(shade.filter(ImageFilter.GaussianBlur(5)), masks[t]).point(lambda v:round(v*.22))
            shadow=Image.new('RGBA',(W,H),'#58412c'); shadow.putalpha(shade)
            im.alpha_composite(shadow)
            layer.putalpha(ImageChops.multiply(raw,masks[t]))
        elif not anchor:
            layer.putalpha(ImageChops.multiply(layer.getchannel('A'), ImageChops.invert(land)))
        im.alpha_composite(layer)
        return pos,a.size

    # region-specific terrain themes
    rng=np.random.default_rng(int(rid[1:])*771)
    placements=[]; occupied=[]; maskarrays={t:np.asarray(m) for t,m in masks.items()}; citypts=[xy(float(r['x']),float(r['y'])) for r in dest]
    def keys_for(rid,t):
        if rid=='R05':
            if t=='TX': return ['B02-M06','B02-M07','B03-F03','B03-F05','B03-F01']
            if t=='LA': return ['B03-F05','B03-F06','B03-F03','B02-M07']
            return ['B03-F05','B03-F03','B02-M07','B03-F01']
        if rid=='R06':
            if t=='IND-01': return ['B03-F04','B03-F05','B02-M07']
            if t in ('MN','WI','MI'): return ['B03-F04','B03-F05','B03-F02','B02-M07']
            return ['B03-F05','B03-F03','B02-M07','B03-F01']
        # R07
        if t in ('KY','TN','AR'): return ['B03-F05','B03-F03','B02-M07','B02-M03']
        return ['B03-F03','B03-F05','B02-M07','B03-F01']
    for t,g in union.items():
        gx,gy,gX,gY=g.bounds; area=g.area
        n=max(1,min(5,round(area/7000)))
        if rid=='R05' and t=='TX': n=max(n,4)
        if rid=='R06' and t in ('MN','MI'): n=max(n,4)
        if rid=='R07': n=max(n,2)
        keys=keys_for(rid,t)
        for j in range(n):
            k=keys[j%len(keys)];a=crop(k);best=None
            for w in [min(88,max(25,math.sqrt(area)*.49)), min(63,max(18,math.sqrt(area)*.34)), min(42,max(12,math.sqrt(area)*.22))]:
                ww=round(w*scale);hh=round(a.height*ww/a.width);aa=np.asarray(a.getchannel('A').resize((ww,hh)),dtype=float);total=aa.sum()
                for _ in range(220):
                    x,y=rng.uniform(gx,gX),rng.uniform(gy,gY);px,py=xy(x,y);l,u=px-ww//2,py-hh//2;b=box(l-5,u-5,l+ww+5,u+hh+5)
                    if l<0 or u<0 or l+ww>W or u+hh>H or any(b.intersects(z) for z in occupied) or any(b.distance(Point(p))<40 for p in citypts):
                        continue
                    coverage=float((aa*maskarrays[t][u:u+hh,l:l+ww]/255).sum()/total)
                    if coverage>=.985:
                        best=(x,y,w,coverage,b);break
                if best: break
            if best:
                x,y,w,c,b=best; stamp(k,x,y,w,t,opacity=.96); occupied.append(b); placements.append(dict(asset=k,territory=t,x=x,y=y,width=w,coverage=c))

    # borders / compass / light ornaments
    im.alpha_composite(render([ET.Element(ns+'path',{'d':pd(q),'fill':'none','stroke':'#33291f','stroke-width':'2','stroke-linejoin':'round'}) for q in union.values()]))
    stamp('B05-O01',vx+28,vy+28,46)
    if rid=='R05':
        stamp('B05-O02',x1+12,y0+25,38)
    elif rid=='R06':
        stamp('B05-O03',x1+5,y0+30,38)
    elif rid=='R07':
        stamp('B05-O04',x1+8,y0+28,34)

    d=ImageDraw.Draw(im);sizes={'M':30,'V':23,'P':19,'L':20};mk={'M':'B04-M01','V':'B04-V01','P':'B04-P01','L':'B04-L01'};anchors=[];block=[]
    for r in sorted(dest,key=lambda r:float(r['y'])):
        x,y=float(r['x']),float(r['y']);p=xy(x,y);pos,sz=stamp(mk[r['categorie']],x,y,sizes[r['categorie']],anchor=True);block.append(box(pos[0]-3,pos[1]-3,pos[0]+sz[0]+3,pos[1]+sz[1]+3));anchors.append(dict(id=r['id'],name=r['nom_americain'],x=x,y=y,screen_anchor=p,image_box=[pos,sz]))
    d=ImageDraw.Draw(im)
    def label(s,p,f,city=False):
        ww=f.getlength(s)+12;hh=f.size+12;best=None
        for rad in ([17,30,45,65,90,120,160,210,270] if city else [0,25,50,80,120,170,230]):
            for deg in [0,180,45,135,-45,-135,90,-90]:
                a=math.radians(deg);cx=p[0]+math.cos(a)*(rad+ww/2 if rad else 0);cy=p[1]+math.sin(a)*(rad+hh/2 if rad else 0);b=box(cx-ww/2,cy-hh/2,cx+ww/2,cy+hh/2)
                if box(10,10,W-10,H-10).covers(b) and not any(b.intersects(o) for o in block): best=(cx,cy,b); break
            if best: break
        if best is None:
            return
        cx,cy,b=best; block.append(b)
        if city:
            q=(max(b.bounds[0],min(p[0],b.bounds[2])),max(b.bounds[1],min(p[1],b.bounds[3])));d.line([p,q],fill='#ead7ac',width=5);d.line([p,q],fill='#4c3928',width=2)
        d.text((cx,cy),s,font=f,anchor='mm',fill='#38291d',stroke_width=3,stroke_fill='#f2dfb6')
    for a in anchors: label(a['name'],a['screen_anchor'],font(25),True)
    for a in anchors:
        px,py=a['screen_anchor']; d.ellipse((px-4,py-4,px+4,py+4),fill='#8b382c',outline='#fff2d6')
    for t,g in union.items():
        p=g.representative_point(); label(names[t],xy(p.x,p.y),font(23))

    canvas=ImageOps.fit(asset('B01-P02').convert('RGB'),(W,H+top+bottom)).convert('RGBA')
    canvas.alpha_composite(im,(0,top))
    d=ImageDraw.Draw(canvas); d.rectangle((2,top,W-3,H+top-1),outline='#30251d',width=5)
    d.text((30,55),f'BB WORLD LAB — {name.upper()}',font=font(min(42,int(W/36))),anchor='lm',fill='#39271c')
    d.text((W-25,55),rid,font=font(27),anchor='rm',fill='#39271c')
    d.text((30,H+top+bottom//2),f'C02 • {len(territories)} territoires • {nd} destinations • Reliefs indicatifs',font=font(min(22,int(W/49))),anchor='lm',fill='#39271c')
    full=out/f'{rid}.png'; canvas.convert('RGB').save(full)
    preview=canvas.copy(); preview.thumbnail((1050,1050)); preview.convert('RGB').save(out/f'{rid}-apercu.png')
    reports.append(dict(region=rid,name=name,surfaces=len(paths),vertices=verts,fingerprint=h,territories=list(territories),destinations=anchors,placements=placements,assets_used=sorted(used),dimensions=canvas.size,sha256=sh(full)))
    print(rid,canvas.size,verts,len(placements),flush=True)
assert sh(src)==before and sh(ds)==db
(out/'controle.json').write_text(json.dumps(dict(source_commit=cat['source_commit'],source_blob=cat['source_blob'],geometry_sha256=before,destinations_sha256=db,assets_checked=32,preferred_revisions_checked=6,regions=reports,certification='exploratory'),ensure_ascii=False,indent=2))
