"""World Lab V2 regional candidate production, split into four independent batches."""
import argparse
import copy
import csv
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET
from unittest.mock import patch
import cairosvg
from PIL import Image,ImageDraw
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
from recipes import early,group1,group2,group3

ROOT=Path(__file__).resolve().parents[3]
DIR=ROOT/'scripts/world/regions'
NS='{http://www.w3.org/2000/svg}'
def mod(name,relative):
    spec=importlib.util.spec_from_file_location(name,ROOT/relative)
    obj=importlib.util.module_from_spec(spec);spec.loader.exec_module(obj);return obj
q=mod('qualification','scripts/world/qualification/check.py')
p=q.p
require=p.require

def expected_paths(region,pilot,include_surfaces):
    groups={}
    raw=[]
    for s in pilot['surfaces']:
        if s['territoryId'] not in region['territoryIds']:continue
        rings=[[(z['x'],z['y']) for z in ring] for ring in s['rings']]
        poly=Polygon(rings[0],rings[1:])
        groups.setdefault(s['territoryId'],[]).append(poly)
        raw.append(q.path_d(poly))
    return (raw if include_surfaces else [])+[q.path_d(unary_union(groups[t])) for t in groups]

def main(batch,out):
    cfg=p.load_json(DIR/'manifest.json')
    catalogue=p.load_json(DIR/'catalogue.json')
    require(cfg['sourceCommit']==catalogue['sourceCommit']==p.SOURCE,'Source mismatch')
    require(cfg['status']=='candidate-only' and cfg['toleranceNativePx']==1,'Manifest mismatch')
    subprocess.run(['git','merge-base','--is-ancestor',p.SOURCE,'HEAD'],cwd=ROOT,check=True)
    subprocess.run(['git','diff','--exit-code',p.SOURCE,'HEAD','--','assets/world','_bmad-output/planning-artifacts/architecture/spike-world','_bmad-output/test-artifacts/world/wl03','scripts/world/catalogues','scripts/world/spike/historical','scripts/world/runtime/read-pilot.mjs'],cwd=ROOT,check=True)
    pilot=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {readPilotSources} from './scripts/world/runtime/read-pilot.mjs'; console.log(JSON.stringify(readPilotSources()))"],cwd=ROOT,text=True))
    tree=ET.parse(p.BASE/'checkpoint-wl03/WL03-1b-regions.svg').getroot()
    with (p.BASE/'checkpoint-wl02/WL02-destinations-50.csv').open() as f: destinations=list(csv.DictReader(f))
    require(len(destinations)==50,'Destination count')
    assets=p.Assets(catalogue)
    out.mkdir(parents=True,exist_ok=False)
    records=[]
    profile=cfg['profiles'][['early','mid','late','late'][batch]]
    composer=[early,group1,group2,group3][batch]
    for rid in cfg['groups'][batch]:
        reg=next(r for r in pilot['regions'] if r['regionId']==rid)
        paths=tree.find(NS+f'g[@id="region-{rid}"]').findall(NS+'path')
        terr={};shapes={}
        for path in paths:
            rings=[ [tuple(map(float,a)) for a in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',ring)] for ring in re.split(r'M\s*',path.get('d'))[1:] ]
            poly=Polygon(rings[0],rings[1:]);t=path.get('data-territory')
            terr.setdefault(t,[]).append(poly);shapes[path.get('id')[8:]]=(t,poly)
        require(set(terr)==set(reg['territoryIds']),'Territory mismatch')
        dest=[r for r in destinations if r['territoire'] in terr]
        for d in dest:
            point=Point(float(d['x']),float(d['y']))
            t,poly=shapes[d['surface']]
            require(t==d['territoire'] and poly.contains(point) and sum(s.contains(point) for _,s in shapes.values())==1,'Destination mismatch')
        assets.used.clear()
        calls=[];real=cairosvg.svg2png
        def trace(*args,**kwargs):
            calls.append(kwargs['bytestring']);return real(*args,**kwargs)
        with patch.object(cairosvg,'svg2png',side_effect=trace):
            raw,info=composer(rid,paths,terr,dest,assets.open)
        spec={k:info[k] for k in ('dimensions','viewBounds','transform','frame')}
        spec['id']=rid
        # The historical viewBox is affine and uniform; use tolerance for floating-point arithmetic.
        x,y,w,h=spec['viewBounds'];W,H=spec['dimensions'];s,_,_,_,e,f=spec['transform']
        require(s>0 and abs(W/w-s)<1e-9 and abs(H/h-s)<1e-9 and abs(e+s*x)<1e-9 and abs(f+s*y)<1e-9,'Invalid transform')
        neutral=p.harmonize(raw,assets.open('B01-P02').convert('RGB'),profile)
        require(list(neutral.size)==spec['dimensions'],'Size mismatch')
        neutral.save(out/(rid+'-candidate.png'))
        frame=p.make_frame(spec,assets.open);frame.save(out/(rid+'-frame.png'))
        ref_path=ROOT/'_bmad-output/test-artifacts/world/wl03/maps/c05-v2'/f'{rid}.png'
        with Image.open(ref_path) as ref:
            require(ref.size==frame.size,'Historical extent mismatch')
            ref_thumb=ref.convert('RGB');ref_thumb.thumbnail((700,700))
        thumb=neutral.copy();thumb.thumbnail((700,700))
        comparison=Image.new('RGB',(ref_thumb.width+thumb.width+30,max(ref_thumb.height,thumb.height)+35),'#ece0c7')
        draw=ImageDraw.Draw(comparison);draw.text((5,5),'REF C05-V2 '+rid,fill='black');draw.text((ref_thumb.width+20,5),'Neutral candidate '+rid,fill='black')
        comparison.paste(ref_thumb,(5,30));comparison.paste(thumb,(ref_thumb.width+20,30));comparison.save(out/(rid+'-comparison.png'))
        outline=ET.fromstring(calls[-1])
        require([float(v) for v in outline.get('viewBox').split()]==spec['viewBounds'],'Traced extent mismatch')
        actual=q.render_normalized([v.get('d') for v in outline.iter(NS+'path')],spec)
        expected=q.render_normalized(expected_paths(reg,pilot,batch==1),spec)
        metric=q.compare_masks(actual,expected,cfg['toleranceNativePx'])
        # Compare actual historic surface strokes plus territory outlines for C02-V2 only.
        proof=neutral.convert('RGBA');overlay=Image.new('RGBA',neutral.size)
        import numpy as np
        rgba=np.zeros((*actual.shape,4),dtype=np.uint8)
        rgba[actual&expected]=(0,220,240,150);rgba[expected&~actual]=(0,255,255,255);rgba[actual&~expected]=(255,40,65,255)
        proof.alpha_composite(Image.fromarray(rgba));d=ImageDraw.Draw(proof)
        anchors=[]
        for row in dest:
            px,py=p.pixel(spec['transform'],float(row['x']),float(row['y']))
            require(0<=px<W and 0<=py<H,'Anchor outside')
            d.ellipse((px-5,py-5,px+5,py+5),outline='#ff0044',width=2)
            anchors.append({'id':row['id'],'master':[float(row['x']),float(row['y'])],'native':[px,py]})
        proof.convert('RGB').save(out/(rid+'-overlay.png'))
        records.append({**spec,'name':reg['name'],'surfaceCount':len(paths),'destinationCount':len(dest),'anchors':anchors,'profile':profile,'placements':info['placements'],'raster':metric,'sourceAssets':[assets.entries[k] for k in sorted(assets.used)],'referenceSha256':p.sha(ref_path),'status':'candidate-not-RUN'})
        print(rid,neutral.size,'surfaces',len(paths),'destinations',len(dest),'raster',metric,flush=True)
    result={'sourceCommit':p.SOURCE,'buildCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'batch':batch,'maps':records,'status':'pass' if all(r['raster']['pass'] for r in records) else 'review-required','files':{x.name:p.sha(x) for x in sorted(out.glob('*.png'))}}
    (out/'evidence.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    (out/'manifest.json').write_bytes((DIR/'manifest.json').read_bytes())
    print(json.dumps({'status':result['status'],'maps':[{k:r[k] for k in ('id','dimensions','surfaceCount','destinationCount','raster')} for r in records]},indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--batch',type=int,choices=range(4),required=True);a.add_argument('--output',type=Path,required=True);v=a.parse_args();main(v.batch,v.output)
