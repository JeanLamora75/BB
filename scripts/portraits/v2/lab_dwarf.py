"""Exploratory dwarf Portrait Lab endpoints, isolated from the human lab."""
import random
from .dwarf_male import CAT,render
from .resolver import _git,_json_blob
from .lab_cache import session_cached

LABELS={'eyes':'Yeux','eyebrows':'Sourcils','noses':'Nez','mouths':'Bouche','hair':'Cheveux','facial-hair':'Barbe'}
SKINS={'C00':'Originale','C01':'Ivoire','C02':'Rosée','C03':'Dorée','C04':'Cuivrée','C05':'Brune'}
@session_cached
def load(root):
    commit=_git(root,'rev-parse','HEAD').decode().strip()
    cat=_json_blob(root,commit,CAT)
    profile=None
    hair=_json_blob(root,commit,'assets/portraits/palettes/hair.json')['hairPalettes']
    iris=_json_blob(root,commit,'assets/portraits/palettes/iris.json')['irisPalettes']
    return commit,cat,profile,hair,iris
def catalog(root):
    _,cat,profile,hair,iris=load(root)
    return dict(slots=[dict(key=g,label=LABELS[g],options=list(cat['components'][g])) for g in LABELS],
                skins=[dict(id=k,label=v) for k,v in SKINS.items()],
                hair=[dict(id=p['id'],label=p['labelFr']) for p in hair],
                iris=[dict(id=p['id'],label=p.get('labelFr',p['id'])) for p in iris],
                status='candidate')
def render_selection(root,params):
    commit,cat,profile,hair,iris=load(root)
    if set(params)-set(LABELS)-{'skin','iris_color','hair_color','brow_color','beard_color'}:raise ValueError('Paramètre nain inconnu')
    selection={g:params[g] for g in LABELS}
    skin=params.get('skin','C00')
    if skin not in SKINS:raise ValueError('Carnation inconnue')
    rgb=lambda s:list(bytes.fromhex(s.lstrip('#')))
    colors={}
    def find(palettes,key):
        match=next((p for p in palettes if p['id']==key),None)
        if match is None:raise ValueError('Palette inconnue')
        return match
    if params.get('iris_color'):
        colors['eyes']=rgb(find(iris,params['iris_color'])['colors']['iris-base'])
    for group,key in [('hair','hair_color'),('eyebrows','brow_color'),('facial-hair','beard_color')]:
        if params.get(key):
            p=find(hair,params[key])
            colors[group]=[rgb(p['colors']['hair-'+k]) for k in ('shadow','base','highlight')]
    return render(root,commit,cat,selection,colors,skin=skin)
def random_rows(root,params):
    from .portrait_lab import batch
    if set(params)-{'count','colors','sync','skin','vary_skin'}:raise ValueError('Paramètre nain inconnu')
    count=int(params['count'])
    skin=params.get('skin','C00')
    if skin not in SKINS:raise ValueError('Carnation inconnue')
    _,cat,_,hair,iris=load(root)
    rows=batch({g:list(cat['components'][g]) for g in LABELS},count)
    for row in rows:
        row['skin']=random.choice(list(SKINS)) if params.get('vary_skin')=='1' else skin
        if params.get('colors')=='1':
            row['iris_color']=random.choice(iris)['id']
            row['hair_color']=random.choice(hair)['id']
            row['brow_color']=row['hair_color'] if params.get('sync')=='1' else random.choice(hair)['id']
            row['beard_color']=row['hair_color'] if params.get('sync')=='1' else random.choice(hair)['id']
    return rows
