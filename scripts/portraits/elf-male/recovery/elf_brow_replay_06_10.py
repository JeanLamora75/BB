from pathlib import Path
import hashlib,json,zipfile
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import binary_propagation,binary_dilation
r=Path('/mnt/data');out=r/'elf_brow_replay_06_10';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
ref=np.asarray(Image.open(r/'elf_ELF03_affine.png').convert('RGB'));base=Image.open(r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png').convert('RGBA').resize((512,512),Image.Resampling.LANCZOS); root=r/'elf_recovery_stage3';hist={v['id']:v for v in json.loads((r/'elf_ELF06C_audit.json').read_text())['masks'] if v['type']=='recolor'}
board=Image.new('RGB',(800,5*130+35),'#eeeae6');d=ImageDraw.Draw(board);d.text((55,8),'Historique',fill='black');d.text((315,8),'Reconstruction',fill='black');d.text((575,8),'Masque candidat',fill='black');por=Image.new('RGB',(1280,280),'#eeeae6');pd=ImageDraw.Draw(por);records=[]
for i in range(6,11):
 k=f'S{i:02}';y=40+(i-1)*114;t=ref[y:y+114:2,65:317:2].copy();pink=ref[y:y+114:2,320:572:2].copy();seed=np.any(t!=pink,2);eye=Image.open(r/f'elf_eye_replay_06_10/E{i:02}-layer.png').convert('RGBA');bg=Image.alpha_composite(base,eye);b=np.asarray(bg)[174:231,193:319,:3];diff=np.any(t!=b,2)
 # Preserve only brow-associated differences near the historical recolor footprint, not unrelated eye pixels.
 support=diff & binary_dilation(seed,iterations=2);support|=seed
 # Estimate historical mask from the pink overlay (rounded); exact inverse not unique.
 delta=np.array([255,0,160])-t.astype(float); observed=pink.astype(float)-t;est=np.clip(np.rint(np.sum(delta*observed,2)/np.maximum(np.sum(delta*delta,2),1)*255/.7),0,255).astype(np.uint8);est[~seed]=0
 # Composite-derived opaque color: deliberately not represented as the historical alpha.
 a=np.zeros((512,512,4),np.uint8);a[174:231,193:319,:3]=np.where(support[:,:,None],t,0);a[174:231,193:319,3]=support*255;layer=Image.fromarray(a);lp=out/f'{k}-layer.png';layer.save(lp)
 m=np.zeros((512,512),np.uint8);m[174:231,193:319]=est;mp=out/f'{k}-recolor.png';Image.fromarray(m).save(mp);assert np.all(m<=a[:,:,3]);actual=np.asarray(Image.alpha_composite(bg,layer))[174:231,193:319,:3];assert np.array_equal(actual[support],t[support]);assert np.array_equal(actual[~support],b[~support]);
 ov=actual.copy();w=est[:,:,None]/255*.7;ov=np.round(ov*(1-w)+np.array([255,0,160])*w).astype(np.uint8)
 yy=35+(i-6)*130;d.text((8,yy+40),k,fill='black')
 for x,v in [(55,t),(315,actual),(575,ov)]:board.paste(Image.fromarray(v).resize((252,114),Image.Resampling.NEAREST),(x,yy))
 im=base.copy()
 for n in ['N02','B02']:im=Image.alpha_composite(im,Image.open(root/'facial/calques'/f'{n}.png').convert('RGBA'))
 for l in [eye,layer,Image.open(root/'coiffures/calques/H02.png').convert('RGBA')]:im=Image.alpha_composite(im,l)
 p=im.resize((256,256),Image.Resampling.LANCZOS);por.paste(p,((i-6)*256,24),p.getchannel('A'));pd.text(((i-6)*256+8,4),k,fill='black')
 records.append(dict(id=k,layer_sha256=sha(lp),historical_layer_sha256=hist[k]['source_sha256'],mask_sha256=sha(mp),historical_mask_sha256=hist[k]['sha256'],historical_mask_pixels=hist[k]['pixels'],mask_pixels=int(np.count_nonzero(m)),support_pixels=int(support.sum()),diff_in_support=int(np.any(actual!=t,2)[support].sum()),diff_full_crop=int(np.any(actual!=t,2).sum()),mask_exact=sha(mp)==hist[k]['sha256']))
board.save(r/'elf_S06_S10_comparatif.png');por.save(r/'elf_S06_S10_assemblages.png');(out/'audit.json').write_text(json.dumps({'status':'candidate_pending_artistic_and_technical_validation','source_sha256':sha(r/'elf_ELF03_affine.png'),'limitations':'flattened source; opaque reconstructed support, inferred rounded recolor mask, full crop not necessarily identical; no official engine qualification','records':records},indent=2));print(json.dumps(records,indent=2))
with zipfile.ZipFile(r/'BB-elf-male-S06-S10-candidats.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in out.glob('*.png'):z.write(p,f'assets/portraits/species/elf/male/{"parts" if "layer" in p.name else "masks"}/eyebrows/candidates/recovery-v2/{p.name}')
 for p in [out/'audit.json',r/'elf_S06_S10_comparatif.png',r/'elf_S06_S10_assemblages.png']:z.write(p,f'_bmad-output/test-artifacts/portraits/elf-male/recovery/S06-S10-{p.name}')
 z.write(__file__,'scripts/portraits/elf-male/recovery/elf_brow_replay_06_10.py')
with zipfile.ZipFile(r/'BB-elf-male-S06-S10-candidats.zip') as z:assert z.testzip() is None
