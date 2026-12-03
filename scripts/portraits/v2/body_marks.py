"""Body-mark validation helpers; no artistic approval is implied."""
from .palette import recolor

AXES = ('eyes','eyebrows','nose','mouth','hair')
SIZE = (512,512)

def validate_tattoo_axes(rows):
    if not isinstance(rows,(list,tuple)) or len(rows)!=4:
        raise ValueError('Four tattoo portraits required')
    for axis in AXES:
        values=[]
        for row in rows:
            if not isinstance(row,dict) or not isinstance(row.get(axis),str) or not row[axis].strip():
                raise ValueError('Missing variation axis: '+axis)
            values.append(row[axis])
        if len(set(values))!=4:
            raise ValueError('Repeated variation axis: '+axis)
    return 4

def recolor_ink(image,mask,category,role,color):
    if category not in ('tattoo','warpaint') or role!='personal-ink':
        raise ValueError('Unauthorized chromatic role')
    return recolor(image,{role:mask},{role:color},('personal-ink',))
