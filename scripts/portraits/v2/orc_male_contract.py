"""Orc-only, immutable-source anatomical contract and replay.

Masks are explicitly traced from the six isolated reviewed mouth PNGs.
No facial pixel is generated, retouched, moved, or recolored.
Semantic mask acceptance and historical provenance remain separate gates.
"""
import argparse
import hashlib
import itertools
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
from .occlusion import Layer, assemble
from .ornaments import AnchorProfile, Ornament, compose_ornaments
from .orc_male_qualification import CATALOGUE, ORIGINAL, ORIGINAL_SHA, PROTOCOL, from_commit

REFERENCE_COMMIT = "8dc9fd7bbec86d9a17545ec0a6ee2708ce5a8bc0"
REFERENCE_MATRIX = "ae63b853d8049fa323ca2af5b725a7bf970b61a29afc2a3057652982ef227e24"
SIZE = (512,512)
# Manually traced PNG coordinates, independently of support alpha. The first
# contour bounds lips + aperture, the second bounds visible slit / aperture.
# Candidate semantic traces: never confuse geometry with artistic approval.
CONTOURS = {
 "B01": ([(209,270),(220,263),(232,261),(244,258),(255,259),(267,258),(278,260),(289,264),(300,270),(295,275),(280,276),(256,274),(232,276),(216,275)],
         [(234,263),(246,262),(258,263),(270,262),(278,263),(278,264),(260,265),(245,264),(234,265)]),
 "B02": ([(214,278),(221,270),(235,264),(247,260),(257,263),(270,260),(284,264),(294,270),(302,278),(293,275),(282,274),(257,276),(238,275),(222,277)],
         [(218,275),(230,267),(243,263),(250,263),(257,265),(268,263),(279,264),(289,268),(299,275),(289,271),(277,266),(267,265),(257,267),(245,265),(232,269)]),
 "B03": ([(207,274),(221,265),(242,262),(260,260),(280,251),(295,250),(305,256),(308,261),(301,267),(287,273),(269,278),(251,279),(228,279),(213,279)],
         [(209,273),(225,266),(247,263),(261,262),(279,255),(294,253),(303,256),(305,260),(298,257),(286,258),(268,264),(250,266),(229,269)]),
 "B04": ([(206,277),(220,265),(239,260),(256,261),(275,260),(289,265),(307,274),(302,278),(284,276),(257,274),(231,275),(214,279)],
         [(209,276),(222,267),(239,263),(256,264),(272,263),(289,267),(305,274),(289,270),(273,266),(255,266),(239,266),(223,270)]),
 "B05": ([(204,280),(218,269),(234,263),(249,261),(263,261),(273,257),(286,260),(299,270),(305,278),(299,281),(283,279),(265,277),(247,278),(226,280),(213,282)],
         [(208,278),(221,270),(235,265),(249,263),(262,263),(273,260),(286,264),(298,273),(303,278),(292,274),(278,273),(260,273),(244,274),(227,276)]),
 "B06": ([(206,251),(219,253),(235,257),(253,261),(271,257),(290,252),(305,249),(302,259),(292,271),(281,277),(259,281),(238,278),(223,273),(212,261)],
         [(211,254),(225,258),(242,263),(256,264),(272,262),(287,257),(300,252),(292,265),(281,272),(264,274),(246,273),(231,270),(219,264)])
}

def sha(data):
    return hashlib.sha256(data).hexdigest()

def mask(poly):
    im=Image.new("L",SIZE)
    ImageDraw.Draw(im).polygon(poly,fill=255)
    return im

def outside(a,b):
    return ImageChops.multiply(a, b.point(lambda v: 0 if v else 255)).getbbox()

def load(root,commit,ref,mode):
    from io import BytesIO
    raw=from_commit(root,commit,ref["path"])
    if sha(raw)!=ref["sha256"]: raise ValueError("Source SHA mismatch: "+ref["path"])
    with Image.open(BytesIO(raw)) as im:
        if im.mode!=mode or im.format!="PNG": raise ValueError("PNG mode")
        return im.copy()

def order(e,n,b,t):
    # Reproduce qualified policy, including precedence of E05 over N03/B01.
    seq=[n,e,b] if e=="E05" else [e,b,n] if (n,b)==("N03","B01") else [e,n,b]
    return seq+(["T01-L","T01-R"] if t else [])

def split_tusks(im,points):
    # Preserve the approved paired source; split solely on x=256. Each
    # semantic root stays immutable; its registration contact is the nearest
    # nonzero alpha pixel in the respective half. No geometry transform.
    parts={}; registration={}
    for side,lo,hi in (("L",0,256),("R",256,512)):
        alpha=Image.new("L",SIZE); alpha.paste(im.getchannel("A").crop((lo,0,hi,512)),(lo,0))
        part=im.copy();part.putalpha(alpha)
        name="tusk-root-image-"+("left" if side=="L" else "right")
        x,y=points[name]
        candidates=[( (px-x)**2+(py-y)**2, -alpha.getpixel((px,py)),py,px)
                    for py in range(max(0,y-24),min(512,y+25))
                    for px in range(max(lo,x-24),min(hi,x+25)) if alpha.getpixel((px,py))]
        if not candidates: raise ValueError("No visible registration within bounded radius")
        d,neg,py,px=min(candidates)
        if d>24**2: raise ValueError("Registration displacement exceeds radius")
        registration[side]={"semanticRoot":[x,y],"visibleContact":[px,py],"alpha":-neg,"distanceSquared":d,
            "status":"technical registration; original anatomical root unchanged"}
        parts["T01-"+side]=part
    if ImageChops.multiply(parts["T01-L"].getchannel("A"),parts["T01-R"].getchannel("A")).getbbox():
        raise ValueError("Tusks partition overlaps")
    if ImageChops.lighter(parts["T01-L"].getchannel("A"),parts["T01-R"].getchannel("A")).tobytes()!=im.getchannel("A").tobytes():
        raise ValueError("Tusks alpha lost")
    return parts,registration

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",default=".");p.add_argument("--commit",required=True);p.add_argument("--output",required=True)
    a=p.parse_args(); root=Path(a.root).resolve(); out=Path(a.output).resolve();out.mkdir(parents=True,exist_ok=False)
    head=subprocess.check_output(["git","-C",str(root),"rev-parse","HEAD"],text=True).strip()
    if head!=a.commit: raise ValueError("Exact HEAD required")
    changed=subprocess.check_output(["git","-C",str(root),"diff","--name-only",REFERENCE_COMMIT,a.commit],text=True).splitlines()
    if any(x.startswith("assets/") or "/human/" in x for x in changed): raise ValueError("Validated asset or human changed")
    catalogue=json.loads(from_commit(root,a.commit,CATALOGUE))
    if sha(from_commit(root,a.commit,ORIGINAL))!=ORIGINAL_SHA: raise ValueError("Original changed")
    base=load(root,a.commit,catalogue["templates"][0]["source"],"RGBA").resize(SIZE,Image.Resampling.LANCZOS)
    images={};input_hashes={}
    for c in catalogue["components"]:
        key=c["componentId"].removeprefix("ORC-")
        for r in c["layers"]+c["masks"]:
            if from_commit(root,REFERENCE_COMMIT,r["path"])!=from_commit(root,a.commit,r["path"]): raise ValueError("Changed validated source "+r["path"])
            input_hashes[r["path"]]=r["sha256"]
        images[key]=load(root,a.commit,c["layers"][0],"RGBA")
    if len(images)!=19: raise ValueError("Expected 19 assets")
    masks={}; mdir=out/"mouth-masks";mdir.mkdir()
    for key,(ep,op) in CONTOURS.items():
        essential,opening=mask(ep),mask(op)
        alpha=images[key].getchannel("A")
        if outside(opening,essential) or outside(essential,alpha):
            raise ValueError("Independent contour outside essential or source support: "+key)
        if not essential.getbbox() or not opening.getbbox(): raise ValueError("Empty contour: "+key)
        opaque=alpha.point(lambda x:255 if x==255 else 0)
        nonopaque=ImageChops.multiply(opening,ImageChops.invert(opaque)).histogram()[255]
        for role,im in (("essential",essential),("opening",opening)):
            im.save(mdir/f"{key}-{role}.png")
        masks[key]={"essentialPixels":essential.histogram()[255],"openingPixels":opening.histogram()[255],
                    "openingNonopaquePixels":nonopaque,"semanticStatus":"TECHNICAL_TRACE_NOT_ARTISTIC_CERTIFICATION",
                    "strictHairContract":"BLOCKED" if nonopaque else "PASS"}
    parts,registration=split_tusks(images["T01"],catalogue["anchor"][0]["points"])
    tdir=out/"tusk-derivatives";tdir.mkdir()
    for k,im in parts.items(): im.save(tdir/f"{k}-layer.png");im.getchannel("A").save(tdir/f"{k}-support.png")
    graph_images={**images,**parts}
    nodes={k:Layer(k,"tusk" if k.startswith("T") else "eyes" if k.startswith("E") else "nose" if k.startswith("N") else "mouth",im,im.getchannel("A")) for k,im in graph_images.items()}
    protected=Image.new("L",SIZE)
    rows=[]
    full=out/"assemblies";full.mkdir()
    template=catalogue["templates"][0]
    identity=(template["templateId"],template["revision"],template["source"]["sha256"])
    contacts={"tusk-contact-image-left":registration["L"]["visibleContact"],"tusk-contact-image-right":registration["R"]["visibleContact"]}
    profile=AnchorProfile(*identity,contacts)
    official_tusk_count=0
    for e,n,b,t in itertools.product(range(1,7),range(1,7),range(1,7),(False,True)):
        e,n,b=f"E{e:02}",f"N{n:02}",f"B{b:02}"
        seq=order(e,n,b,t)
        rendered,actual=assemble(base,[nodes[k] for k in seq],list(zip(seq,seq[1:])),protected)
        if tuple(seq)!=actual:raise ValueError("Graph order drift")
        if t:
            ornaments=[Ornament(nodes["T01-L"],"tusk-contact-image-left",tuple(contacts["tusk-contact-image-left"])),Ornament(nodes["T01-R"],"tusk-contact-image-right",tuple(contacts["tusk-contact-image-right"]))]
            witness,official,official_order=compose_ornaments(base,[nodes[k] for k in seq[:3]],ornaments,list(zip(seq,seq[1:])),protected,profile,identity)
            if official.tobytes()!=rendered.tobytes() or official_order!=actual:
                raise ValueError("Official anchored composition differs")
            official_tusk_count+=1
        original=base.copy()
        for k in seq[:3]+(["T01"] if t else []):original=Image.alpha_composite(original,images[k])
        if rendered.tobytes()!=original.tobytes():raise ValueError("Visual change")
        case=f"{e}-{n}-{b}"+("-T01" if t else "-NO-TUSK")
        rendered.save(full/(case+".png"))
        rows.append({"case":case,"rgbaSha256":sha(rendered.tobytes()),"order":seq})
    matrix_sha=sha("".join(f"{r['case']}:{r['rgbaSha256']}\n" for r in sorted(rows,key=lambda r:r["case"])).encode())
    if len(rows)!=432 or matrix_sha!=REFERENCE_MATRIX: raise ValueError("Historical 432 pixel fingerprints mismatch: "+matrix_sha)
    if official_tusk_count!=216: raise ValueError("Incomplete official anchor coverage")
    report={"officialAnchoredCases":official_tusk_count,"sourceCommit":a.commit,"referenceCommit":REFERENCE_COMMIT,"matrixSha256":matrix_sha,"identicalCases":432,
            "sourcePngsPreserved":19,"mouthMasks":masks,"tuskRegistration":registration,
            "approval":{"individualAssets":"CONFIRMED_BY_OWNER","presentedAssemblies":"CONFIRMED_BY_OWNER","all432ArtisticReview":"NOT_CLAIMED"},
            "status":"TECHNICAL_REPLAY_PASS_NORMATIVE_REVIEW_INCOMPLETE",
            "limitations":["Independent semantic traces are not a guarantee of opaque mouth openings.","T01 uses the official compose_ornaments primitive in 216 cases; generic catalogue manifest and resolver binding remain pending.","Historical provenance BB-GFX-03/15/18/22 remains unresolved.","No facial hair or eyebrows introduced.","No permanent backup verified yet."]}
    (out/"matrix-432.json").write_text(json.dumps(rows,indent=2)+"\n")
    (out/"contract-report.json").write_text(json.dumps(report,indent=2,sort_keys=True)+"\n")
    import shutil
    source_dir=out/"immutable-inputs"
    for path in sorted(set(input_hashes)|{ORIGINAL,template["source"]["path"],CATALOGUE,PROTOCOL,"scripts/portraits/v2/orc_male_contract.py","scripts/portraits/v2/orc_male_qualification.py","docs/BB-GFX-V2-ORC-MALE-19-CONSOLIDATION.md"}):
        target=source_dir/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(from_commit(root,a.commit,path))
    files={p.relative_to(out).as_posix():sha(p.read_bytes()) for p in sorted(out.rglob("*")) if p.is_file()}
    (out/"EVIDENCE-SHA256.json").write_text(json.dumps(files,indent=2,sort_keys=True)+"\n")
    print(json.dumps(report,indent=2,sort_keys=True))

if __name__=="__main__": main()
