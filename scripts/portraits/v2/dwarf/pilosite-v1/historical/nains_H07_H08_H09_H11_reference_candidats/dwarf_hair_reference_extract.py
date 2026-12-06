from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np, hashlib,json,zipfile
p=Path(__file__).parent; out=p/'dwarf_hair_reference_candidates';out.mkdir(exist_ok=True)
source=p/'planche_de_coiffures_masculines_h07_h11.png'; src=Image.open(source).convert('RGBA'); f=src.width/1248
root=p/'BB_Nains_males_face_23'; r=json.loads((root/'scripts/portraits/v2/dwarf/face-v1/face-v1.json').read_text()); sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
base=Image.open(root/r['canvas']).convert('RGBA');assert sha(root/r['canvas'])==r['canvas_sha256'];face=base.copy();e,n,b,s='E02 N01 B01 S01'.split()
for v in r['assets'].values():assert sha(root/v['layer'])==v['sha256']
for k in r['orders'][e+'/'+n]:face.alpha_composite(Image.open(root/r['assets'][e if k=='E' else n]['layer']).convert('RGBA'))
for i,dy in [(b,r['mouth_offsets'][n+'/'+b]),(s,r['brow_offsets'][e+'/'+s])]:face.alpha_composite(Image.open(root/r['assets'][i]['layer']).convert('RGBA'),dest=(0,dy))
assert hashlib.sha256(face.tobytes()).hexdigest()==next(x for x in r['records'] if x['ids']==[e,n,b,s])['after']
# outlines manually traced on reference sheet, including internal hairline; no generated pixels.
params={
'H07':(325,222,.70,[(201,219),(198,199),(198,181),(196,169),(205,155),(204,142),(217,126),(219,113),(234,101),(241,90),(263,84),(269,73),(288,67),(298,62),(319,57),(338,58),(353,65),(361,74),(383,83),(399,96),(403,103),(419,111),(429,126),(434,141),(441,153),(442,165),(451,182),(446,198),(445,219),(436,234),(430,231),(423,208),(416,180),(408,159),(397,139),(386,135),(363,140),(342,148),(325,157),(311,147),(290,139),(271,135),(251,140),(239,152),(231,175),(226,193),(219,217),(216,235),(208,226)]),
'H08':(936,222,.66,[(798,222),(793,207),(795,193),(793,181),(800,166),(808,156),(808,143),(817,130),(819,117),(833,108),(839,96),(855,94),(862,81),(875,81),(883,69),(899,66),(912,59),(928,60),(940,66),(950,59),(966,60),(979,73),(986,81),(1003,76),(1017,80),(1027,91),(1039,95),(1047,109),(1055,121),(1062,137),(1061,149),(1073,158),(1077,172),(1071,188),(1076,200),(1068,216),(1059,225),(1048,235),(1040,218),(1033,197),(1025,172),(1017,150),(1005,145),(993,148),(985,139),(974,149),(962,145),(950,153),(938,155),(926,145),(915,150),(903,145),(893,149),(882,142),(871,147),(860,145),(851,156),(843,176),(837,195),(830,215),(825,234),(813,227)]),
'H09':(325,840,.70,[(194,840),(191,818),(176,821),(190,803),(164,806),(187,786),(165,782),(192,771),(162,757),(207,748),(177,723),(217,728),(199,703),(237,718),(222,673),(254,696),(252,650),(278,681),(272,662),(296,686),(296,643),(313,670),(326,633),(338,671),(346,654),(350,675),(366,647),(365,685),(399,653),(388,697),(420,676),(403,708),(449,699),(428,727),(471,723),(446,748),(485,760),(454,774),(476,797),(450,793),(464,823),(444,815),(446,839),(435,849),(423,808),(411,774),(398,756),(382,750),(361,757),(343,762),(326,779),(307,764),(289,756),(268,748),(250,753),(235,773),(224,807),(215,847),(203,840)]),
'H11':(936,840,.70,[(665,785),(674,763),(690,746),(694,726),(706,706),(720,679),(729,657),(728,638),(736,612),(751,592),(772,572),(787,549),(803,514),(820,484),(843,452),(861,432),(883,419),(906,413),(925,415),(937,422),(953,415),(972,414),(991,421),(1013,432),(1034,450),(1054,477),(1070,509),(1087,544),(1105,576),(1124,607),(1140,638),(1155,666),(1164,687),(1167,710),(1162,723),(1182,747),(1195,770),(1200,784),(1180,778),(1157,768),(1132,754),(1106,739),(1082,722),(1065,704),(1057,680),(1056,657),(1069,644),(1080,623),(1082,601),(1075,584),(1067,580),(1056,589),(1047,600),(1044,620),(1041,594),(1034,568),(1023,542),(1012,516),(999,494),(988,487),(974,487),(954,493),(938,501),(920,492),(903,487),(884,489),(870,499),(856,521),(844,546),(834,569),(825,597),(817,587),(808,580),(799,591),(793,606),(797,628),(807,648),(817,658),(816,679),(807,705),(785,725),(759,741),(732,756),(704,771)])}

params['H11']=(936,840,.70,[(665,1038),(674,1017),(690,1000),(695,980),(708,957),(720,934),(730,912),(728,894),(735,870),(747,850),(773,825),(787,807),(799,777),(813,747),(829,723),(851,700),(874,682),(896,671),(913,668),(927,670),(937,676),(952,670),(966,669),(984,674),(1002,682),(1024,698),(1044,721),(1060,746),(1074,777),(1087,806),(1105,835),(1120,862),(1136,894),(1152,920),(1162,944),(1164,963),(1161,980),(1180,1003),(1193,1024),(1200,1038),(1178,1032),(1156,1025),(1130,1013),(1106,999),(1082,982),(1065,964),(1057,942),(1056,916),(1068,904),(1078,886),(1081,865),(1075,848),(1067,836),(1057,838),(1047,851),(1043,861),(1040,839),(1031,814),(1021,785),(1010,763),(1000,750),(987,743),(975,744),(954,750),(938,758),(922,750),(908,744),(894,744),(880,751),(866,766),(855,788),(844,815),(835,840),(827,858),(822,846),(812,836),(803,843),(793,861),(794,883),(805,902),(817,913),(815,941),(806,963),(785,980),(758,996),(729,1014),(703,1026)])
# H11's lateral lengths are behind the shoulders/ears; mask them against the immutable base.
records=[]; font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
basearr=np.asarray(base)[:,:,:3].astype(float); bg=(basearr.max(2)-basearr.min(2)<40)&(basearr.min(2)>100)
for k,(ax,ay,sc,poly) in params.items():
 mask=Image.new('L',src.size);ImageDraw.Draw(mask).polygon([(round(x*f),round(y*f)) for x,y in poly],fill=255)
 box=mask.getbbox();cut=src.crop(box); a=np.asarray(mask.crop(box)).astype(float); rgb=np.asarray(cut)[:,:,:3].astype(float); mx=rgb.max(2);mn=rgb.min(2)
 # Remove neutral background in the traced silhouette, including gaps between spikes.
 gate=np.maximum(np.clip((mx-mn-18)/30,0,1),np.clip((135-mx)/45,0,1)); a*=gate
 cut.putalpha(Image.fromarray(np.uint8(a.round())));cut.save(out/f'{k}-extraction.png');src.crop(box).save(out/f'{k}-source.png')
 cut=cut.resize((round(cut.width*sc/f),round(cut.height*sc/f)),Image.Resampling.LANCZOS); layer=Image.new('RGBA',(512,512));layer.alpha_composite(cut,(round(256+(box[0]/f-ax)*sc),round(217+(box[1]/f-ay)*sc)))
 ar=np.array(layer); 
 if k=='H11':
  # Below temple level preserve ears, neck and shoulders; visible back locks only.
  yy,xx=np.indices((512,512)); blocked=(yy>=224)&(~bg);ar[blocked,3]=0
 ar[ar[:,:,3]==0,:3]=0;layer=Image.fromarray(ar);layer.save(out/f'{k}-layer.png');layer.getchannel('A').save(out/f'{k}-support-alpha.png');comp=Image.alpha_composite(face,layer);comp.save(out/f'{k}-assemblage.png');assert np.array_equal(np.array(comp)[ar[:,:,3]==0],np.array(face)[ar[:,:,3]==0]);records.append(dict(id=k,layer_sha256=sha(out/f'{k}-layer.png'),mask_sha256=sha(out/f'{k}-support-alpha.png'),source_sha256=sha(source),scale=sc,anchor=[ax,ay],bbox=layer.getbbox()))
board=Image.new('RGB',(1260,4*365),'#eeeae5');d=ImageDraw.Draw(board)
for i,rec in enumerate(records):
 k=rec['id'];d.text((12,i*365+5),k+' — modèle IA / ancien Pillow / nouveau Pillow',font=font,fill='black')
 for j,im in enumerate([Image.open(out/f'{k}-source.png').convert('RGB'),Image.open(p/'hair_pass3'/f'{k}-assemblage.png').convert('RGB').crop((35,35,477,410)),Image.open(out/f'{k}-assemblage.png').convert('RGB').crop((35,35,477,410))]):
  im.thumbnail((400,325));board.paste(im,(j*420+(420-im.width)//2,i*365+32))
board.save(p/'nains_H07_H08_H09_H11_reference_pillow.png');(out/'inventaire.json').write_text(json.dumps(records,indent=2));print(records)
with zipfile.ZipFile(p/'nains_H07_H08_H09_H11_reference_candidats.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in out.iterdir():z.write(f,'candidats/'+f.name)
 for f in [Path(__file__),source,p/'nains_H07_H08_H09_H11_reference_pillow.png']:z.write(f,f.name)
 assert z.testzip() is None
