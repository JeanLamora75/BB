"""Elf male candidate catalogue and exact-commit V2 composition.

This adapter is deliberately separate from single-component production CLI.
It never promotes candidate resources or changes other species.
"""
import argparse, hashlib, io, json
from pathlib import Path
from PIL import Image, ImageChops
from .resolver import _blob, _json_blob
from .lab_cache import open_image, sha256
from .compositor import compose
from .palette import recolor
from .lab_chromatic import tint

CAT='scripts/portraits/v2/catalogues/elf-male-face-v1.json'
TREE='732357d350fc6381457081e688f678e762dfa9eb'
PREFIX='assets/portraits/species/elf/male/'
GROUPS={'eyes':('E',14),'eyebrows':('S',14),'noses':('N',10),'mouths':('B',9),'hair':('H',19)}
IDS={g:[f'{p}{i:02}' for i in range(1,n+1)] for g,(p,n) in GROUPS.items()}
IDS['hair'].append('H22')
MASKS={'eyes':['iris'],'eyebrows':['recolor'],'noses':[],'mouths':['essential','opening'],'hair':['recolor','protection']}
def digest(data):return sha256(data)
def build(inventory,compatibility):
    if inventory['assetsTree']!=TREE or len(inventory['assets'])!=154:raise ValueError('Wrong inventory')
    assets=inventory['assets'];rules=compatibility['rules']
    expected={e+'_'+x for e in IDS['eyes'] for x in IDS['eyebrows']+IDS['noses']}
    if set(compatibility['decisions'])!=expected or set(rules)!={k for k,v in compatibility['decisions'].items() if v['accepted']}:raise ValueError('Wrong selection')
    if sum('_S' in k for k in rules)!=55 or sum('_N' in k for k in rules)!=124 or len(rules)!=179:raise ValueError('Wrong rule counts')
    used=set()
    def ref(p,mode,size):
        a=assets[p]
        if a['mode']!=mode or a['size']!=size:raise ValueError('Wrong asset metadata '+p)
        used.add(p);return dict(path=p,**a)
    base=ref(PREFIX+'base/elf-male-base-original.png','RGB',[1254,1254])
    components={}
    for g,ids in IDS.items():
        components[g]={}
        for i in ids:
            components[g][i]={'layer':ref(PREFIX+'parts/'+g+'/'+i+'-layer.png','RGBA',[512,512]),'masks':{m:ref(PREFIX+'masks/'+g+'/'+i+'-'+m+'.png','L',[512,512]) for m in MASKS[g]}}
    if used!=set(assets):raise ValueError('Unreferenced resource')
    return {'schemaVersion':2,'catalogueType':'elf-male-full-face-candidate','status':'candidate','speciesId':'elf','gender':'male','assetsTree':TREE,'base':base,'components':components,'compatibility':rules,'sourceRun':compatibility['sourceRun'],'earPolicy':'original hair without clipping','skin':'original','normalization':'RGB to RGBA then resize-square-lanczos','approvalScope':'pairwise artistic approval; combined and chromatic runtime qualification pending'}
def read_ref(root,commit,ref):
    data=_blob(root,commit,ref['path'])
    if digest(data)!=ref['sha256']:raise ValueError('Resource hash mismatch')
    with open_image(io.BytesIO(data)) as im:
        if im.format!='PNG' or im.mode!=ref['mode'] or list(im.size)!=ref['size']:raise ValueError('Resource contract mismatch')
        return im.copy()
def shift(im,rule):
    result=Image.new(im.mode,im.size)
    for x,k in [(0,'dy_image_left'),(256,'dy_image_right')]:
        dy=rule[k]
        if type(dy)!=int or not -5<=dy<=0:raise ValueError('Invalid shift')
        result.paste(im.crop((x,0,x+256,512)),(x,dy))
    a=im.getchannel('A') if im.mode=='RGBA' else im
    b=result.getchannel('A') if im.mode=='RGBA' else result
    if a.histogram()!=b.histogram():raise ValueError('Shift clipped support')
    return result
def render(root,commit,cat,selection,colors=None,skin='C00'):
    if cat['catalogueType']!='elf-male-full-face-candidate' or cat['status']!='candidate' or cat['assetsTree']!=TREE:raise ValueError('Wrong catalogue')
    if set(selection)!=set(IDS):raise ValueError('Exact selection required')
    if any(v not in IDS[g] and not(g=='hair' and v=='NONE') for g,v in selection.items()):raise ValueError('Unknown component')
    colors=colors or {}
    if set(colors)-{'eyes','eyebrows','hair'} or ('hair' in colors and selection['hair']=='NONE'):raise ValueError('Unknown chromatic selection')
    base=read_ref(root,commit,cat['base']).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
    layers={}
    masks={}
    for g,i in selection.items():
        if i=='NONE':continue
        item=cat['components'][g][i]
        layers[g]=read_ref(root,commit,item['layer'])
        masks[g]={k:read_ref(root,commit,v) for k,v in item['masks'].items()}
    if skin!='C00':
        from .elf_skin import apply
        base,layers=apply(root,commit,cat,base,layers,selection,skin)
    e=selection['eyes'];s=selection['eyebrows'];n=selection['noses']
    rules=cat['compatibility']
    br=rules.get(e+'_'+s)
    if br:
        layers['eyebrows']=shift(layers['eyebrows'],br)
        masks['eyebrows']['recolor']=shift(masks['eyebrows']['recolor'],br)
    for g,value in colors.items():
        if g=='eyes':
            layers[g]=recolor(layers[g],{'iris':masks[g]['iris']},{'iris':value},{'iris'})
        else:
            m=masks[g]['recolor']
            if g=='hair':m=ImageChops.multiply(m,ImageChops.invert(masks[g]['protection'].point([0]+[255]*255)))
            layers[g]=tint(layers[g],m,value)
    nr=rules.get(e+'_'+n)
    order=['noses','eyes','eyebrows','mouths','hair'] if nr else ['eyes','eyebrows','noses','mouths','hair']
    ordered=[layers[g] for g in order if g in layers]
    support=Image.new('L',(512,512))
    for im in ordered:support=ImageChops.lighter(support,im.getchannel('A'))
    return compose(base,ordered,support,'standard-overlay')[1]
def main():
    p=argparse.ArgumentParser()
    p.add_argument('--root',default='.')
    p.add_argument('--commit',required=True)
    p.add_argument('--selection',required=True)
    p.add_argument('--output',required=True)
    p.add_argument('--colors',default='{}')
    p.add_argument('--catalogue',default=CAT)
    p.add_argument('--skin',default='C00',choices=['C00','C01','C02','C03','C04','C05'])
    a=p.parse_args()
    cat=_json_blob(a.root,a.commit,a.catalogue)
    im=render(a.root,a.commit,cat,json.loads(a.selection),json.loads(a.colors),skin=a.skin)
    with open(a.output,'xb') as f:im.save(f,format='PNG')
if __name__=='__main__':main()
