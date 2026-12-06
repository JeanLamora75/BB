"""NAIN-02D: candidate semantic mouth masks, reproducible from the archived dwarf resources.
Run: python produce.py --root /path/to/BB --output /path/to/new/output
No changes to input files; no AI; exploratory local Pillow recoloration, not official V2.
"""
from pathlib import Path
import argparse, hashlib, json, zipfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageChops

IDS=['B01','B02','B06','B08','B10','B11']
# Manually traced lip silhouettes, coordinates relative to each 512px layer's alpha bbox.
# Closed mouths: no visually exposed oral cavity, teeth or tongue. The dark lip seam remains essential/labial.
POLYS={
'B01':[(10,17),(17,14),(25,10),(33,8),(39,8),(46,10),(53,8),(61,10),(70,14),(78,17),(73,19),(63,21),(55,23),(45,24),(36,23),(27,22),(18,20)],
'B02':[(10,20),(18,15),(26,10),(33,7),(40,6),(47,8),(54,6),(62,8),(70,13),(79,20),(74,24),(65,29),(55,32),(44,33),(34,31),(25,28),(17,24)],
'B06':[(10,18),(19,14),(27,10),(35,7),(43,7),(48,9),(54,8),(62,10),(71,14),(80,18),(74,21),(66,25),(56,27),(44,28),(33,27),(23,24),(16,21)],
'B08':[(9,16),(18,13),(28,10),(38,8),(45,8),(52,8),(63,10),(74,13),(83,16),(78,18),(69,18),(59,19),(47,20),(34,20),(23,19),(14,18)],
'B10':[(9,25),(17,19),(26,12),(34,8),(40,7),(46,9),(53,8),(61,11),(70,18),(80,25),(74,25),(65,25),(56,27),(45,28),(34,27),(24,26),(16,25)],
'B11':[(9,23),(16,17),(24,12),(31,9),(37,10),(43,12),(49,10),(56,14),(62,20),(65,23),(61,27),(57,32),(51,35),(42,36),(32,36),(24,34),(17,29),(12,25)]}
GIT={'B01':'5c2ac73bbe407dc449c2b93c8fcc4f5168025834','B02':'149ba9877f94651339684a1adb53ffbd1d0f43e3','B06':'3ae32749623ec0eee82397784e228817f795ff50','B08':'0f7fb106d965738fb9977f97afa9689907dab348','B10':'719197ed6d4df90e763b6386e355877754ec6ac1','B11':'33aefaa0ffd89c211c1925eb6b5fedf1a4c2fbba'}
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('--root',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();root=a.root;out=a.output;out.mkdir(parents=True,exist_ok=True)
 masks=out/'assets/portraits/species/dwarf/male/masks/mouths';masks.mkdir(parents=True,exist_ok=True)
 R=json.loads((root/'scripts/portraits/v2/dwarf/face-v1/face-v1.json').read_text());before={};layers={}
 def load(path,digest):
  b=(root/path).read_bytes();assert sha(b)==digest,path;before[path]=digest;return Image.open(root/path).convert('RGBA')
 original=load(R['original'],R['original_sha256']);base=load(R['canvas'],R['canvas_sha256']);assert original.resize((512,512),Image.Resampling.LANCZOS).tobytes()==base.tobytes()
 for id,r in R['assets'].items():
  layers[id]=load(r['layer'],r['sha256']);assert layers[id].size==(512,512)
  b=(root/r['support_alpha']).read_bytes();assert sha(b)==r['mask_sha256'];before[r['support_alpha']]=r['mask_sha256'];assert Image.open(root/r['support_alpha']).tobytes()==layers[id].getchannel('A').tobytes()
 board=Image.new('RGB',(1400,6*202+94),'#f4f3ef');d=ImageDraw.Draw(board)
 font=lambda size:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size)
 d.text((24,14),'NAIN-02D | Masques des bouches – véritables calques Pillow',font=font(27),fill='#20252a')
 d.text((24,50),'Candidats : lèvres + zone essentielle / ouverture vide (bouches fermées) / peau périphérique',font=font(16),fill='#42494e')
 for x,label in [(24,'Original'),(305,'Masques superposés'),(586,'Zone essentielle isolée'),(867,'Test chromatique local'),(1148,'Visage témoin')]:d.text((x,78),label,font=font(16),fill='#30343a')
 report=[]
 for i,id in enumerate(IDS):
  im=layers[id];raw=(root/R['assets'][id]['layer']).read_bytes();assert git(raw)==GIT[id]; A=np.array(im.getchannel('A'),dtype=np.uint16);bb=im.getbbox();x0,y0,x1,y1=bb
  big=Image.new('L',(4096,4096));ImageDraw.Draw(big).polygon([((x0+x)*8,(y0+y)*8) for x,y in POLYS[id]],fill=255)
  coverage=np.array(big.resize((512,512),Image.Resampling.LANCZOS),dtype=np.uint16)
  L=np.minimum(A,coverage);O=np.zeros_like(A);E=L.copy();P=A-E
  assert np.all(E<=A) and np.all(O<=E) and np.array_equal(E+P,A) and np.any(E)
  masks_arr={'lips':L,'opening':O,'essential':E,'skin-peripheral':P};mh={}
  for key,m in masks_arr.items():
   path=masks/f'{id}-{key}-candidate.png';Image.fromarray(m.astype('uint8'),'L').save(path);mh[key]=sha(path.read_bytes())
  ar=np.array(im); rgb=ar[:,:,:3].astype(float); # two separate masks, no alpha changes
  # Test deliberately uses moderate cool tint on the peripheral skin, pink tint on the lips.
  w=P.astype(float)/255;v=L.astype(float)/255
  tint=np.clip(rgb*np.array([0.89,0.78,1.02])+np.array([12,18,14]),0,255)
  lip_tint=np.clip(rgb*np.array([0.91,0.72,0.91])+np.array([13,15,12]),0,255)
  result=ar.copy();result[:,:,:3]=np.rint(rgb*(1-w[:,:,None]-v[:,:,None])+tint*w[:,:,None]+lip_tint*v[:,:,None]).clip(0,255).astype('uint8')
  assert np.array_equal(result[:,:,3],ar[:,:,3]);assert np.array_equal(result[A==0],ar[A==0]);assert np.array_equal(result[(P+L)==0],ar[(P+L)==0]);recolored=Image.fromarray(result,'RGBA')
  essential=im.copy();essential.putalpha(Image.fromarray(E.astype('uint8'),'L'))
  # The unmodified witness uses the recorded facial order and offsets, verified against the archived pixel hash.
  e,n,s='E02','N01','S01';witness=base.copy()
  for k in R['orders'][e+'/'+n]:witness.alpha_composite(layers[e if k=='E' else n])
  def shift(layer,dy):
   dst=Image.new('RGBA',(512,512));dst.paste(layer,(0,dy));return dst
  witness.alpha_composite(shift(im,R['mouth_offsets'][n+'/'+id]));witness.alpha_composite(shift(layers[s],R['brow_offsets'][e+'/'+s]))
  rec=next(r for r in R['records'] if r['ids']==[e,n,id,s]);assert sha(witness.tobytes())==rec['after']
  overlay=np.array(im);alpha=np.array(im.getchannel('A'));color=np.zeros_like(overlay[:,:,:3]);color[:]=[65,194,103];color[L>0]=[236,86,111];strength=(A>0)*0.45;overlay[:,:,:3]=np.rint(overlay[:,:,:3]*(1-strength[:,:,None])+color*strength[:,:,None]).astype('uint8');ov=Image.fromarray(overlay,'RGBA')
  y=98+i*202;d.rectangle((12,y,1387,y+190),fill='#ffffff',outline='#d7d9d8');d.text((24,y+7),id,font=font(20),fill='#20252a')
  # Fixed crop and native-pixel derived panels, enlarged for review.
  crop=(207,285,306,338)
  for x,img in [(24,im),(305,ov),(586,essential),(867,recolored)]:
   tile=Image.new('RGBA',(99,53),'#c4c4c4');tile.alpha_composite(img.crop(crop));tile=tile.resize((267,143),Image.Resampling.LANCZOS);board.paste(tile.convert('RGB'),(x,y+37))
  wimg=witness.crop((154,126,358,340)).resize((145,152),Image.Resampling.LANCZOS);board.paste(wimg.convert('RGB'),(1190,y+32))
  report.append({'id':id,'source_git_blob':git(raw),'source_sha256':sha(raw),'masks_sha256':mh,'mask_pixels':{k:int(np.count_nonzero(m)) for k,m in masks_arr.items()},'essential_not_fully_opaque_pixels':int(np.count_nonzero((E>0)&(E<255))),'opening':'empty: no exposed cavity observed; lip seam retained in lips','witness_sha256':sha(witness.tobytes()),'alpha_unchanged':True,'changed_outside_support':0})
 for path,h in before.items():assert sha((root/path).read_bytes())==h,path
 d.text((24,6*202+70),'Vert : peau périphérique   |   Rose : lèvres / essentiel   |   Recoloration locale exploratoire, non homologuée BB-GFX V2',font=font(15),fill='#344039')
 board.save(out/'NAIN-02D-comparatifs.png');(out/'audit.json').write_text(json.dumps({'status':'candidate','source_commit':'314fcaa384157a5e494d58ad7ac2e680aa277b35','source_integrity_verified_files':len(before),'masks':24,'recolorations':6,'witnesses':6,'assets':report,'limitations':['closed-mouth interpretation to confirm artistically','manual lip tracing','official V2 mask contract and mouth-beard compatibility pending','no changes to input resources']},indent=2,ensure_ascii=False))
 print(json.dumps(report,indent=2,ensure_ascii=False))
if __name__=='__main__':main()
