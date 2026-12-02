"""P13 candidate: reuse independent P03 V2 beard and P08 V2 mustache, no drawing."""
import json, zipfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
from production_pipeline import ROOT, read, sha, require, resolve, compose, support, equal_inside, SIZE

def main():
    root=ROOT
    original=root/'scripts/portraits/production-manifests/P08-v2.json'
    cfg=json.loads(original.read_text())
    prefix='assets/portraits/species/human/male/'
    beard=prefix+'parts/facial-hair/candidates/P03-v2/P03-v2-layer.png'
    beard_mask=prefix+'masks/facial-hair/candidates/P03-v2/P03-v2-color-mask.png'
    manifest=root/'scripts/portraits/pilosity/P13-v1-preset.json'
    manifest.parent.mkdir(parents=True,exist_ok=True)
    preset={'component':'P13-v1','status':'candidate','base':cfg['base'],'base_sha256':cfg['base_sha256'],'faces':[]}
    for f in cfg['faces']:
        row={k:v for k,v in f.items() if k not in ('component','color_mask')}
        row['slots']={'beard':{'layer':beard,'color_mask':beard_mask},'mustache':{'layer':f['component'],'color_mask':f['color_mask']}}
        preset['faces'].append(row)
    manifest.write_text(json.dumps(preset,indent=2),encoding='utf-8')
    paths={manifest,Path(__file__),original,root/'scripts/portraits/production_pipeline.py',root/'scripts/portraits/pilosity/historical/lot1-v2/adaptive_v2.py'}
    def load(name,mode,size=SIZE):
        p=resolve(root,name);paths.add(p);return read(p,mode,size)
    base=load(preset['base'],'RGBA',(1254,1254));require(sha(root/preset['base'])==preset['base_sha256'],'base hash');base=base.resize(SIZE,Image.Resampling.LANCZOS)
    loaded=[]
    for f in preset['faces']:
        a={k:load(f[k],'RGBA') for k in ('eyes','eyebrows','nose','mouth','hair')}
        a.update({k:load(f[k],'L') for k in ('essential','opening','clearance','nose_protection')})
        slots={k:load(v['layer'],'RGBA') for k,v in f['slots'].items()}
        masks={k:load(v['color_mask'],'L') for k,v in f['slots'].items()}
        for k in slots: require(not ImageChops.subtract(masks[k],slots[k].getchannel('A')).getbbox(),'color mask outside alpha')
        loaded.append((f['id'],a,slots,masks))
    before={p:sha(p) for p in paths}
    out=root/'_bmad-output/test-artifacts/portraits/production/P13-v1';out.mkdir(parents=True,exist_ok=False)
    sheet=Image.new('RGB',(1024,1064),'#e9e9e9');d=ImageDraw.Draw(sheet); audits=[]
    for i,(ident,a,slots,masks) in enumerate(loaded):
        face=base.copy()
        for k in ('eyes','eyebrows','nose'):face.alpha_composite(a[k])
        args=(face,a['mouth'],a['essential'],a['opening'])
        result,audit=compose(*args,slots,a['nose_protection'],{k:a['clearance'] for k in slots},exploratory=True)
        ref,_=compose(*args,{},a['nose_protection'],{},exploratory=True)
        result.alpha_composite(a['hair']);ref.alpha_composite(a['hair'])
        union=ImageChops.lighter(*[support(v.getchannel('A')) for v in slots.values()]);protected=ImageChops.lighter(support(a['opening']),support(a['nose_protection']))
        require(equal_inside(ref,result,ImageChops.invert(union)),'outside changed');require(equal_inside(ref,result,protected),'protected changed')
        changed={}
        for k in slots:
            without={s:v for s,v in slots.items() if s!=k};other,_=compose(*args,without,a['nose_protection'],{s:a['clearance'] for s in without},exploratory=True);other.alpha_composite(a['hair']);delta=Image.new('L',SIZE)
            for channel in ImageChops.difference(result,other).split():delta=ImageChops.lighter(delta,channel)
            changed[k]=sum(delta.histogram()[1:]);require(changed[k]>0,'slot invisible')
            slots[k].save(out/f'P13-{ident}-{k}-layer.png');masks[k].save(out/f'P13-{ident}-{k}-color-mask.png')
        result.save(out/f'P13-{ident}.png');ref.save(out/f'P13-{ident}-reference.png');x=i%2*512;y=i//2*532;sheet.paste(result,(x,y),result);d.text((x+10,y+514),ident,fill='black');audits.append({'id':ident,**audit,'visible_changed_by_slot':changed})
    sheet.save(out/'assemblages.png');require(all(sha(p)==v for p,v in before.items()),'source modified')
    report={'status':'technical_pass_candidate','artistic_validation':'pending','component':'P13-v1','inputs':{str(p.relative_to(root)):v for p,v in before.items()},'faces':audits,'outputs':{p.name:sha(p) for p in out.glob('*.png')}}
    (out/'audit.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    with zipfile.ZipFile(out/'evidence.zip','x',zipfile.ZIP_DEFLATED) as z:
        for p in before:z.write(p,p.relative_to(root))
        for p in out.iterdir():
            if p.name!='evidence.zip':z.write(p,p.relative_to(root))
    with zipfile.ZipFile(out/'evidence.zip') as z:require(z.testzip() is None,'bad zip')
    print(json.dumps(audits));print(out)
if __name__=='__main__':main()
