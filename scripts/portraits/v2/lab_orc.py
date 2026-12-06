"""Orc Portrait Lab exploratory endpoints."""
from .orc_male import load, options, render
LABELS={"eyes":"Yeux","noses":"Nez","mouths":"Bouche","tusks":"Défenses"}
def catalog(root):
    _,cat=load(root)
    return {"slots":[{"key":g,"label":LABELS[g],"options":v} for g,v in options(cat).items()],"status":"candidate"}
def render_selection(root,params):
    commit,cat=load(root)
    return render(root,commit,cat,params)
def random_rows(root,params):
    from .portrait_lab import batch
    if set(params)!={"count"}:
        raise ValueError("Paramètre orc inconnu")
    _,cat=load(root)
    return batch(options(cat),int(params["count"]))
