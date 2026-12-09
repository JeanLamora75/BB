"""Build and validate a CT06/CT07 candidate package from approved CT24 outputs.
Read-only for certified sources; no runtime activation or implicit Git writes."""
import argparse, hashlib, io, json, math, re, subprocess
from pathlib import Path, PurePosixPath
from PIL import Image

ROOT=Path(__file__).resolve().parents[3]
DIR=ROOT/'scripts/world/run'
PROFILES=('eco','standard','hd')
MAPS=tuple(f'R{i:02}' for i in range(13))
MARKERS=('B04-M01','B04-V01','B04-P01','B04-L01')
def require(ok,msg):
    if not ok: raise ValueError(msg)
def digest(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_text(encoding='utf-8'))
def save(p,obj):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(obj,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')
def safe(root,p):
    require(isinstance(p,str) and p and not p.startswith('/') and '\\' not in p and not any(x in ('.','..','') for x in p.split('/')) and ':' not in p,'Unsafe relative path')
    path=root.joinpath(*PurePosixPath(p).parts)
    require(path.resolve().is_relative_to(root.resolve()),'Path escape')
    return path
def pixel_bounds(transform,dimensions):
    a,b,c,d,e,f=transform;W,H=dimensions
    require(all(math.isfinite(x) for x in transform) and a==d and b==c==0 and a>0,'Nonuniform or singular matrix')
    return [-e/a,-f/a,W/a,H/a]
def coverage(transform,dimensions,view,kind):
    a,b,c,d,e,f=transform;x,y,w,h=view;W,H=dimensions
    require(w>0 and h>0 and all(math.isfinite(v) for v in view),'Invalid view bounds')
    q=[a*x+e,d*y+f,a*(x+w)+e,d*(y+h)+f]
    require(q[0]>=-1e-6 and q[1]>=-1e-6 and q[2]<=W+1e-6 and q[3]<=H+1e-6,'Map coverage incomplete')
    if kind=='map':
        require(abs(q[0])<1e-6 and abs(q[1])<1e-6 and W-q[2]<1.00001 and H-q[3]<1.00001,'Map padding exceeds rounding')
def anchor_valid(anchor,width,height):
    return len(anchor)==2 and all(math.isfinite(v) for v in anchor) and abs(anchor[0]-width/2)<=1e-8 and abs(anchor[1]-height)<=1e-8
def check_blob(data,meta,dim,kind):
    require(meta['eligible'] and meta['alphaExact'] and len(data)==meta['bytes'] and digest(data)==meta['sha256'],'Resource bytes/hash/eligibility mismatch')
    with Image.open(io.BytesIO(data)) as im:
        require(im.format=='WEBP' and list(im.size)==dim and im.mode==('RGB' if kind=='map' else 'RGBA'),'Resource dimensions/mode mismatch')
        im.load()
def check_pair(f,frame,budget):
    require(f['kind']=='map' and frame['kind']=='frame' and f['mapId']==frame['mapId'] and f['profile']==frame['profile'],'Incompatible frame pair')
    # Each raster has its own uniform affine mapping to W05; the decorative
    # margins may reduce the frame's raster scale independently of the fund.
    fa,fb,fc,fd,fe,ff=f['transform'];ra,rb,rc,rd,re,rf=frame['transform']
    require(fa==fd and ra==rd and fa>0 and ra>0 and fb==fc==rb==rc==0,'Invalid pair matrix')
    require(f['viewBounds']==frame['viewBounds'] and abs(fe/fa-re/ra)<1e-7 and rf/ra>=ff/fa-1e-7,'Incompatible frame master-space origin')
    require(f['bytes']+frame['bytes']<=budget,'Pair budget exceeded')
def validate(root):
    cfg=load(DIR/'manifest.json');opt=load(ROOT/'scripts/world/optimization/manifest.json')
    sess=load(root/'session-manifest.json');cat=load(root/'run-catalogue.json')
    require(sess['schemaVersion']==cat['schemaVersion']==1 and sess['version']==cat['version']==cfg['version'] and sess['status']==cat['status']==cfg['status'],'Version mismatch')
    require(sess['geometryVersion']==cat['geometryVersion']==cfg['geometryVersion'] and sess['engine']==cfg['engineVersion'] and sess['sourceCommit']==cfg['sourceCommit'],'Session compatibility mismatch')
    require(sess['catalogue']['path']=='run-catalogue.json' and sess['catalogue']['sha256']==digest((root/'run-catalogue.json').read_bytes()),'Catalogue fingerprint mismatch')
    assets={};paths=set()
    for a in cat['assets']:
        require(a['assetId'] not in assets and a['path'] not in paths,'Duplicate resource')
        require(a['category']=='RUN' and a['version']==cfg['version'] and a['geometryVersion']==cfg['geometryVersion'] and a['format']=='webp','Invalid resource version')
        require(a['profile'] in PROFILES and a['kind'] in ('map','frame','marker') and a['width']>0 and a['height']>0 and a['sourceAssetIds'],'Invalid resource metadata')
        data=safe(root,a['path']).read_bytes()
        check_blob(data,{'eligible':True,'alphaExact':a['alphaExact'],'bytes':a['bytes'],'sha256':a['sha256']},[a['width'],a['height']],a['kind'])
        require(a['decodedRgbaBytes']==a['width']*a['height']*4,'Memory metadata mismatch')
        limit=opt['profiles'][a['profile']]['longSide']
        require(max(a['width'],a['height'])<=limit and a['scale']<=1 and a['scale']>0,'Resolution violation')
        if a['kind']=='marker':
            require(a['mapId'] is None and a['bounds'] is None and a['transform'] is None and a['anchorNormalized']==[0.5,1.0] and anchor_valid(a['anchorPixels'],a['width'],a['height']) and a['encoding']=='lossless' and a['pixelExact'],'Marker metadata invalid')
            require(a['width']==a['cssWidth']*a['dpr'] and a['targetCss']==[44,44],'Marker width/target mismatch')
        else:
            require(a['mapId'] in MAPS and a['bounds']==pixel_bounds(a['transform'],[a['width'],a['height']]),'Invalid map bounds')
            coverage(a['transform'],[a['width'],a['height']],a['viewBounds'],a['kind'])
        assets[a['assetId']]=a;paths.add(a['path'])
    require(len(assets)==cfg['expectedAssets'],'Resource count mismatch')
    refs=set()
    for p in PROFILES:
        b=opt['profiles'][p];profile=sess['profiles'][p];require(set(profile['maps'])==set(MAPS) and set(profile['markers'])==set(MARKERS),'Incomplete profile')
        marker_bytes=0
        for mid,aid in profile['markers'].items():
            a=assets[aid];require(a['profile']==p and a['kind']=='marker' and a['sourceAssetIds']==[mid] and a['dpr']==b['dpr'] and a['cssWidth']==opt['markerCssWidths'][mid[4]],'Marker reference mismatch')
            marker_bytes+=a['bytes'];refs.add(aid)
        require(marker_bytes<=b['symbols'],'Symbol budget exceeded')
        for rid,row in profile['maps'].items():
            budget=b['world'] if rid=='R00' else b['region']
            f=assets[row['defaultFund']];af=assets[row['optionalFramePair']['fund']];fr=assets[row['optionalFramePair']['frame']]
            require(f['kind']=='map' and f['mapId']==rid and f['profile']==p and f['bytes']<=budget,'Default fund mismatch')
            check_pair(af,fr,budget);require(af['viewBounds']==f['viewBounds'],'Alternative view bounds mismatch')
            mem=af['decodedRgbaBytes']+fr['decodedRgbaBytes']
            require(row['optionalFramePair']['estimatedDecodedRgbaBytes']==mem and row['optionalFramePair']['mobileNormalEligible']==(mem<=cfg['memory']['mobileNormalBytes']),'Pair memory mismatch')
            require(row['optionalFramePair']['defaultEnabled'] is False,'Frame enabled by default')
            refs.update((row['defaultFund'],row['optionalFramePair']['fund'],row['optionalFramePair']['frame']))
    require(refs==set(assets),'Unused or missing resources')
    require(set(sess['sources'])==set(cfg['sources']),'Source set mismatch')
    for key,s in sess['sources'].items():
        data=safe(root,s['path']).read_bytes()
        blob=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
        require(blob==s['gitBlob']==cfg['sources'][key]['blob'] and digest(data)==s['sha256'] and len(data)==s['bytes'],'Certified source mismatch')
    require(sess['world']['viewBox']==[0,0,1448,1086] and sess['world']['surfaceCount']==222 and sess['world']['destinationCount']==50 and len(sess['regions'])==12,'Corpus counts mismatch')
    require(sess['policy']['activateAutomatically'] is False and sess['policy']['maxActiveFundsNormal']==1 and sess['policy']['maxActiveFundsTransition']==2,'Activation policy mismatch')
    return {'status':'candidate-package-validated','resourceCount':len(assets),'defaultFunds':39,'optionalPairs':39,'markerVariants':12,'sourceCount':5,'bytes':sum(a['bytes'] for a in assets.values()),'memoryEstimatesOnly':True}

def build(baseline,supplement,out):
    cfg=load(DIR/'manifest.json');opt=load(ROOT/'scripts/world/optimization/manifest.json')
    e=load(baseline/'evidence.json');s=load(supplement/'evidence.json')
    require(e['sourceCommit']==s['sourceCommit']==opt['sourceCommit']==cfg['sourceCommit'] and e['approvalCommit']==s['approvalCommit']==opt['approvalCommit'],'Evidence pin mismatch')
    require(load(baseline/'manifest.json')==opt and set(e['records'])==set(opt['inputs']),'Input manifest mismatch')
    subprocess.run(['git','merge-base','--is-ancestor',cfg['sourceCommit'],'HEAD'],cwd=ROOT,check=True)
    subprocess.run(['git','diff','--exit-code',cfg['sourceCommit'],'HEAD','--','assets/world','_bmad-output/planning-artifacts/architecture/spike-world','_bmad-output/test-artifacts/world/wl03','scripts/world/catalogues','scripts/world/spike/historical','scripts/world/runtime/read-pilot.mjs'],cwd=ROOT,check=True)
    pilot=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {readPilotSources} from './scripts/world/runtime/read-pilot.mjs'; console.log(JSON.stringify(readPilotSources()))"],cwd=ROOT,text=True))
    require(len(pilot['territories'])==55 and len(pilot['surfaces'])==222 and len(pilot['destinations'])==50 and len(pilot['regions'])==12,'Corpus mismatch')
    out.mkdir(parents=True,exist_ok=False)
    cat=[];profiles={};sources={}
    srcdir=ROOT/'_bmad-output/planning-artifacts/architecture/spike-world'
    for k,v in cfg['sources'].items():
        data=safe(srcdir,v['file']).read_bytes();blob=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
        require(blob==v['blob'],'Source blob mismatch')
        path='data/'+v['file'];dest=safe(out,path);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
        sources[k]={'path':path,'gitBlob':blob,'sha256':digest(data),'bytes':len(data)}
    originals=load(ROOT/'scripts/world/catalogues/wl03.json')
    source_refs={r['id']:r['preferred'] for r in originals['resources']}
    def add(rid,p,kind,variant='default',override=None):
        n=rid+('-frame.png' if kind=='frame' else '-candidate.png')
        r=e['records'][n];v=r['profiles'][p];require(r['sourceSha256']==opt['inputs'][n],'Approved PNG mismatch')
        if override is None:
            m=v['selected'];require(m is not None,'Missing selection')
            data=safe(baseline,m['path']).read_bytes();dim=v['dimensions'];t=v.get('transform');view=v.get('viewBounds');scale=v['scale']
            run=cfg['artifacts']['baseline']['run']
        else:
            require(override['sourceSha256']==opt['inputs'][n] and override['id']==rid,'Supplement source mismatch')
            m={**override,'sha256':override['export']['sha256']};data=safe(supplement,override['export']['path']).read_bytes()
            dim=override['dimensions'];t=override['transform'];view=override['viewBounds'];scale=override['scale'];run=cfg['artifacts']['supplement']['run']
        check_blob(data,m,dim,kind)
        ident=f"RUN-{rid}-{p}-{kind}-{variant}"
        path=f"assets/world/run/{cfg['version']}/{p}/{kind}/{rid}-{variant}.webp"
        dest=safe(out,path);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
        ids=r['sourceAssetIds'] if kind!='frame' else ['B01-P01' if rid=='R00' else 'B01-P02','B05-O01']
        a={'assetId':ident,'category':'RUN','kind':kind,'sourceAssetIds':ids,'sourceRefs':[{'id':k,**source_refs[k]} for k in ids],'sourcePngSha256':r['sourceSha256'],'sourceBuildCommit':r['sourceBuildCommit'],'encodingRun':run,'version':cfg['version'],'mapId':rid if kind!='marker' else None,'geometryVersion':cfg['geometryVersion'],'format':'webp','width':dim[0],'height':dim[1],'profile':p,'bounds':pixel_bounds(t,dim) if t else None,'viewBounds':view,'transform':t,'bytes':len(data),'sha256':digest(data),'path':path,'encoding':m['encoding'],'scale':scale,'alphaExact':m['alphaExact'],'pixelExact':m['pixelExact'],'decodedRgbaBytes':dim[0]*dim[1]*4}
        if kind=='marker':a.update(anchorPixels=v['anchorPixels'],anchorNormalized=[0.5,1.0],cssWidth=opt['markerCssWidths'][rid[4]],dpr=opt['profiles'][p]['dpr'],targetCss=[44,44])
        cat.append(a);return a
    for p in PROFILES:
        b=opt['profiles'][p];maps={};markers={}
        for mid in MARKERS:markers[mid]=add(mid,p,'marker')['assetId']
        for rid in MAPS:
            override=s['selected']['R00-fund-only'][0] if p=='standard' and rid=='R00' else None
            f=add(rid,p,'map',override=override)
            if p=='standard' and rid in ('R00','R05'):
                pair=s['selected'][rid+'-with-frame'];af=add(rid,p,'map','framed',pair[0]);fr=add(rid,p,'frame','paired',pair[1])
            else:af=f;fr=add(rid,p,'frame')
            mem=af['decodedRgbaBytes']+fr['decodedRgbaBytes']
            maps[rid]={'defaultFund':f['assetId'],'estimatedDecodedFundBytes':f['decodedRgbaBytes'],'optionalFramePair':{'fund':af['assetId'],'frame':fr['assetId'],'defaultEnabled':False,'bytes':af['bytes']+fr['bytes'],'estimatedDecodedRgbaBytes':mem,'mobileNormalEligible':mem<=cfg['memory']['mobileNormalBytes'],'mobileTransitionEligibleAlone':mem<=cfg['memory']['mobileTransitionBytes']}}
        profiles[p]={'limits':b,'maps':maps,'markers':markers}
    catalog={'schemaVersion':1,'version':cfg['version'],'status':cfg['status'],'geometryVersion':cfg['geometryVersion'],'assets':cat}
    save(out/'run-catalogue.json',catalog)
    sess={'schemaVersion':1,'version':cfg['version'],'status':cfg['status'],'engine':cfg['engineVersion'],'geometryVersion':cfg['geometryVersion'],'sourceCommit':cfg['sourceCommit'],'approvalCommit':cfg['approvalCommit'],'sources':sources,'artReference':cfg['artReference'],'encodingArtifacts':cfg['artifacts'],'catalogue':{'path':'run-catalogue.json','sha256':digest((out/'run-catalogue.json').read_bytes())},'world':{'viewBox':[0,0,1448,1086],'territoryCount':55,'surfaceCount':222,'destinationCount':50,'mapId':'R00','showDestinationMarkers':False},'regions':[{'id':r['regionId'],'name':r['name'],'territoryIds':r['territoryIds']} for r in pilot['regions']],'profiles':profiles,'policy':{'activateAutomatically':False,'freezePerSession':True,'atomicSwitchAtSafeTransition':True,'retainPreviousOnIncomplete':True,'defaultFrameEnabled':False,'hdExplicitOnly':True,'noAtlasPreloadAtStartup':True,'maxActiveFundsNormal':1,'maxActiveFundsTransition':2,'mobilePreloadBytes':800000,'maxConcurrentPreloads':1,'hoverDelayMs':350,'memory':cfg['memory']},'reservations':['Q15 resized variants','browser integration and CT25 actual memory','CT26 cache and transition','Q30 performance','permanent binary archive','no global QA gate closed']}
    save(out/'session-manifest.json',sess)
    report=validate(out);save(out/'validation.json',report)
    lines=[digest(p.read_bytes())+'  '+p.relative_to(out).as_posix() for p in sorted(out.rglob('*')) if p.is_file()]
    (out/'SHA256SUMS.txt').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print(json.dumps(report,indent=2));return report
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--baseline',type=Path);a.add_argument('--supplement',type=Path);a.add_argument('--output',type=Path,required=True);a.add_argument('--validate-only',action='store_true');v=a.parse_args()
    if v.validate_only:print(json.dumps(validate(v.output),indent=2))
    else:build(v.baseline,v.supplement,v.output)
