from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,hashlib,json,zipfile,shutil
from scipy.ndimage import label
p=Path(__file__).parent; old=p/'nains_coiffures_nettoyage'; out=p/'hair_pass3';out.mkdir(exist_ok=True)
root=p/'BB_Nains_males_face_23';r=json.loads((root/'scripts/portraits/v2/dwarf/face-v1/face-v1.json').read_text());sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();assert sha(root/r['canvas'])==r['canvas_sha256'];base=Image.open(root/r['canvas']).convert('RGBA');face=base.copy();e,n,b,s='E02 N01 B01 S01'.split()
for v in r['assets'].values():assert sha(root/v['layer'])==v['sha256'] if 'sha256' in v else True
for k in r['orders'][e+'/'+n]:face.alpha_composite(Image.open(root/r['assets'][e if k=='E' else n]['layer']).convert('RGBA'))
for i,dy in [(b,r['mouth_offsets'][n+'/'+b]),(s,r['brow_offsets'][e+'/'+s])]:face.alpha_composite(Image.open(root/r['assets'][i]['layer']).convert('RGBA'),dest=(0,dy))
assert hashlib.sha256(face.tobytes()).hexdigest()==next(x for x in r['records'] if x['ids']==[e,n,b,s])['after']
# Coordinates are manually traced on original sheet coordinate grids. No generative completion.
A=Image.open(p/'Planche de portraits de nains fantastiques(2).png').convert('RGBA');B=Image.open(p/'Planche de guerriers nains barbus(3).png').convert('RGBA')
params={'H02':(A,1600,960,800,72,1.30,164),'H05':(A,1600,960,162,388,1.32,165),'H06':(A,1600,960,803,390,1.29,166),'H08':(A,1600,960,1440,395,1.32,165),'H09':(A,1600,960,481,725,1.34,165),'H11':(B,1536,1024,1072,400,1.16,164)}
remove={
'H02':[[(729,110),(741,108),(750,117),(751,145),(739,153),(731,143),(725,129)],[(855,110),(865,108),(872,117),(870,139),(862,148),(853,140)]],
'H05':[[(112,398),(125,385),(137,382),(149,389),(161,399),(173,388),(185,383),(201,388),(213,400),(217,435),(105,435)]],
'H06':[],
'H08':[[(1394,407),(1402,391),(1411,385),(1420,391),(1429,394),(1438,393),(1445,393),(1455,389),(1466,389),(1474,395),(1483,396),(1491,419),(1496,438),(1387,438)]],
'H09':[[(435,724),(443,709),(450,703),(460,703),(470,711),(480,720),(486,719),(497,708),(511,703),(520,705),(529,713),(535,728),(541,753),(426,753)]],
'H11':[[(1140,465),(1150,459),(1160,467),(1167,480),(1165,498),(1156,510),(1148,499),(1144,482)],[(1018,408),(1031,396),(1049,394),(1061,397),(1072,403),(1083,395),(1100,394),(1119,404),(1130,421),(1136,449),(1010,449)]]}
add={
'H02':[[(719,139),(725,143),(731,148),(736,147),(731,158),(724,165),(731,170),(725,173),(719,166),(720,157),(716,151)],[(869,139),(875,145),(877,152),(881,153),(878,160),(875,161),(876,170),(869,178),(865,173),(869,164),(863,154)]],
'H05':[[(102,426),(108,432),(106,448),(111,463),(117,468),(113,479),(102,478),(97,466),(98,452),(96,441)],[(223,425),(230,427),(228,445),(231,457),(230,469),(224,475),(216,470),(220,459),(219,444)]],
'H06':[[(697,475),(704,471),(707,482),(702,493),(696,504),(690,515),(686,522),(681,519),(682,509),(690,496),(688,490)],[(912,475),(921,480),(925,491),(930,497),(936,498),(936,502),(927,503),(924,511),(929,522),(929,530),(922,527),(920,516),(914,505),(909,494)]],
'H08':[], 'H09':[],
'H11':[[(955,486),(962,479),(969,468),(980,451),(988,439),(994,440),(987,459),(980,479),(974,493),(971,508),(976,514),(972,531),(964,550),(958,563),(944,579),(932,585),(935,573),(942,551),(949,531),(958,512),(960,500)],[(1167,465),(1173,479),(1184,500),(1197,523),(1207,548),(1210,559),(1213,575),(1214,588),(1208,586),(1201,575),(1191,567),(1181,557),(1176,540),(1172,525),(1165,511),(1166,497),(1170,485)]]}
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18); records=[]
for k in ['H02','H03','H05','H06','H07','H08','H09','H11','H12']:
 f=old/f'{k}-layer.png'; im=Image.open(f).convert('RGBA'); before=im.copy()
 if k in params:
  src,w,h,ax,ay,sc,ty=params[k]; fx=src.width/w;fy=src.height/h
  def canvaspoly(poly):return [(round(256+(x-ax)*sc),round(ty+(y-ay)*sc*fy/fx)) for x,y in poly]
  # Additional visible locks sampled directly at the same isotropic scale and anchor.
  for poly in add[k]:
   m=Image.new('L',src.size);ImageDraw.Draw(m).polygon([(round(x*fx),round(y*fy)) for x,y in poly],fill=255);box=m.getbbox();cut=src.crop(box);rgb=np.asarray(cut).astype(float);mx=rgb[:,:,:3].max(2);mn=rgb[:,:,:3].min(2);gate=np.maximum(np.clip(((mx-mn)/np.maximum(mx,1)-.10)/.13,0,1),np.clip((135-mx)/45,0,1));cut.putalpha(Image.fromarray(np.uint8(np.asarray(m.crop(box))*gate)));scale=sc/fx;cut=cut.resize((round(cut.width*scale),round(cut.height*scale)),Image.Resampling.LANCZOS);im.alpha_composite(cut,(round(256+(box[0]-ax*fx)*scale),round(ty+(box[1]-ay*fy)*scale)))
  mask=Image.new('L',(512,512));d=ImageDraw.Draw(mask)
  for poly in remove[k]:d.polygon(canvaspoly(poly),fill=255)
  ar=np.array(im); ar[:,:,3]=np.uint8(np.round(ar[:,:,3]*(1-np.asarray(mask.filter(ImageFilter.GaussianBlur(.65)))/255.)))
  if k=='H06':
   lab,num=label(ar[:,:,3]>20); sizes=np.bincount(lab.ravel());small=(sizes<30);small[0]=False;ar[small[lab],3]=0
  ar[ar[:,:,3]==0,:3]=0;im=Image.fromarray(ar)
  im.save(out/f.name)
 else:shutil.copyfile(f,out/f.name)
 im.getchannel('A').save(out/f'{k}-support-alpha.png'); comp=Image.alpha_composite(face,im);comp.save(out/f'{k}-assemblage.png');a=np.array(im.getchannel('A'));assert np.array_equal(np.array(comp)[a==0],np.array(face)[a==0]);records.append(dict(id=k,old_sha=sha(f),new_sha=sha(out/f.name),changed_pixels=int(np.count_nonzero(np.any(np.array(before)!=np.array(im),axis=2))),partial=k in ['H02','H05','H06','H11']))
for page,rs in enumerate([records[:5],records[5:]],1):
 board=Image.new('RGB',(960,300*len(rs)),'#eeeae5');d=ImageDraw.Draw(board)
 for i,rec in enumerate(rs):
  k=rec['id'];d.text((8,i*300+5),k+' — source / avant / après',font=font,fill='black')
  for j,f in enumerate([old/f'{k}-source.png',old/f'{k}-assemblage.png',out/f'{k}-assemblage.png']):
   im=Image.open(f).convert('RGB');im=im.crop((60,30,452,395)) if j else im;im.thumbnail((310,265));board.paste(im,(j*320+(320-im.width)//2,i*300+30))
 board.save(p/f'nains_coiffures_pass3_{page}.png')
(out/'inventaire.json').write_text(json.dumps(records,indent=2));print(records)
with zipfile.ZipFile(p/'nains_coiffures_pass3.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in out.iterdir():z.write(f,'candidats/'+f.name)
 for f in [Path(__file__),p/'nains_coiffures_pass3_1.png',p/'nains_coiffures_pass3_2.png']:z.write(f,f.name)
 assert z.testzip() is None
