"""Dwarf full-face spike adapter, using committed V2 resources."""
import argparse, hashlib, io, json
import numpy as np
from PIL import Image, ImageChops, ImageFilter
from .resolver import _blob, _json_blob
from .lab_cache import open_image, sha256
from .palette import recolor
from .lab_chromatic import tint

CAT = 'scripts/portraits/v2/catalogues/dwarf-male-face-v1.json'
GROUPS = ('eyes','noses','mouths','eyebrows','hair','facial-hair')
def render(root, commit, cat, selection, colors=None, skin='C00'):
    if cat['catalogueType'] != 'dwarf-male-full-face-candidate':
        raise ValueError('Wrong catalogue')
    if set(selection) != set(GROUPS):
        raise ValueError('Exact selection required')
    colors = colors or {}
    if set(colors) - {'eyes','eyebrows','hair','facial-hair'}:
        raise ValueError('Unknown color group')
    def image(path, mode, digest=None):
        data = _blob(root, commit, path)
        if digest and sha256(data) != digest:
            raise ValueError('Resource hash mismatch: '+path)
        with open_image(io.BytesIO(data)) as im:
            if im.format != 'PNG' or im.size != (512,512):
                raise ValueError('Invalid resource: '+path)
            return im.convert(mode)
    def transfer(im, mask):
        if skin == 'C00': return im.copy()
        t = recolor(im, {'skin':mask}, {'skin':cat['skins'][skin]}, {'skin'})
        params = {'C01':(.35,.17),'C02':(.30,.12),'C03':(.28,.09)}
        if skin in params:
            retain,lift = params[skin]
            a,b = np.asarray(im).astype(float),np.asarray(t).astype(float)
            lum = np.asarray(im.convert('L')).astype(float)[...,None]
            rgb = b[...,:3]+retain*(a[...,:3]-lum)+lift*(255-lum)*(lum/255)**.7
            b[...,:3] = np.where(np.asarray(mask)[...,None]>0,np.clip(np.rint(rgb),0,255),a[...,:3])
            t = Image.fromarray(b.astype('uint8'),'RGBA')
        return t
    def shift(im,dy):
        r=Image.new(im.mode,im.size)
        r.paste(im,(0,dy))
        return r
    def rgb(x): return list(bytes.fromhex(x[1:]))
    if skin not in cat['skins']: raise ValueError('Unknown skin')
    base=cat['base']
    face=transfer(image(base['path'],'RGBA',base['sha256']),image(base['skinMask'],'L'))
    layers={}; masks={}
    for g,i in selection.items():
        item=cat['components'][g][i]
        ref=item['layer']
        im=image(ref['path'],'RGBA',ref['sha256'])
        m={k:image(v,'L') for k,v in item['masks'].items()}
        masks[g]=m
        if skin!='C00':
            if g=='mouths':
                v=transfer(im,im.getchannel('A'))
                a=np.asarray(v).astype(float)
                lum=np.asarray(im.convert('L')).astype(float)/255
                a[:,:,:3]+=np.stack([8*lum,-7*lum,3*lum],axis=-1)
                lip=Image.fromarray(np.clip(np.rint(a),0,255).astype('uint8'),'RGBA')
                lip.putalpha(im.getchannel('A'))
                im=Image.composite(lip,v,m['lip'])
                im.putalpha(v.getchannel('A'))
            elif 'skin' in m: im=transfer(im,m['skin'])
        if g in colors:
            family='iris' if g=='eyes' else 'hair'
            value=colors[g]
            if isinstance(value,str):
                pal=_json_blob(root,commit,cat['palettes'][family])[family+'Palettes']
                c=next(p['colors'] for p in pal if p['id']==value)
                value=rgb(c['iris-base']) if family=='iris' else [rgb(c['hair-'+x]) for x in ('shadow','base','highlight')]
            if family=='iris':
                im=recolor(im,{'iris':m['iris']},{'iris':value},{'iris'})
            else:
                support=m['recolor']
                if 'protection' in m:
                    support=ImageChops.multiply(support,ImageChops.invert(m['protection'].point([0]+[255]*255)))
                im=tint(im,support,value)
        layers[g]=im
    e,n,b,s,h,p=(selection[g] for g in GROUPS)
    r=cat['compatibility']
    E,N,B,S,H,P=(layers[g] for g in GROUPS)
    for k in r['orders'][e+'/'+n]: face.alpha_composite(E if k=='E' else N)
    dy=r['mouthOffsets'][n+'/'+b]
    B=shift(B,dy)
    face.alpha_composite(B)
    face.alpha_composite(shift(S,r['browOffsets'][e+'/'+s]))
    orig=np.asarray(P.getchannel('A'))
    prot=np.asarray(masks['facial-hair']['protection'])
    m=shift(masks['mouths']['essential'],dy)
    v=np.asarray(m,dtype=np.float32)/255
    method=r['beardMouth'][p+'/'+b]
    cp=None; piece=None
    if method=='C':
        feather=np.minimum(v,np.asarray(m.filter(ImageFilter.GaussianBlur(1)),dtype=np.float32)/255)
        aa=orig.astype(np.float32)/255
        w=np.clip((1-aa)/.75,0,1); w=w*w*(3-2*w)
        cm=np.round(255*.75*feather*w*(aa>0)).astype(np.uint8)
        cp=B.copy();cp.putalpha(Image.fromarray(cm))
    elif method=='D':
        soft=np.minimum(v,np.asarray(m.filter(ImageFilter.GaussianBlur(1.7)),dtype=np.float32)/255)
        w=np.clip(soft*1.35,0,1)*(prot==0)
        P.putalpha(Image.fromarray(np.round(orig*(1-w)).astype('uint8')))
    if r['beardNose'][p+'/'+n]=='N':
        eligible=(np.asarray(N.getchannel('A'))==255)&(orig>0)&(prot==0)&(np.asarray(B.getchannel('A'))==0)
        mask=Image.fromarray(eligible.astype('uint8')*255)
        weight=np.minimum(np.asarray(mask),np.asarray(mask.filter(ImageFilter.GaussianBlur(1))))
        piece=N.copy();piece.putalpha(Image.fromarray(weight))
    portrait=Image.alpha_composite(face,P)
    if cp is not None: portrait.alpha_composite(cp)
    if piece is not None: portrait.alpha_composite(piece)
    method=r['hairBeard'].get(h+'/'+p,'A')
    ha=np.asarray(H.getchannel('A')); ba=np.asarray(P.getchannel('A'))
    hp=np.asarray(masks['hair']['protection'])
    if method=='B':
        region=(ha>0)&(ba>0)&(hp==0)
        H.putalpha(Image.fromarray(np.round(ha*(1-.8*ba.astype(float)/255*region)).astype('uint8')))
    elif method=='P':
        region=(ha>0)&(prot>0)&(hp==0)
        H.putalpha(Image.fromarray(np.where(region,0,ha).astype('uint8')))
    return Image.alpha_composite(portrait,H)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--root',default='.')
    p.add_argument('--commit',required=True)
    p.add_argument('--selection',required=True)
    p.add_argument('--colors',default='{}')
    p.add_argument('--skin',default='C00')
    p.add_argument('--output',required=True)
    a=p.parse_args()
    im=render(a.root,a.commit,_json_blob(a.root,a.commit,CAT),json.loads(a.selection),json.loads(a.colors),a.skin)
    with open(a.output,'xb') as f: im.save(f,format='PNG')
if __name__=='__main__': main()
