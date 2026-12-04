"""Real Portrait Lab candidate witnesses, with RGB contrast and immutable originals."""
import argparse, hashlib, json
from pathlib import Path
from PIL import Image, ImageChops, ImageStat, ImageDraw
from .portrait_lab import ROOT, BASE, ASSETS, catalog, render, hair_palettes
from .lab_catalog import approvals, preferred
from .lab_context import approved_context

def run(out):
    out.mkdir(parents=True,exist_ok=False)
    entries=catalog()
    pool=preferred(entries,approvals(ROOT,entries),True)
    groups={"hair":[k for k in pool["hair"] if k], "eyebrows":list(pool["eyebrows"]), "pilosity":approved_context(ROOT)["pilosity"]}
    assert tuple(map(len,groups.values()))==(13,10,13)
    colors=list(hair_palettes())
    assert len(colors)==12
    fixed=dict(eyes="E02",eyebrows="S02",noses="N02",mouths="B07-v3",tattoo="",hair="")
    rows=[]; failures=[]
    for slot,models in groups.items():
        for model in models:
            choice=dict(fixed,**{slot:model})
            color_key={"hair":"hair_color","eyebrows":"brow_color","pilosity":"beard_color"}[slot]
            rendered={}
            sheet=Image.new("RGB",(4*256,3*284),"#e7e7e7")
            draw=ImageDraw.Draw(sheet)
            for i,color in enumerate(colors):
                selection=dict(choice,**{color_key:color})
                # Brow must stay original when testing hair independently.
                if slot=="hair": selection["brow_color"]=""
                im=render(selection,entries)
                name=f"{slot}-{model}-{color}.png"
                im.save(out/name)
                rgb=im.convert("RGB")
                rendered[color]=rgb
                rows.append(dict(slot=slot,model=model,color=color,selection=selection,file=name,sha256=hashlib.sha256((out/name).read_bytes()).hexdigest()))
                x,y=i%4*256,i//4*284
                sheet.paste(rgb.resize((256,256),Image.Resampling.LANCZOS),(x,y))
                draw.text((x+8,y+258),color+" "+hair_palettes()[color][0],fill="black")
            sheet.save(out/f"sheet-{slot}-{model}.png")
            dark,light=rendered["hair-01"],rendered["hair-11"]
            diff=ImageChops.difference(dark,light)
            support=diff.convert("L").point([0]+[255]*255)
            count=sum(support.histogram()[1:])
            delta=ImageStat.Stat(light.convert("L"),support).mean[0]-ImageStat.Stat(dark.convert("L"),support).mean[0] if count else 0
            unique=len({hashlib.sha256(im.tobytes()).hexdigest() for im in rendered.values()})
            if unique!=12 or delta<25:
                failures.append(dict(slot=slot,model=model,distinct=unique,white_minus_black=delta,changed_pixels=count))
            print(slot,model,"distinct",unique,"white-minus-black",round(delta,2),"pixels",count,flush=True)
    (out/"audit.json").write_text(json.dumps(dict(algorithm="lab-hair-three-stop-v2",skin="original",base_sha256=hashlib.sha256(BASE.read_bytes()).hexdigest(),cases=rows,failures=failures),indent=2),encoding="utf-8")
    print("Rendered",len(rows),"real portraits;",len(failures),"contrast failures",flush=True)
    if failures: raise SystemExit(1)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);run(p.parse_args().output)
