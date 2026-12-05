"""Elf-only approved chromatic profile; immutable inputs, no publication."""
from PIL import Image, ImageChops
from .palette import recolor
from .resolver import _json_blob

PROFILE='scripts/portraits/v2/catalogues/elf-male-skin-v1.json'
COLORS={'C00':None,'C01':[255,244,232],'C02':[255,219,218],'C03':[255,211,154],'C04':[224,157,111],'C05':[173,111,80]}
FULL={'B01','B03','B04','B06','B07','B08','B09'}
def binary(m):return m.point([0]+[255]*255)
def apply(root,commit,cat,base,layers,selection,skin):
    from .elf_male import read_ref,digest
    if skin not in COLORS or skin=='C00':raise ValueError('Invalid elf skin selection')
    profile=_json_blob(root,commit,PROFILE)
    if profile['templateSha256']!=cat['base']['sha256'] or profile['colors']!=COLORS or profile['algorithm']!='elf-skin-v1':
        raise ValueError('Invalid elf skin profile binding')
    color=COLORS[skin]
    mask=read_ref(root,commit,profile['baseMask'])
    if digest(mask.tobytes())!=profile['maskPixelSha256']:raise ValueError('Skin mask pixels mismatch')
    b=recolor(base,{'skin':mask},{'skin':color},{'skin'})
    if digest(b.tobytes())!=profile['basePixelSha256'][skin]:raise ValueError('Skin base pixels mismatch')
    result=dict(layers)
    for group in ('eyes','noses','mouths'):
        ident=selection[group];im=layers[group];a=im.getchannel('A')
        item=cat['components'][group][ident]
        local=read_ref(root,commit,profile['localMasks'][ident])
        allowed=binary(local)
        for role in ('iris','essential','opening'):
            if role in item['masks']:
                protected=binary(read_ref(root,commit,item['masks'][role]))
                if ImageChops.multiply(allowed,protected).getbbox():raise ValueError('Skin mask touches protected feature')
        tinted=recolor(im,{'skin':local},{'skin':color},{'skin'}) if local.getbbox() else im.copy()
        if group=='mouths':
            lip=read_ref(root,commit,profile['lipMasks'][ident])
            opening=binary(read_ref(root,commit,item['masks']['opening']))
            essential=binary(read_ref(root,commit,item['masks']['essential']))
            if ImageChops.multiply(lip,opening).getbbox() or ImageChops.multiply(lip,ImageChops.invert(essential)).getbbox() or ImageChops.subtract(lip,a).getbbox():raise ValueError('Invalid lip mask')
            strength=1.0 if skin=='C05' and ident in FULL else .55
            if profile['lipStrengths'][ident][skin]!=strength:raise ValueError('Invalid lip strength')
            gains=[1+strength*(v/255-1) for v in color]
            target=Image.merge('RGB',tuple(ch.point([round(x*g) for x in range(256)]) for ch,g in zip(tinted.convert('RGB').split(),gains))).convert('RGBA')
            target.putalpha(a)
            tinted=Image.composite(target,tinted,lip);tinted.putalpha(a)
            allowed=ImageChops.lighter(allowed,binary(lip))
        if tinted.getchannel('A').tobytes()!=a.tobytes() or any(ImageChops.multiply(ch,ImageChops.invert(allowed)).getbbox() for ch in ImageChops.difference(im,tinted).split()):raise ValueError('Skin adaptation exceeded support')
        result[group]=tinted
    return b,result
