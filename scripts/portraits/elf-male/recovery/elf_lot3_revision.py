from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np, hashlib,json
from scipy.ndimage import distance_transform_edt
r=Path('/mnt/data'); prev=r/'elf_lot3_pillow';out=r/'elf_lot3_revision';out.mkdir(exist_ok=True);(out/'calques').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
prior=json.loads((prev/'audit.json').read_text());bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';assert sha(bp)==prior['base_sha256'];base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS);old={p.stem:p for p in (r/'elf_mouth_revision/calques').glob('*.png')};assert {k:sha(p) for k,p in old.items()}==prior['old_assets'];layers={k:Image.open(p).convert('RGBA') for k,p in old.items()};src=Image.open(r/'planche_d_assets_faciaux_d_elfe_mâle.png').convert('RGB').resize((1408,1056),Image.Resampling.LANCZOS)
for p in sorted((prev/'calques').glob('*.png')):
 k=p.stem;assert sha(p)==prior['new_assets'][k];im=Image.open(p).convert('RGBA');a=np.array(im).astype(float);al=a[:,:,3]/255
 if k.startswith(('E','N')) or k=='B09':
  # soften peripheral skin, protect the dark linework in the interior
  dist=distance_transform_edt(al>.28);fade=np.clip(dist/(5 if k.startswith('N') else 4),0,1);fade=fade*fade*(3-2*fade);a[:,:,3]*=fade
 if k=='E13':
  rgb=a[:,:,:3];lum=rgb.mean(2);chroma=rgb[:,:,0]-rgb[:,:,2];weight=np.clip((lum-65)/80,0,1)*np.clip((235-lum)/35,0,1)*np.clip((chroma-8)/28,0,1);rgb+=weight[:,:,None]*np.array([12,3,-7]);a[:,:,:3]=np.clip(rgb,0,255)
 if k.startswith('S'):
  # Re-extract from the artwork, rejecting neutral checkerboard background.
  idx=int(k[1:])-11;x=[22,369,713,1057][idx];c=src.crop((x,515,x+328,617));v=np.asarray(c).astype(float);lum=v.mean(2);warm=v[:,:,0]-v[:,:,2];opacity=np.maximum(np.clip((warm-8)/25,0,1)*np.clip((230-lum)/45,0,1),np.clip((170-lum)/85,0,1));opacity[opacity<.12]=0;opacity[:3,:]=0;opacity[-3:,:]=0;opacity[:,:7]=0;opacity[:,-7:]=0
  # retain source hair texture, slight antialias at contour only
  c=c.convert('RGBA');c.putalpha(Image.fromarray(np.uint8(opacity*255)));c=c.resize((110,34),Image.Resampling.LANCZOS);im=Image.new('RGBA',(512,512));im.paste(c,(201,179));a=np.array(im).astype(float)
 im=Image.fromarray(np.uint8(np.clip(a,0,255)),'RGBA')
 if k=='N10':
  box=im.getbbox();c=im.crop(box);w,h=c.size;c=c.resize((round(w*.90),round(h*.94)),Image.Resampling.LANCZOS);im=Image.new('RGBA',(512,512));im.paste(c,(box[0]+(w-c.width)//2,box[1]+h-c.height))
 if k in ('B07','B08','N09') and False: pass
 im.save(out/'calques'/p.name);layers[k]=im
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);board=Image.new('RGB',(960,1380),'#e9e5e2');zoom=Image.new('RGB',(900,1280),'#e9e5e2');d=ImageDraw.Draw(board);zd=ImageDraw.Draw(zoom);audit=[]
for j,rec in enumerate(prior['assemblages']):
 ids=rec['ids'];im=base.copy();support=np.zeros((512,512),bool)
 for k in ids:im=Image.alpha_composite(im,layers[k]);support |= np.asarray(layers[k].getchannel('A'))>0
 assert np.array_equal(np.asarray(im)[~support],np.asarray(base)[~support]);p=out/('_'.join(ids)+'.png');im.save(p);audit.append(dict(ids=ids,sha256=sha(p),outside_alpha_unchanged=True));x=j%3*320;y=j//3*345;board.paste(im.convert('RGB').resize((320,320),Image.Resampling.LANCZOS),(x,y));d.text((x+8,y+324),' / '.join(ids),font=font,fill='#222');x=j%3*300;y=j//3*320;zoom.paste(im.crop((166,118,346,298)).convert('RGB').resize((300,300),Image.Resampling.LANCZOS),(x,y));zd.text((x+8,y+301),' / '.join(ids),font=font,fill='#222')
assert sha(bp)==prior['base_sha256'] and {k:sha(p) for k,p in old.items()}==prior['old_assets'];board.save(r/'elf_lot3_revision_assemblages.png');zoom.save(r/'elf_lot3_revision_details.png');(out/'audit.json').write_text(json.dumps(dict(base_sha256=sha(bp),old_assets=prior['old_assets'],new_assets={p.stem:sha(p) for p in (out/'calques').glob('*.png')},assemblages=audit),indent=2));print(len(old),len(audit))
