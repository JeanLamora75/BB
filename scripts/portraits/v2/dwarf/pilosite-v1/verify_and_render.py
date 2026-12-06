from pathlib import Path
from PIL import Image
import hashlib,json,argparse
HERE=Path(__file__).resolve().parent
ROOT=next(p for p in HERE.parents if (p/'assets/portraits/species/dwarf/male').is_dir())
D=json.loads((HERE/'inventory.json').read_text())
def load(p,h):
 p=ROOT/p
 assert hashlib.sha256(p.read_bytes()).hexdigest()==h,p
 return Image.open(p)
def main():
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path);a=p.parse_args()
 if a.output:a.output.mkdir(parents=True,exist_ok=False)
 base=Image.open(ROOT/'assets/portraits/species/dwarf/male/base/dwarf-male-base-512-v1.png').convert('RGBA')
 for i,r in D['assets'].items():
  layer=load(r['layer'],r['sha256']); mask=load(r['support_alpha'],r['mask_sha256'])
  assert layer.mode=='RGBA' and layer.size==(512,512) and mask.convert('L').tobytes()==layer.getchannel('A').tobytes(),i
  for m in r['semantic_masks'].values():assert load(m['path'],m['sha256']).size==(512,512)
  ref=r.get('reference_render'); canvas=Image.open(ROOT/ref['base']).convert('RGBA') if ref else base
  render=Image.alpha_composite(canvas,layer)
  if ref: assert render.tobytes()==Image.open(ROOT/ref['path']).convert('RGBA').tobytes(),i
  if a.output:render.save(a.output/(i+'.png'))
 print('OK: 23 calques et supports alpha; 11 barbes reproduites pixel pour pixel.')
if __name__=='__main__':main()
