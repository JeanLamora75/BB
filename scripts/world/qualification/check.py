"""Reproduce approved pilots and measure independent contour and anchor evidence."""
import argparse
import copy
import importlib.util
import io
import json
import math
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET
from unittest.mock import patch

import cairosvg
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image, ImageDraw
from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT=Path(__file__).resolve().parents[3]
NS='{http://www.w3.org/2000/svg}'
HERE=ROOT/'scripts/world/qualification'

def module(name,path):
    spec=importlib.util.spec_from_file_location(name,ROOT/path)
    obj=importlib.util.module_from_spec(spec);spec.loader.exec_module(obj)
    return obj

p=module('pilots','scripts/world/v2/produce_pilots.py')
m=module('markers','scripts/world/markers/produce.py')
require=p.require

def path_d(g):
    if g.geom_type=='Polygon':
        return ' '.join('M '+' L '.join(f'{x:.12g},{y:.12g}' for x,y in a.coords)+' Z' for a in [g.exterior,*g.interiors])
    return ' '.join(path_d(part) for part in g.geoms)

def render_normalized(paths,spec):
    x,y,w,h=spec['viewBounds'];W,H=spec['dimensions']
    svg=ET.Element(NS+'svg',{'viewBox':f'{x} {y} {w} {h}','width':str(W),'height':str(H)})
    group=ET.SubElement(svg,NS+'g',{'fill':'none','stroke':'white','stroke-width':str(2/spec['transform'][0]),'stroke-linejoin':'round','stroke-linecap':'round'})
    for d in paths: ET.SubElement(group,NS+'path',{'d':d})
    raw=cairosvg.svg2png(bytestring=ET.tostring(svg),output_width=W,output_height=H)
    with Image.open(io.BytesIO(raw)) as im:
        return np.asarray(im.convert('RGBA').getchannel('A'))>127

def expected_paths(spec,pilot):
    by={}
    for s in pilot['surfaces']:
        rings=[[(z['x'],z['y']) for z in ring] for ring in s['rings']]
        by.setdefault(s['territoryId'],[]).append(Polygon(rings[0],rings[1:]))
    regions=pilot['regions'] if spec['id']=='R00' else pilot['regions'][:1]
    groups=[r['territoryIds'] for r in regions] if spec['id']=='R00' else [[t] for t in regions[0]['territoryIds']]
    return [path_d(unary_union([poly for t in ts for poly in by[t]])) for ts in groups]

def compare_masks(actual,reference,tolerance):
    require(actual.shape==reference.shape and actual.any() and reference.any(),'Empty or incompatible masks')
    da=distance_transform_edt(~reference)[actual]
    dr=distance_transform_edt(~actual)[reference]
    d=np.concatenate((da,dr))
    return {'actualPixels':int(actual.sum()),'referencePixels':int(reference.sum()),'symmetricDifferencePixels':int(np.count_nonzero(actual!=reference)),
            'maxDistancePx':float(d.max()),'p95DistancePx':float(np.percentile(d,95)),'outsideTolerancePixels':int(np.count_nonzero(d>tolerance)),
            'toleranceNativePx':tolerance,'pass':bool(d.max()<=tolerance)}

def fit(bounds,viewport):
    x,y,w,h=bounds;W,H=viewport
    s=min(W/w,H/h)
    return s,(W-s*w)/2-s*x,(H-s*h)/2-s*y

def viewport_proof(out,spec,neutral,pilot,markers,cfg,viewport):
    W,H=viewport;k=cfg['supersampling']
    s,tx,ty=fit(spec['viewBounds'],viewport)
    a,_,_,_,e,f=spec['transform']
    # Output pixel centres map into the native background using the same master transform.
    im=neutral.transform((W*k,H*k),Image.Transform.AFFINE,(a/(s*k),0,e-a*tx/s,0,a/(s*k),f-a*ty/s),resample=Image.Resampling.BICUBIC,fillcolor='#202e32').convert('RGBA')
    positions=[]
    if spec['id']=='R01':
        territories=set(pilot['regions'][0]['territoryIds'])
        for d in pilot['destinations']:
            if d['territoryId'] not in territories:continue
            px,py=d['x']*s+tx,d['y']*s+ty
            width=cfg['widthsCss'][d['category']]*k
            symbol=markers[d['category']]
            height=round(symbol.height*width/symbol.width)
            img=symbol.resize((width,height),Image.Resampling.LANCZOS)
            left=round(px*k-width/2);top=round(py*k-height)
            rendered=((left+width/2)/k,(top+height)/k)
            err=math.hypot(rendered[0]-px,rendered[1]-py)
            positions.append({'id':d['id'],'name':d['americanName'],'master':[d['x'],d['y']],'targetCss':[px,py],'renderedAnchorCss':rendered,'errorCssPx':err})
            im.alpha_composite(img,(left,top))
    require(len(positions)==(6 if spec['id']=='R01' else 0),'Unexpected marker count')
    im.convert('RGB').resize((W,H),Image.Resampling.LANCZOS).save(out/f"{spec['id']}-{W}x{H}-preview.png")
    draw=ImageDraw.Draw(im)
    for d in positions:
        x,y=(v*k for v in d['targetCss'])
        draw.rectangle((x-22*k,y-22*k,x+22*k,y+22*k),outline='#19c9dc',width=k)
        draw.line((x-4*k,y,x+4*k,y),fill='#ff2244',width=k)
        draw.line((x,y-4*k,x,y+4*k),fill='#ff2244',width=k)
    im.convert('RGB').resize((W,H),Image.Resampling.LANCZOS).save(out/f"{spec['id']}-{W}x{H}-anchors.png")
    collisions=[]
    for i,a in enumerate(positions):
        for b in positions[i+1:]:
            dx=a['targetCss'][0]-b['targetCss'][0];dy=a['targetCss'][1]-b['targetCss'][1]
            if abs(dx)<44 and abs(dy)<44:collisions.append([a['id'],b['id']])
    return {'viewportCss':[W,H],'positions':positions,'maxAnchorErrorCssPx':max((z['errorCssPx'] for z in positions),default=0),'squareTargetOverlapPairs':collisions,'scope':'static proof, no grouping or browser hit testing'}

def run(out):
    cfg=p.load_json(HERE/'manifest.json')
    require(cfg['sourceCommit']==p.SOURCE==m.SOURCE,'Source pin mismatch')
    subprocess.run(['git','merge-base','--is-ancestor',p.SOURCE,'HEAD'],cwd=ROOT,check=True)
    subprocess.run(['git','diff','--exit-code',p.SOURCE,'HEAD','--','assets/world','_bmad-output/planning-artifacts/architecture/spike-world','_bmad-output/test-artifacts/world/wl03','scripts/world/catalogues','scripts/world/spike/historical','scripts/world/runtime/read-pilot.mjs'],cwd=ROOT,check=True)
    pilot=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {readPilotSources} from './scripts/world/runtime/read-pilot.mjs'; console.log(JSON.stringify(readPilotSources()))"],cwd=ROOT,text=True))
    out.mkdir(parents=True,exist_ok=False)
    markers={}
    for row in m.load(m.DIR/'catalogue.json')['resources']:
        src=ROOT/row['path'];require(m.sha(src)==row['sha256'],'Marker source mismatch')
        with Image.open(src) as im: cropped,info=m.crop_marker(im)
        dest=out/(row['id']+'-approved-replay.png');cropped.save(dest)
        require(m.sha(dest)==cfg['approvedMarkers'][row['id']],'Approved marker replay mismatch')
        markers[row['id'][4]]=cropped
    root=ET.parse(p.BASE/'checkpoint-wl03/WL03-1b-regions.svg').getroot()
    assets=p.Assets(p.load_json(p.CATALOGUE))
    results=[]
    for spec in p.load_json(p.MANIFEST)['maps']:
        p.validate_map(spec)
        calls=[]
        real=cairosvg.svg2png
        def trace(*args,**kwargs):
            calls.append(kwargs['bytestring'])
            return real(*args,**kwargs)
        with patch.object(cairosvg,'svg2png',side_effect=trace):
            raw,_=(p.world if spec['id']=='R00' else p.pacific)(root,assets.open)
        neutral=p.harmonize(raw,assets.open('B01-P02').convert('RGB'),spec['profile'])
        file=out/(spec['id']+'-approved-replay.png');neutral.save(file)
        require(p.sha(file)==cfg['approvedPilots'][spec['id']],'Approved pilot replay mismatch')
        # Last SVG call in both immutable composers is the painted outline layer.
        outline=ET.fromstring(calls[-1])
        require([float(v) for v in outline.get('viewBox').split()]==spec['viewBounds'],'Actual outline viewBox mismatch')
        require([int(outline.get('width')),int(outline.get('height'))]==spec['dimensions'],'Actual outline size mismatch')
        paths=[v.get('d') for v in outline.iter(NS+'path')]
        require(all(paths),'Invalid traced outline')
        actual=render_normalized(paths,spec)
        expected=render_normalized(expected_paths(spec,pilot),spec)
        metric=compare_masks(actual,expected,cfg['rasterToleranceNativePx'])
        # White = overlap, cyan = source only, red = painted only.
        diff=np.zeros((*actual.shape,3),dtype=np.uint8)
        diff[actual&expected]=(230,230,230);diff[expected&~actual]=(0,220,240);diff[actual&~expected]=(255,50,70)
        Image.fromarray(diff).save(out/(spec['id']+'-contour-diff.png'))
        views=[viewport_proof(out,spec,neutral,pilot,markers,cfg,v) for v in cfg['viewports']]
        results.append({'id':spec['id'],'approvedReplaySha256':p.sha(file),'tracedOutlinePaths':len(paths),'raster':metric,'viewports':views})
    report={'sourceCommit':p.SOURCE,'buildCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'approvedReplay':'6/6 exact SHA-256','maps':results,
            'status':'pass' if all(r['raster']['pass'] and all(v['maxAnchorErrorCssPx']<=cfg['anchorToleranceCssPx'] for v in r['viewports']) for r in results) else 'review-required',
            'limitations':['Normalized stroke comparison of actual traced outline path versus master unions, not photometric edge detection.','Static supersampled proof, not browser/gesture/accessibility qualification.','No grouping applied in static previews.'],
            'files':{x.name:p.sha(x) for x in sorted(out.glob('*.png'))}}
    (out/'evidence.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print(json.dumps(report,indent=2))
    return report

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,required=True)
    run(parser.parse_args().output)
