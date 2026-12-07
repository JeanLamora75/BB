"""Orc Portrait Lab exploratory endpoints."""
from pathlib import Path
from .orc_male import load, options, render
from . import lab_equipment

LABELS={"eyes":"Yeux","noses":"Nez","mouths":"Bouche","tusks":"Défenses"}

def catalog(root):
    _,cat=load(root)
    return {"slots":[{"key":g,"label":LABELS[g],"options":v} for g,v in options(cat).items()],
            "status":"candidate",
            "equipment":lab_equipment.options(root,"orc") if (Path(root)/lab_equipment.CATALOGUE.replace("human-male","orc-male")).is_file() else None}

def render_selection(root,params):
    params=dict(params)
    equipment={key:params.pop(key) for key in lab_equipment.KEYS if key in params}
    commit,cat=load(root)
    image=render(root,commit,cat,params)
    return lab_equipment.apply_equipment(root,image,Path(root)/cat["templates"][0]["source"]["path"],equipment,"orc")

def random_rows(root,params):
    from .portrait_lab import batch
    params=dict(params)
    equipment={key:params.pop(key) for key in lab_equipment.KEYS if key in params}
    if set(params)!={"count"}:
        raise ValueError("Paramètre orc inconnu")
    _,cat=load(root)
    rows=batch(options(cat),int(params["count"]))
    if equipment:
        selected=lab_equipment.selection(root,equipment,"orc")
        for row in rows:
            row.update(selected)
    return rows
