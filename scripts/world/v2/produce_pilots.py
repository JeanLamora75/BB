"""World Lab V2 candidate compositor. No runtime publication."""
import argparse
import copy
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

import cairosvg
import PIL
from PIL import Image, ImageOps, ImageDraw, ImageEnhance, ImageChops, ImageFilter
from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[3]
BASE = ROOT / '_bmad-output/planning-artifacts/architecture/spike-world'
NS = '{http://www.w3.org/2000/svg}'
SOURCE = '2c201b10c87d6c2d2ae0abf02f466fed92142c1e'
MANIFEST = ROOT / 'scripts/world/v2/manifests/wl05-pilots.json'
CATALOGUE = ROOT / 'scripts/world/v2/catalogues/wl05-pilots.json'

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def load_json(path):
    return json.loads(path.read_text(encoding='utf-8'))

def safe_path(root, relative):
    path = (root / relative).resolve()
    require(not Path(relative).is_absolute() and path.is_relative_to(root.resolve()), 'Invalid source path')
    return path

def pixel(transform, x, y):
    a,b,c,d,e,f = transform
    return a*x+c*y+e, b*x+d*y+f

def validate_map(spec):
    x,y,w,h = spec['viewBounds']
    W,H = spec['dimensions']
    s = W/w
    require(s > 0 and H/h == s and spec['transform'] == [s,0,0,s,-s*x,-s*y], 'Invalid map transform')
    require(pixel(spec['transform'], x+w, y+h) == (W,H), 'Invalid map extent')

class Assets:
    def __init__(self, catalogue):
        source = load_json(ROOT / 'scripts/world/catalogues/wl03.json')
        preferred = {r['id']: {'id':r['id'], **r['preferred'], 'dimensions':r['dimensions'], 'mode':r['mode']} for r in source['resources']}
        self.entries = {}
        self.used = set()
        for row in catalogue['resources']:
            require(row == preferred.get(row['id']) and row['id'] not in self.entries, 'Invalid preferred resource')
            path = safe_path(ROOT, row['path'])
            require(sha(path) == row['sha256'], 'Resource hash mismatch: '+row['id'])
            with Image.open(path) as im:
                require(im.format == 'PNG' and list(im.size) == row['dimensions'] and im.mode == row['mode'], 'Resource metadata mismatch')
                im.load()
            self.entries[row['id']] = row

    def open(self, key):
        require(key in self.entries, 'Undeclared asset: '+key)
        require(not key.startswith('B04-') and key not in ('B05-O07','B05-O08'), 'Dynamic asset in neutral composition')
        self.used.add(key)
        with Image.open(safe_path(ROOT, self.entries[key]['path'])) as im:
            return im.convert('RGBA')

def world(root, asset):
    ns = NS
    groups = [g for g in root if re.fullmatch(r'region-R\d{2}',g.get('id',''))]
    require(len(groups)==12, 'Missing regions')
    S=2; W,H=1448*S,1086*S; top=126; bottom=88
    def texture(k,size,scale=1):
     a=asset(k).convert('RGB'); return ImageOps.fit(a,size,method=Image.Resampling.LANCZOS)
    def render_elements(elements):
     r=ET.Element(ns+'svg',{'viewBox':'0 0 1448 1086','width':str(W),'height':str(H)})
     for e in elements:r.append(copy.deepcopy(e))
     return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r),output_width=W,output_height=H))).convert('RGBA')
    # All geography is rendered from original paths plus the existing exact union underlay.
    masks=[]
    for g in groups:
     q=copy.deepcopy(g);q.set('fill','#ffffff');masks.append(render_elements([q]).getchannel('A'))
    land=Image.new('L',(W,H));
    for m in masks:land=ImageChops.lighter(land,m)
    # Ocean at reduced motif scale using mirrored original texture, avoiding hard tile joints.
    a=asset('B01-O01').convert('RGB');a=a.resize((W//2,H//2),Image.Resampling.LANCZOS); ocean=Image.new('RGB',(W,H));
    for j in range(2):
     for i in range(2):
      t=ImageOps.mirror(a) if i else a
      if j:t=ImageOps.flip(t)
      ocean.paste(t,(i*W//2,j*H//2))
    ocean=ImageEnhance.Contrast(ocean).enhance(.62);ocean=Image.blend(ocean,Image.new('RGB',(W,H),'#285964'),.32)
    mapim=ocean.convert('RGBA');paper=texture('B01-P01',(W,H)); paper=ImageEnhance.Contrast(paper).enhance(.72)
    colors=['#b9ac92']*12
    for i,m in enumerate(masks):
     tex=ImageOps.colorize(ImageOps.grayscale(paper),'#483522',colors[i],mid=colors[i],midpoint=175); tex=Image.blend(tex,Image.new('RGB',(W,H),colors[i]),.16);mapim.paste(tex,(0,0),m)
    # Decorative positions are explicitly illustrative; all ink is masked to the owning region.
    placements=[(0,'B02-M04',205,175,125),(0,'B02-M02',245,285,88),(0,'B03-F04',170,215,88),(0,'B03-F03',195,415,88),(1,'B02-M05',373,163,145),(1,'B02-M04',390,231,155),(1,'B02-M03',390,320,128),(1,'B02-M02',389,379,102),(1,'B03-F04',456,263,60),(2,'B02-M06',380,480,112),(2,'B02-M07',334,555,80),(3,'B02-M07',615,197,105),(3,'B03-F03',604,392,86),(4,'B02-M06',537,559,97),(4,'B03-F05',779,606,106),(4,'B03-F03',675,689,72),(5,'B03-F05',782,126,118),(5,'B03-F04',843,260,90),(5,'B03-F03',953,334,82),(6,'B02-M07',760,449,100),(6,'B03-F07',865,492,112),(7,'B03-F05',991,504,105),(7,'B03-F03',1081,624,82),(7,'B03-F04',1014,575,68),(8,'B02-M03',1090,369,106),(8,'B03-F05',1135,426,110),(9,'B02-M02',1260,128,100),(9,'B03-F05',1177,221,90),(10,'B02-M05',275,790,119),(10,'B02-M04',309,864,110),(11,'B02-M01',1326,951,42)]
    placements += [(0,'B03-F04',154,174,74),(0,'B03-F03',167,382,76),(1,'B02-M04',365,199,135),(1,'B02-M03',395,280,123),(1,'B02-M02',375,350,105),(5,'B03-F05',800,160,103),(7,'B03-F03',1017,538,87),(8,'B03-F03',1120,405,85),(9,'B03-F04',1205,171,68),(10,'B02-M03',297,837,100)]
    placements.sort(key=lambda t:(t[0],t[3]))
    def crop(k):
     a=asset(k);box=a.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox();return a.crop(box)
    def stamp(k,x,y,width,region=None):
     a=crop(k);a=a.resize((round(width*S),round(a.height*width*S/a.width)),Image.Resampling.LANCZOS)
     if region is not None:
      alpha=a.getchannel('A'); rgb=ImageEnhance.Color(a.convert('RGB')).enhance(.78); rgb=Image.blend(rgb,Image.new('RGB',a.size,colors[region]),.13); a=rgb.convert('RGBA');a.putalpha(alpha.point(lambda v:round(v*.94)))
     pos=(round(x*S-a.width/2),round(y*S-a.height/2));layer=Image.new('RGBA',(W,H));layer.alpha_composite(a,pos)
     if region is not None:layer.putalpha(ImageChops.multiply(layer.getchannel('A'),masks[region]))
     else:layer.putalpha(ImageChops.multiply(layer.getchannel('A'),ImageChops.invert(land)))
     mapim.alpha_composite(layer)
    for i,k,x,y,w in placements:stamp(k,x,y,w,i)
    # Outline from validated region union, no state boundaries.
    outline=copy.deepcopy(next(g for g in root if g.get('id')=='region-outlines'));outline.set('stroke','#29271f');outline.set('stroke-width','2.7');mapim.alpha_composite(render_elements([outline]))
    for k,x,y,w in [('B05-O01',130,640,145),('B05-O02',720,881,157),('B05-O03',1330,620,130)]:stamp(k,x,y,w)
    return mapim.convert('RGB'), {'placements':placements}

def pacific(root, asset):
    ns = NS
    g = root.find(ns+'g[@id="region-R01"]')
    paths = g.findall(ns+'path')
    require(len(paths)==30, 'Invalid Pacific surface count')
    territories={}
    for p in paths:
        rings = [ [tuple(map(float,a)) for a in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',ring)] for ring in re.split(r'M\s*',p.get('d'))[1:] ]
        territories.setdefault(p.get('data-territory'),[]).append(Polygon(rings[0],rings[1:]))
    S=3; W,H=510*S,670*S; vb='-45 35 510 670'; top=120; bottom=96
    def crop(k):
     a=asset(k);return a.crop(a.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox())
    def render(e):
     r=ET.Element(ns+'svg',{'viewBox':vb,'width':str(W),'height':str(H)});r.extend(e);return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r),output_width=W,output_height=H))).convert('RGBA')
    def pd(g):
     if g.geom_type=='Polygon':return ' '.join('M '+' L '.join(f'{x:.12g},{y:.12g}' for x,y in a.coords)+' Z' for a in [g.exterior,*g.interiors])
     return ' '.join(pd(p) for p in g.geoms)
    union={t:unary_union(p) for t,p in territories.items()}; masks={}
    for t in union:
     elems=[ET.Element(ns+'path',{'d':pd(union[t]),'fill':'white','fill-rule':'evenodd'})]
     for p in paths:
      if p.get('data-territory')==t:
       q=copy.deepcopy(p);q.set('fill','white');elems.append(q)
     masks[t]=render(elems).getchannel('A')
    land=Image.new('L',(W,H));
    for m in masks.values():land=ImageChops.lighter(land,m)
    a=asset('B01-O02').convert('RGB').resize((W//2,H//2),Image.Resampling.LANCZOS);ocean=Image.new('RGB',(W,H))
    for j in range(2):
     for i in range(2):
      z=ImageOps.mirror(a) if i else a
      if j:z=ImageOps.flip(z)
      ocean.paste(z,(i*W//2,j*H//2))
    ocean=Image.blend(ImageEnhance.Contrast(ocean).enhance(.55),Image.new('RGB',(W,H),'#28505b'),.42);im=ocean.convert('RGBA');paper=ImageOps.fit(asset('B01-P02').convert('RGB'),(W,H));paper=ImageEnhance.Contrast(paper).enhance(1.30)
    colors={'WA':'#a9af78','OR':'#c6b67a','NV':'#d5a071','CA':'#d8bc80'}
    for t,m in masks.items():
     tex=ImageOps.colorize(ImageOps.grayscale(paper),'#624329','#ffe0a2',mid=colors[t],midpoint=165);im.paste(Image.blend(tex,Image.new('RGB',(W,H),colors[t]),.04),(0,0),m)
    def xy(x,y):return round((x+45)*S),round((y-35)*S)
    def stamp(k,x,y,w,t=None,opacity=1):
     a=crop(k);a=a.resize((round(w*S),round(a.height*w*S/a.width)),Image.Resampling.LANCZOS);al=a.getchannel('A');rgb=a.convert('RGB')
     if t:rgb=Image.blend(ImageEnhance.Color(rgb).enhance(.94),Image.new('RGB',a.size,colors[t]),.10)
     a=rgb.convert('RGBA');a.putalpha(al.point(lambda v:round(v*opacity)));px,py=xy(x,y);pos=(px-a.width//2,py-a.height//2);layer=Image.new('RGBA',(W,H));layer.alpha_composite(a,pos)
     if t:
      # A soft contact shadow and feathered base ground the drawing without changing its outline.
      raw=layer.getchannel('A'); shade=Image.new('L',(W,H)); shade.paste(raw,(0,4));shade=shade.filter(ImageFilter.GaussianBlur(5));shade=ImageChops.multiply(shade,masks[t]).point(lambda v:round(v*.23));shadow=Image.new('RGBA',(W,H),'#59432b');shadow.putalpha(shade);im.alpha_composite(shadow)
      layer.putalpha(ImageChops.multiply(raw,masks[t]))
     else:layer.putalpha(ImageChops.multiply(layer.getchannel('A'),ImageChops.invert(land)))
     im.alpha_composite(layer);return pos,a.size
    # Proposed decorative clusters, with a containment check against each original territory mask.
    proposals=[('B03-F04',175,119,45,'WA'),('B03-F03',192,144,31,'WA'),('B02-M04',234,112,83,'WA'),('B03-F02',184,169,17,'OR'),('B03-F05',187,183,57,'OR'),('B03-F04',170,205,36,'OR'),('B02-M03',234,245,65,'OR'),('B03-F04',161,238,32,'OR'),('B02-M06',292,345,72,'NV'),('B02-M07',273,390,40,'NV'),('B02-M02',270,329,46,'NV'),('B02-M04',215,369,57,'CA'),('B02-M02',221,395,46,'CA'),('B03-F03',157,271,39,'CA'),('B03-F04',177,287,30,'CA'),('B02-M03',224,430,54,'CA'),('B02-M06',265,478,42,'CA'),('B03-F01',226,488,18,'CA')]
    # Avoid clipping art at shorelines; choose nearby decorative positions only, never city coordinates.
    placements=[]; placement_checks=[]
    import numpy as np
    maskarrays={t:np.asarray(m) for t,m in masks.items()}
    for k,x,y,w,t in proposals:
     a=crop(k); best=None
     for f in [1,.85,.7,.55]:
      ww=round(w*f*S);hh=round(a.height*ww/a.width);aa=np.asarray(a.getchannel('A').resize((ww,hh),Image.Resampling.LANCZOS),dtype=np.float32);total=aa.sum()
      for dx,dy in [(0,0),(-8,0),(8,0),(0,-8),(0,8),(-12,-12),(12,-12),(-12,12),(12,12),(-20,0),(20,0),(0,-20),(0,20)]:
       px,py=xy(x+dx,y+dy);l=px-ww//2;u=py-hh//2
       if l<0 or u<0 or l+ww>W or u+hh>H:continue
       coverage=float((aa*(maskarrays[t][u:u+hh,l:l+ww]/255)).sum()/total)
       if coverage>=.985:
        best=(k,x+dx,y+dy,ww/S,t,coverage);break
      if best:break
     if best:
      k,x,y,w,t,c=best;placements.append((k,x,y,w,t));placement_checks.append({'asset':k,'coverage':c});stamp(k,x,y,w,t,opacity=.96)
    im.alpha_composite(render([ET.Element(ns+'path',{'d':pd(q),'fill':'none','stroke':'#33291f','stroke-width':'2.0','stroke-linejoin':'round'}) for q in union.values()]))
    for k,x,y,w in [('B05-O01',24,154,69),('B05-O02',70,565,87),('B05-O03',367,620,74)]:stamp(k,x,y,w)
    return im.convert('RGB'), {'placements':placements, 'placementChecks':placement_checks, 'proposedCount':len(proposals)}

def reinforce_edges(rgb, strength=0.22):
    gray = ImageOps.grayscale(rgb)
    edge = gray.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(0.5))
    edge = ImageOps.invert(edge)
    edge = ImageEnhance.Contrast(edge).enhance(2.0)
    edge_rgb = Image.merge('RGB', (edge, edge, edge))
    mixed = ImageChops.multiply(rgb, Image.blend(Image.new('RGB', rgb.size, 'white'), edge_rgb, strength))
    return mixed

# subtle parchment overlay to harmonize texture

def apply_parchment_overlay(rgb, parch, amount=0.10):
    tex = ImageOps.fit(parch, rgb.size, method=Image.Resampling.LANCZOS)
    tex = ImageEnhance.Contrast(tex).enhance(1.08)
    tex = ImageEnhance.Color(tex).enhance(0.75)
    mult = ImageChops.multiply(rgb, tex)
    return Image.blend(rgb, mult, amount)

def harmonize(rgb, parch, prof):
    rgb = ImageEnhance.Brightness(rgb).enhance(prof['bright'])
    rgb = ImageEnhance.Contrast(rgb).enhance(prof['cont'])
    rgb = ImageEnhance.Color(rgb).enhance(prof['sat'])
    rgb = reinforce_edges(rgb,prof['edge'])
    rgb = apply_parchment_overlay(rgb,parch,prof['texture'])
    rgb = rgb.filter(ImageFilter.UnsharpMask(radius=1.3,percent=prof['sharp'],threshold=2))
    return Image.blend(rgb,Image.new('RGB',rgb.size,'#e4cfa4'),.045)

def make_frame(spec, asset):
    w,h = spec['dimensions']
    top,bottom = spec['frame']
    frame = ImageOps.fit(asset('B01-P01' if spec['id']=='R00' else 'B01-P02').convert('RGB'),(w,h+top+bottom)).convert('RGBA')
    frame.paste((0,0,0,0),(0,top,w,top+h))
    d=ImageDraw.Draw(frame)
    d.rectangle((2,top,w-3,top+h-1),outline='#30251d',width=5)
    margin=max(8,min(frame.size)//90)
    d.rounded_rectangle((margin,margin,w-margin-1,frame.height-margin-1),radius=12,outline=(53,40,29,160),width=2)
    compass=asset('B05-O01')
    box=compass.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox()
    compass=compass.crop(box)
    cw=max(42,min(frame.size)//22)
    compass=compass.resize((cw,round(compass.height*cw/compass.width)),Image.Resampling.LANCZOS)
    compass.putalpha(compass.getchannel('A').point(lambda v:int(v*.38)))
    frame.alpha_composite(compass,(margin+8,margin+8))
    return frame

def overlay(spec, pilot, rgb):
    # Independent proof drawn from the certified master, not the decorative mask.
    x,y,w,h = spec['viewBounds']
    W,H=spec['dimensions']
    svg=ET.Element(NS+'svg',{'viewBox':f'{x} {y} {w} {h}','width':str(W),'height':str(H)})
    territories = None if spec['id']=='R00' else set(pilot['regions'][0]['territoryIds'])
    selected=[s for s in pilot['surfaces'] if territories is None or s['territoryId'] in territories]
    for s in selected:
        d=' '.join('M '+' L '.join(f"{p['x']},{p['y']}" for p in ring)+' Z' for ring in s['rings'])
        ET.SubElement(svg,NS+'path',{'d':d,'fill':'none','stroke':'#00e7ff','stroke-width':str(1/spec['transform'][0])})
    layer=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(svg),output_width=W,output_height=H))).convert('RGBA')
    result=rgb.convert('RGBA')
    result.alpha_composite(layer)
    d=ImageDraw.Draw(result)
    anchors=[]
    for p in pilot['destinations']:
        if territories is None or p['territoryId'] not in territories:
            continue
        px,py=pixel(spec['transform'],p['x'],p['y'])
        require(0<=px<W and 0<=py<H,'Anchor out of bounds')
        d.ellipse((px-5,py-5,px+5,py+5),outline='#ff0044',width=2)
        anchors.append({'id':p['id'],'master':[p['x'],p['y']],'pixels':[px,py]})
    require(len(selected)==(222 if territories is None else 30) and len(anchors)==(0 if territories is None else 6),'Invalid proof coverage')
    return result, {'surfaceCount':len(selected),'anchors':anchors,'status':'visual-review-required'}

def produce(out):
    manifest=load_json(MANIFEST)
    catalogue=load_json(CATALOGUE)
    require(manifest['sourceCommit']==catalogue['sourceCommit']==SOURCE,'Source pin mismatch')
    require(manifest['status']=='candidate-only' and [s['id'] for s in manifest['maps']]==['R00','R01'],'Invalid candidate manifest')
    require(safe_path(ROOT,manifest['catalogue'])==CATALOGUE,'Invalid catalogue path')
    subprocess.run(['git','merge-base','--is-ancestor',SOURCE,'HEAD'],cwd=ROOT,check=True)
    subprocess.run(['git','diff','--exit-code',SOURCE,'HEAD','--','assets/world','_bmad-output/planning-artifacts/architecture/spike-world','_bmad-output/test-artifacts/world/wl03','scripts/world/catalogues','scripts/world/spike/historical','scripts/world/runtime/read-pilot.mjs'],cwd=ROOT,check=True)
    pilot=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {readPilotSources} from './scripts/world/runtime/read-pilot.mjs'; console.log(JSON.stringify(readPilotSources()))"],cwd=ROOT,text=True))
    root=ET.parse(BASE/'checkpoint-wl03/WL03-1b-regions.svg').getroot()
    assets=Assets(catalogue)
    out.mkdir(parents=True,exist_ok=False)
    records=[]
    for spec in manifest['maps']:
        validate_map(spec)
        assets.used.clear()
        code=spec['id']
        raw,placement=(world if code=='R00' else pacific)(root,assets.open)
        require(list(raw.size)==spec['dimensions'],'Unexpected composition size')
        neutral=harmonize(raw,assets.open('B01-P02').convert('RGB'),spec['profile'])
        neutral.save(out/(code+'-candidate.png'))
        frame=make_frame(spec,assets.open)
        frame.save(out/(code+'-frame.png'))
        proof,geo=overlay(spec,pilot,neutral)
        proof.save(out/(code+'-overlay.png'))
        ref_path=ROOT/'_bmad-output/test-artifacts/world/wl03/maps/c05-v2'/f'{code}.png'
        with Image.open(ref_path) as ref:
            a=ref.convert('RGB'); a.thumbnail((900,900))
        b=neutral.copy(); b.thumbnail((900,900))
        comparison=Image.new('RGB',(a.width+b.width+30,max(a.height,b.height)+35),'#ece0c7')
        draw=ImageDraw.Draw(comparison)
        draw.text((5,5),'REF C05-V2',fill='black')
        draw.text((a.width+20,5),'Neutral candidate',fill='black')
        comparison.paste(a,(5,30)); comparison.paste(b,(a.width+20,30))
        comparison.save(out/(code+'-comparison.png'))
        records.append({**spec,'status':'candidate-not-RUN','sourceAssets':[assets.entries[k] for k in sorted(assets.used)],'placement':placement,'geometryProof':geo,'referenceSha256':sha(ref_path)})
    evidence={'sourceCommit':SOURCE,'buildCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'engine':'world-lab-v2-candidate','pillow':PIL.__version__,'cairosvg':cairosvg.__version__,'maps':records,'status':'technical-candidate-awaiting-visual-approval','files':{p.name:sha(p) for p in sorted(out.glob('*.png'))}}
    (out/'evidence.json').write_text(json.dumps(evidence,indent=2),encoding='utf-8')
    (out/'manifest.json').write_bytes(MANIFEST.read_bytes())
    (out/'catalogue.json').write_bytes(CATALOGUE.read_bytes())
    print(json.dumps({'status':evidence['status'],'maps':[r['id'] for r in records],'files':evidence['files']},indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,required=True)
    produce(parser.parse_args().output)
