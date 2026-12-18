"""Local standalone H04 renderer, no network or intermediate ZIPs."""
from pathlib import Path
import argparse,json,re
import numpy as np
from PIL import Image
if __package__:
 from . import motifs
 from .catalogue import BASE,load_catalogue,drawings,lookup
 from .placement_h03 import placement,frame
 from .recolor_emblems_r03 import colorize,apply_painted
else:
 import motifs
 from catalogue import BASE,load_catalogue,drawings,lookup
 from placement_h03 import placement,frame
 from recolor_emblems_r03 import colorize,apply_painted
class BannerRenderer:
 def __init__(self,root):
  self.root=Path(root);self.catalogue=load_catalogue(root);self.profiles={p['id'].lower():p['profile'] for p in json.loads((self.root/BASE/'emblem-placement-h03.json').read_text())['profiles']}
 def render_emblem(self,primary,secondary,emblem_id):
  if not all(re.fullmatch(r'#[0-9a-fA-F]{6}',c) for c in (primary,secondary)):raise ValueError('Invalid colors')
  e=lookup(drawings(self.catalogue),emblem_id);a=e['assets'];n=np.array(Image.open(self.root/a['neutral']).convert('RGBA'));ms=[np.array(Image.open(self.root/a[k]).convert('L')) for k in ('maskPrimary','maskSecondary','maskProtected')]
  im=Image.fromarray(colorize(n,ms,secondary,primary));im=im.crop(im.getchannel('A').getbbox());im.thumbnail((512,512),Image.Resampling.LANCZOS);return im
 def render(self,shape_id,motif_id,primary,secondary,emblem_id=None,*,diagnostics=None):
  if not all(re.fullmatch(r'#[0-9a-fA-F]{6}',c) for c in (primary,secondary)):raise ValueError('Couleurs attendues : #RRGGBB')
  b=lookup(self.catalogue['shapes'],shape_id);m=lookup(self.catalogue['motifs'],motif_id);folder=(self.root/b['assets']['base']).parent;sh=motifs.load_shape(folder);wear=np.array(Image.open(folder/'wear-mask.png').convert('L'));geo=motifs.geometry(sh[0],sh[3],sh[2],b['id']);banner=motifs.render(sh,motifs.load_motif(self.root/m['path']),primary,secondary,geo=geo,wear=wear,shape_id=b['id'])
  if emblem_id is None:return banner
  e=lookup(drawings(self.catalogue),emblem_id);a=e['assets'];n=np.array(Image.open(self.root/a['neutral']).convert('RGBA'));ms=[np.array(Image.open(self.root/a[k]).convert('L')) for k in ('maskPrimary','maskSecondary','maskProtected')];paint=colorize(n,ms,secondary,primary);rect=placement(self.profiles[e['id'].lower()],frame(sh[0]));result,changed=apply_painted(banner,sh,wear,paint,geo,(primary,secondary),placement=rect,diagnostics=diagnostics)
  if diagnostics is not None:diagnostics['changed_pixels']=changed
  return result
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[3]);p.add_argument('--shape',required=True);p.add_argument('--motif',required=True);p.add_argument('--emblem');p.add_argument('--primary',required=True);p.add_argument('--secondary',required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();a.output.parent.mkdir(parents=True,exist_ok=True);BannerRenderer(a.root).render(a.shape,a.motif,a.primary,a.secondary,a.emblem).save(a.output)
