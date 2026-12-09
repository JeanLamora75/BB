"""Qualify actual RUN bytes, source transforms and normalized contour masks.
Not a photometric edge detector; never promote an asset or close a QA gate."""
import argparse, csv, hashlib, importlib.util, io, json, math, re, tempfile, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
import cairosvg,numpy as np
from PIL import Image,ImageDraw
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
from scipy.ndimage import distance_transform_edt
ROOT=Path(__file__).resolve().parents[3]
DIR=ROOT/'scripts/world/archive'
NS='{http://www.w3.org/2000/svg}'
def mod(name,path):
    s=importlib.util.spec_from_file_location(name,ROOT/path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
o=mod('optimization','scripts/world/optimization/optimize.py')
p=mod('package','scripts/world/run/package.py')
a=mod('archive','scripts/world/archive/archive.py')
require=p.require
def poly(path):
    rings=[[tuple(map(float,v)) for v in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',r)] for r in re.split(r'M\s*',path.get('d'))[1:]]
    return Polygon(rings[0],rings[1:])
def path_data(g):
    if g.geom_type=='Polygon':return ' '.join('M '+' L '.join(f'{x:.12g},{y:.12g}' for x,y in a.coords)+' Z' for a in [g.exterior,*g.interiors])
    return ' '.join(path_data(x) for x in g.geoms)
def territories(paths):
    by={}
    for path in paths:by.setdefault(path.get('data-territory'),[]).append(poly(path))
    return by
def draw(paths,dim,t,stroke):
    W,H=dim;svg=ET.Element(NS+'svg',{'viewBox':f'0 0 {W} {H}','width':str(W),'height':str(H)})
    group=ET.SubElement(svg,NS+'g',{'fill':'none','stroke':'white','stroke-width':str(stroke),'stroke-linejoin':'round','stroke-linecap':'round','transform':'matrix('+' '.join(str(v) for v in t)+')'})
    for d in paths:ET.SubElement(group,NS+'path',{'d':d})
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(svg),output_width=W,output_height=H))).convert('RGBA').getchannel('A')
def resize_mask(im,dim,scale):
    w,h=im.size;W,H=dim;bw,bh=W/scale,H/scale
    right=max(0,math.ceil(bw-1e-10)-w);extra=max(0,math.ceil(bh-1e-10)-h)
    canvas=Image.new('L',(w+right,h+extra));canvas.paste(im,(0,0))
    return canvas.resize(dim,Image.Resampling.LANCZOS,box=(0,0,min(canvas.width,bw),min(canvas.height,bh)))
def compare(actual,expected,tol):
    require(actual.any() and expected.any() and actual.shape==expected.shape,'Empty mask')
    d=np.concatenate((distance_transform_edt(~expected)[actual],distance_transform_edt(~actual)[expected]))
    return {'maxDistancePx':float(d.max()),'p95DistancePx':float(np.percentile(d,95)),'outsideTolerancePixels':int(np.count_nonzero(d>tol)),'symmetricDifferencePixels':int(np.count_nonzero(actual!=expected)),'pass':bool(d.max()<=tol)}
def fit(bounds,viewport,z):
    x,y,w,h=bounds;W,H=viewport;s=min(W/w,H/h)*z
    return s,W/2-s*(x+w/2),H/2-s*(y+h/2)
def roundtrip(t,point,n=1000):
    a,b,c,d,e,f=t;x,y=point
    for _ in range(n):x,y=((a*x+e)-e)/a,((d*y+f)-f)/d
    return math.hypot(x-point[0],y-point[1])
def run(archive,out):
    cfg=a.CFG;a.verify(archive);out.mkdir(parents=True,exist_ok=False)
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp)
        with zipfile.ZipFile(archive/cfg['runPackage']) as z:
            for n in z.namelist():
                require(not n.endswith('/'),'Unexpected directory entry');p.safe(root,n).parent.mkdir(parents=True,exist_ok=True);p.safe(root,n).write_bytes(z.read(n))
        package=p.validate(root)
        cat=p.load(root/'run-catalogue.json');sess=p.load(root/'session-manifest.json')
        master=ET.parse(root/sess['sources']['master']['path']).getroot();regional=ET.parse(root/sess['sources']['regions']['path']).getroot()
        source_paths=[x for x in master.iter(NS+'path') if x.get('id','').startswith('surface-')]
        require(len(source_paths)==222,'Master surface count')
        by=territories(source_paths);polys={x.get('id')[8:]:(x.get('data-territory'),poly(x)) for x in source_paths}
        regions={r['id']:r['territoryIds'] for r in sess['regions']}
        with (root/sess['sources']['destinations']['path']).open() as f:dest=list(csv.DictReader(f))
        require(len(dest)==50 and len({d['id'] for d in dest})==50,'Corpus mismatch')
        for d in dest:
            t,shape=polys[d['surface']];pt=Point(float(d['x']),float(d['y']))
            require(t==d['territoire'] and shape.contains(pt) and sum(t in ts for ts in regions.values())==1,'Destination assignment mismatch')
        native={};png={}
        for spec in cfg['archives']:
            n=spec['file']
            if 'pilots-' not in n and 'regions-batch-' not in n and 'markers-' not in n:continue
            with zipfile.ZipFile(archive/n) as z:
                e=json.loads(z.read('evidence.json'))
                require(e['sourceCommit']==cfg['sourceCommit'],'Native source mismatch')
                for r in e.get('maps',e.get('markers',[])):
                    rid=r['id'];native[rid]=r
                    for k in ('candidate','frame') if 'maps' in e else ('candidate',):
                        name=rid+'-'+k+'.png';data=z.read(name)
                        require(p.digest(data)==e['files'][name],'Native PNG digest mismatch')
                        png[name]=data
        require(len(png)==30,'Native inventory mismatch')
        def outline(rid):
            if rid=='R00':
                return [x.get('d') for x in regional.find(NS+'g[@id="region-outlines"]').iter(NS+'path')],[path_data(unary_union([poly for t in ts for poly in by[t]])) for ts in regions.values()]
            paths=regional.find(NS+f'g[@id="region-{rid}"]').findall(NS+'path');local=territories(paths);extra=rid in ('R05','R06','R07')
            require(set(local)==set(regions[rid]),'Regional territory mismatch')
            return ([x.get('d') for x in paths] if extra else [])+[path_data(unary_union(v)) for v in local.values()],([path_data(poly(x)) for x in source_paths if x.get('data-territory') in regions[rid]] if extra else [])+[path_data(unary_union(by[t])) for t in regions[rid]]
        assets={r['assetId']:r for r in cat['assets']};records=[];replay={};maps=[];anchors=[];proofs=[]
        for r in cat['assets']:
            aid=r['assetId'];kind=r['kind'];rid=r['mapId'] or r['sourceAssetIds'][0];name=rid+('-frame.png' if kind=='frame' else '-candidate.png')
            data=png[name];require(p.digest(data)==r['sourcePngSha256'],'Native provenance mismatch')
            with Image.open(io.BytesIO(data)) as im:
                im.load()
                dim=[r['width'],r['height']];limit=max(dim);ref,scale,dy=o.resize(im,limit,kind=='marker')
            require(list(ref.size)==dim and abs(scale-r['scale'])<1e-12,'Resize replay dimensions mismatch')
            key=(name,limit,r['encoding'])
            if key not in replay:replay[key]=o.encode(ref,r['encoding'])
            blob=(root/r['path']).read_bytes()
            same=p.digest(replay[key])==r['sha256']
            stats=o.metrics(ref,blob,r['encoding'])
            require(stats['eligible'] and stats['alphaExact'],'Pixel/alpha eligibility mismatch')
            record={'assetId':aid,'kind':kind,'dimensions':dim,'byteExactEncoderReplay':same,'alphaExact':stats['alphaExact'],'psnrDb':stats['psnrDb'],'mae':stats['mae']}
            if kind=='marker':
                require(p.anchor_valid([native[rid]['anchorPixels'][0]*scale,native[rid]['anchorPixels'][1]*scale+dy],*dim),'Marker replay anchor mismatch')
            else:
                n=native[rid];t=list(n['transform'])
                if kind=='frame':t[5]+=n['frame'][0]
                expected=[v*scale for v in t]
                error=max(abs(x-y) for x,y in zip(expected,r['transform']))
                require(error<1e-8,'Affine provenance mismatch')
                x,y,w,h=r['viewBounds'];points=[(x,y),(x+w,y),(x,y+h),(x+w,y+h),(x+w/2,y+h/2)]
                one=max(roundtrip(r['transform'],v,1) for v in points)
                many=max(roundtrip(r['transform'],v) for v in points)
                require(one<=1e-6 and many<=.001,'Roundtrip tolerance exceeded')
                record.update(affineMaxError=error,roundtripOneSvg=one,roundtrip1000Svg=many)
                if kind=='map':
                    actual_paths,expected_paths=outline(rid)
                    actual_mask=draw(actual_paths,n['dimensions'],n['transform'],2/r['transform'][0])
                    actual=np.asarray(resize_mask(actual_mask,dim,scale))>127
                    expected=np.asarray(draw(expected_paths,dim,r['transform'],2/r['transform'][0]))>127
                    metric=compare(actual,expected,cfg['geometryToleranceVariantPx'])
                    points_here=[d for d in dest if rid!='R00' and d['territoire'] in regions[rid]]
                    for d in points_here:
                        px,py=float(d['x']),float(d['y']);a_,_,_,_,e_,f_=r['transform'];ax,ay=a_*px+e_,a_*py+f_
                        require(0<=ax<dim[0] and 0<=ay<dim[1],'Anchor outside variant')
                        marker=assets[sess['profiles'][r['profile']]['markers']['B04-'+d['categorie']+'01']]
                        for viewport in cfg['viewports']:
                            for zoom in cfg['zoomLevels']:
                                ss,tx,ty=fit(r['viewBounds'],viewport,zoom)
                                target=(ss*px+tx,ss*py+ty)
                                via=(ss*((ax-e_)/a_)+tx,ss*((ay-f_)/a_)+ty)
                                css_error=math.hypot(via[0]-target[0],via[1]-target[1])
                                w=marker['cssWidth']*2;h=round(marker['height']*w/marker['width'])
                                left=round(target[0]*2-w/2);top=round(target[1]*2-h)
                                placement_error=math.hypot((left+w/2)/2-target[0],(top+h)/2-target[1])
                                anchors.append({'assetId':aid,'destination':d['id'],'viewportCss':viewport,'zoom':zoom,'affineErrorCssPx':css_error,'placementErrorCssPx':placement_error})
                    maps.append({'assetId':aid,'raster':metric,'destinations':len(points_here)})
                    if r['profile']=='standard' and rid in ('R00','R05','R11') and aid.endswith('-default'):
                        with Image.open(io.BytesIO(blob)) as dec:proof=dec.convert('RGBA')
                        rgba=np.zeros((*expected.shape,4),dtype=np.uint8);rgba[expected]=(0,220,240,115);rgba[actual&~expected]=(255,40,65,255)
                        proof.alpha_composite(Image.fromarray(rgba));d=ImageDraw.Draw(proof)
                        for row in points_here:
                            a_,_,_,_,e_,f_=r['transform'];x=a_*float(row['x'])+e_;y=a_*float(row['y'])+f_
                            d.ellipse((x-5,y-5,x+5,y+5),outline='#ff0044',width=2)
                        proof.thumbnail((1000,1000));file=out/(rid+'-standard-overlay.png');proof.convert('RGB').save(file);proofs.append(file.name)
            records.append(record)
            print(aid,'replay',same,flush=True)
        pairs=0
        for prof,v in sess['profiles'].items():
            for rid,row in v['maps'].items():
                f=assets[row['optionalFramePair']['fund']];fr=assets[row['optionalFramePair']['frame']]
                budget=v['limits']['world' if rid=='R00' else 'region'];p.check_pair(f,fr,budget);pairs+=1
        require(len(records)==92 and len(maps)==41 and pairs==39 and len(anchors)==954,'Unexpected qualification coverage')
        report={'version':cfg['version'],'sourceCommit':cfg['sourceCommit'],'approvalCommit':cfg['approvalCommit'],'package':package,'recordCount':len(records),'byteExactReplayCount':sum(x['byteExactEncoderReplay'] for x in records),'alphaExactCount':sum(x['alphaExact'] for x in records),'maps':maps,'anchorPlacements':anchors,'maxAnchorPlacementErrorCssPx':max(x['placementErrorCssPx'] for x in anchors),'maxAffineAnchorErrorCssPx':max(x['affineErrorCssPx'] for x in anchors),'maxRoundtrip1000Svg':max(x.get('roundtrip1000Svg',0) for x in records),'pairCount':pairs,'records':records,'proofs':{n:p.digest((out/n).read_bytes()) for n in proofs},'limitations':['Normalized source outline masks resampled at the RUN scale, not photometric contour extraction.','Byte-exact encoder replay checks the actual compressed images.','Static supersampled anchor calculations, not a browser or gesture test.','No automatic activation or global QA gate closure.']}
        report['status']='pass' if report['byteExactReplayCount']==92 and all(x['raster']['pass'] for x in maps) and report['maxAnchorPlacementErrorCssPx']<=cfg['anchorToleranceCssPx'] else 'review-required'
        p.save(out/'evidence.json',report)
        print(json.dumps({k:report[k] for k in ('status','recordCount','byteExactReplayCount','alphaExactCount','maxAnchorPlacementErrorCssPx','maxAffineAnchorErrorCssPx','maxRoundtrip1000Svg','pairCount')},indent=2))
if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser();parser.add_argument('--archive',type=Path,required=True);parser.add_argument('--output',type=Path,required=True);v=parser.parse_args();run(v.archive,v.output)
