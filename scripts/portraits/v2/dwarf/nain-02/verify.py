"""Verify NAIN-02 candidate archive in a BB checkout. Read-only; not official V2 qualification."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image
import numpy as np
p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path('.'));a=p.parse_args();root=a.root
here=Path(__file__).resolve().parent
r=json.loads((here/'inventory.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for path,h in r['source_sha256'].items():assert sha(root/path)==h,path
masks={}
for row in r['masks']:
 path=row['path'];f=root/path;assert sha(f)==row['sha256'],path
 with Image.open(f) as im:assert im.mode=='L' and im.size==(512,512);m=np.array(im)
 with Image.open(root/row['layer']) as im:alpha=np.array(im.convert('RGBA'))[:,:,3]
 assert not np.any((m>0)&(alpha==0)),path
 assert int(np.count_nonzero(m))==row['nonzero_pixels'];masks[path]=m
for issue in r['issues']:
 path=issue['path'];m=masks[path]
 if issue['issue']=='essential_on_nonopaque_source':
  row=next(x for x in r['masks'] if x['path']==path)
  with Image.open(root/row['layer']) as im:alpha=np.array(im.convert('RGBA'))[:,:,3]
  n=int(np.count_nonzero((m>0)&(alpha<255)))
 else:n=int(np.count_nonzero((m>0)&(masks[path.replace('recolor-','protection-')]>0)))
 assert n==issue['pixels'],path
print(f"{len(masks)} masks verified; {len(r['issues'])} known candidate reservations remain; NOT V2 homologation")
