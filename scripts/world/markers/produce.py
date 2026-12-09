"""World Lab V2 marker candidates: crop, provenance and anchor evidence."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import PIL
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
DIR = ROOT / 'scripts/world/markers'
SOURCE = '2c201b10c87d6c2d2ae0abf02f466fed92142c1e'
IDS = ('B04-M01','B04-V01','B04-P01','B04-L01')
THRESHOLDS = (0,8,20,24,128)

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def load(path):
    return json.loads(path.read_text(encoding='utf-8'))

def bounds(alpha, threshold):
    return alpha.point(lambda v: 255 if v>threshold else 0).getbbox()

def crop_marker(im, threshold=24):
    require(im.mode=='RGBA','RGBA required')
    alpha=im.getchannel('A')
    box=bounds(alpha,threshold)
    require(box is not None and alpha.getextrema()[0]==0 and alpha.getextrema()[1]>128,'Invalid alpha')
    cropped=im.crop(box)
    # Anchor coordinates refer to image edges, not pixel indices.
    w,h=cropped.size
    anchor=(w/2,h)
    source_anchor=(box[0]+anchor[0],box[1]+anchor[1])
    hist=alpha.histogram()
    inside=cropped.getchannel('A').histogram()
    total=sum(i*n for i,n in enumerate(hist))
    retained=sum(i*n for i,n in enumerate(inside))
    return cropped, {'cropBox':list(box),'alphaBounds':{str(t):bounds(alpha,t) for t in THRESHOLDS},
        'alphaRange':alpha.getextrema(),'dimensions':[w,h],'anchorPixels':anchor,'sourceAnchorPixels':source_anchor,
        'anchorNormalized':[.5,1.0],'alphaMassRetained':retained/total,
        'nonzeroPixelsDiscarded':sum(hist[1:])-sum(inside[1:]),
        'anchorStatus':'visual-approval-required'}

def placement(anchor, size, width, target):
    require(width>0 and size[0]>0 and size[1]>0,'Invalid size')
    scale=width/size[0]
    return target[0]-anchor[0]*scale,target[1]-anchor[1]*scale,scale

def cross(draw,x,y,color='#ad1233',r=12):
    draw.line((x-r,y,x+r,y),fill=color,width=3)
    draw.line((x,y-r,x,y+r),fill=color,width=3)
    draw.ellipse((x-3,y-3,x+3,y+3),outline='white',width=1)

def checker(size):
    im=Image.new('RGBA',size,'#ebdfc9')
    d=ImageDraw.Draw(im)
    for y in range(0,size[1],20):
        for x in range(0,size[0],20):
            if (x//20+y//20)%2: d.rectangle((x,y,x+19,y+19),fill='#c4b8a5')
    return im

def board(records, images, out, widths):
    # At enlarged scale the anchor is inspectable; the bottom row is 1 CSS px = 1 image px.
    canvas=Image.new('RGB',(1400,1120),'#f4ead7')
    d=ImageDraw.Draw(canvas)
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
    big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',28)
    d.text((25,18),'WORLD LAB | B04 — anchor candidates',font=big,fill='#38291d')
    for i,(r,im) in enumerate(zip(records,images)):
        x=25+(i%2)*690;y=80+(i//2)*460
        d.text((x,y),r['id']+' | alpha > 24',font=font,fill='#38291d')
        panel=checker((640,370))
        preview=im.copy();preview.thumbnail((590,310),Image.Resampling.LANCZOS)
        px=(640-preview.width)//2;py=330-preview.height
        panel.alpha_composite(preview,(px,py))
        dr=ImageDraw.Draw(panel)
        dr.line((0,330,640,330),fill='#ad1233',width=1)
        cross(dr,px+preview.width/2,330)
        canvas.paste(panel.convert('RGB'),(x,y+34))
        d.text((x,y+410),f"crop {r['dimensions'][0]} x {r['dimensions'][1]} | anchor bottom center",font=font,fill='#38291d')
    d.text((25,1005),'Native CSS-size illustration | 44 x 44 target (dashed concept: outlined square)',font=font,fill='#38291d')
    for i,(r,im) in enumerate(zip(records,images)):
        px=140+i*340;py=1082
        width=widths[r['id'][4]]
        h=round(im.height*width/im.width)
        small=im.resize((width,h),Image.Resampling.LANCZOS)
        d.rectangle((px-22,py-22,px+21,py+21),outline='#31596a',width=1)
        canvas.paste(small,(px-width//2,py-h),small)
        cross(d,px,py,r=5)
        d.text((px+32,py-18),r['id']+' / '+str(width)+' px',font=font,fill='#38291d')
    canvas.save(out/'B04-anchor-board.png')

def produce(out):
    manifest=load(DIR/'manifest.json')
    catalogue=load(DIR/'catalogue.json')
    require(manifest['sourceCommit']==catalogue['sourceCommit']==SOURCE,'Source pin mismatch')
    require(manifest['alphaThreshold']==24 and manifest['status']=='candidate-only','Invalid candidate manifest')
    require(manifest['catalogue']=='scripts/world/markers/catalogue.json','Invalid catalogue path')
    subprocess.run(['git','merge-base','--is-ancestor',SOURCE,'HEAD'],cwd=ROOT,check=True)
    subprocess.run(['git','diff','--exit-code',SOURCE,'HEAD','--','assets/world','_bmad-output/planning-artifacts/architecture/spike-world','_bmad-output/test-artifacts/world/wl03','scripts/world/catalogues','scripts/world/spike/historical','scripts/world/runtime/read-pilot.mjs'],cwd=ROOT,check=True)
    subprocess.run(['node','--input-type=module','-e',"import {readPilotSources} from './scripts/world/runtime/read-pilot.mjs'; readPilotSources()"],cwd=ROOT,check=True)
    wl03=load(ROOT/'scripts/world/catalogues/wl03.json')
    preferred={r['id']:{'id':r['id'],**r['preferred'],'dimensions':r['dimensions'],'mode':r['mode']} for r in wl03['resources']}
    require([r['id'] for r in catalogue['resources']]==list(IDS),'Incomplete catalogue')
    out.mkdir(parents=True,exist_ok=False)
    records=[];images=[]
    for row in catalogue['resources']:
        key=row['id'];require(row==preferred[key],'Resource mismatch')
        path=(ROOT/row['path']).resolve()
        require(path.is_relative_to(ROOT.resolve()) and sha(path)==row['sha256'],'Source hash mismatch')
        with Image.open(path) as im:
            require(im.format=='PNG' and list(im.size)==row['dimensions'] and im.mode==row['mode'],'Source metadata mismatch')
            im.load()
            cropped, info=crop_marker(im)
            require(info['alphaMassRetained']>.999,'Excess alpha mass discarded')
            require(cropped.tobytes()==im.crop(info['cropBox']).tobytes(),'Pixel mutation')
            cropped.save(out/(key+'-candidate.png'))
            images.append(cropped)
            records.append({**info,'id':key,'source':row,'status':'candidate-not-RUN'})
    board(records,images,out,manifest['displayWidthsCss'])
    evidence={'sourceCommit':SOURCE,'buildCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'engine':'world-lab-v2-candidate','pillow':PIL.__version__,'markers':records,'status':'technical-candidate-awaiting-visual-approval','files':{p.name:sha(p) for p in sorted(out.glob('*.png'))}}
    (out/'evidence.json').write_text(json.dumps(evidence,indent=2),encoding='utf-8')
    for f in ('manifest.json','catalogue.json'):
        (out/f).write_bytes((DIR/f).read_bytes())
    print(json.dumps(evidence,indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,required=True)
    produce(parser.parse_args().output)
