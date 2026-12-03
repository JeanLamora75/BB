"""Measure immutable PNG support geometry, without claiming semantic anchors."""
import hashlib
import io
import json
from pathlib import Path
from PIL import Image
from .resolver import _blob, _git, _json_blob

BASE='assets/portraits/species/human/male/'
ORIGINAL_SHA='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
PRESET='scripts/portraits/pilosity/P12-v1-preset.json'

def measure(root,commit,path,mode,size,*,allow_empty=False):
    data=_blob(root,commit,path)
    with Image.open(io.BytesIO(data)) as im:
        im.load()
        if im.format!='PNG' or im.mode!=mode or im.size!=size:
            raise ValueError('Invalid geometry resource: '+path)
        support=im.getchannel('A') if mode=='RGBA' else im
        box=support.getbbox()
        if box is None and not allow_empty:
            raise ValueError('Empty support: '+path)
        return dict(path=path,sha256=hashlib.sha256(data).hexdigest(),
                    mode=mode,size=list(size),bounds=list(box) if box is not None else None,
                    emptySupport=box is None)

def inventory(root,commit):
    if len(commit)!=40 or _git(root,'rev-parse',commit+'^{commit}').decode().strip()!=commit:
        raise ValueError('Exact commit required')
    source=measure(root,commit,BASE+'base/human-male-base-original.png','RGBA',(1254,1254))
    if source['sha256']!=ORIGINAL_SHA:
        raise ValueError('Original template SHA mismatch')
    gaze={}
    for i in range(1,12):
        identifier=f'E{i:02}'
        gaze[identifier]=measure(root,commit,BASE+'parts/eyes/'+identifier+'-layer.png','RGBA',(512,512))
    preset=_json_blob(root,commit,PRESET)
    if preset['base']!=source['path'] or preset['base_sha256']!=source['sha256']:
        raise ValueError('Preset template mismatch')
    mouths={}
    for face in preset['faces']:
        row={key:measure(root,commit,face[key],'RGBA' if key=='mouth' else 'L',(512,512),
                         allow_empty=key in ('opening','clearance'))
             for key in ('mouth','essential','opening','clearance')}
        mouths[face['id']]=row
    # Complete the historical mouth inventory without inferring approval.
    for i in range(1,11):
        identifier=f'B{i:02}'
        if identifier in mouths:
            continue
        mouth=BASE+'parts/mouths/'+identifier+'-layer.png'
        masks=BASE+'masks/mouths/candidates/lot1-v3/'+identifier
        mouths[identifier]={'mouth':measure(root,commit,mouth,'RGBA',(512,512))}
        for kind in ('essential','opening','clearance'):
            mouths[identifier][kind]=measure(root,commit,masks+'-'+kind+'.png','L',(512,512),
                                              allow_empty=kind in ('opening','clearance'))
    return dict(schemaVersion=1,sourceCommit=commit,templateId='human-male-png-v1',
                templateRevision=1,source=source,coordinateSpace='png-512',
                normalization='resize-square-lanczos',gazes=gaze,mouths=mouths,
                semanticAnchorsStatus='PENDING_HUMAN',measurementStatus='PASS',
                note='Bounding boxes are measured pixel support, not approved anatomical landmarks.')

def main():
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',default='.')
    parser.add_argument('--commit',required=True)
    parser.add_argument('--output',required=True)
    args=parser.parse_args()
    result=inventory(args.root,args.commit)
    with Path(args.output).open('x',encoding='utf-8') as out:
        json.dump(result,out,indent=2,sort_keys=True)
        out.write('\n')
    print('Measured gazes:',len(result['gazes']),'mouth profiles:',len(result['mouths']))

if __name__=='__main__': main()
