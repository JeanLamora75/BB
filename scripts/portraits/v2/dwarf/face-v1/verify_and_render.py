from pathlib import Path
from PIL import Image
import hashlib,json,argparse,itertools
HERE=Path(__file__).resolve().parent
ROOT=next(p for p in HERE.parents if (p/'assets/portraits/species/dwarf/male').is_dir())
R=json.loads((HERE/'face-v1.json').read_text())
def sha(b): return hashlib.sha256(b).hexdigest()
def load(path,digest):
    p=ROOT/path
    if sha(p.read_bytes())!=digest: raise ValueError(f'Invalid SHA256: {path}')
    return Image.open(p)
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path);args=parser.parse_args()
    original=load(R['original'],R['original_sha256']);base=load(R['canvas'],R['canvas_sha256']).convert('RGBA')
    assert original.convert('RGBA').resize((512,512),Image.Resampling.LANCZOS).tobytes()==base.tobytes()
    layers={}
    for i,a in R['assets'].items():
        im=load(a['layer'],a['sha256']); mask=load(a['support_alpha'],a['mask_sha256']);load(a['source'],a['source_sha256'])
        assert im.mode=='RGBA' and im.size==(512,512) and mask.mode=='L' and mask.tobytes()==im.getchannel('A').tobytes();layers[i]=im
    def shifted(i,dy):
        im=Image.new('RGBA',(512,512));im.paste(layers[i],(0,dy));return im
    expected=set(itertools.product(*(sorted(i for i in layers if i.startswith(k)) for k in 'ENBS')))
    assert len(expected)==1080 and len(R['records'])==1080
    if args.output: args.output.mkdir(parents=True,exist_ok=False)
    hashes=set()
    for row in R['records']:
        e,n,b,s=row['ids'];expected.remove((e,n,b,s)); im=base.copy()
        for k in R['orders'][e+'/'+n]: im.alpha_composite(layers[e if k=='E' else n])
        im.alpha_composite(shifted(b,R['mouth_offsets'][n+'/'+b]));im.alpha_composite(shifted(s,R['brow_offsets'][e+'/'+s]))
        h=sha(im.tobytes());assert h==row['after'],row['ids'];hashes.add(h)
        if args.output: im.save(args.output/('-'.join(row['ids'])+'.png'))
    assert not expected and len(hashes)==1080
    print('OK: 23 layers, 23 alpha masks, 23 sources, 1080 distinct RGBA renders verified')
if __name__=='__main__':main()
