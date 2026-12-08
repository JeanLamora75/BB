from p06_extract import *
# limit each light-ground illustration to actual motif envelope, excluding the painted frame
M[2] &= union(poly([(499,65),(519,48),(544,42),(575,39),(610,43),(643,52),(668,66),(693,87),(705,122),(701,156),(688,199),(657,195),(623,181),(598,162),(578,141),(554,115),(525,106),(500,108)]),poly([(584,51),(620,12),(640,9),(613,49)]),poly([(623,57),(654,14),(673,9),(656,43)]),poly([(650,74),(687,32),(691,37),(671,72)]),poly([(505,193),(536,145),(560,110),(570,116),(554,158),(525,194)]),poly([(542,192),(575,145),(596,128),(603,131),(583,165),(561,197)]))
M[8]&=union(poly([(764,291),(779,267),(793,239),(831,210),(835,215),(801,266),(779,298)]),poly([(803,292),(818,261),(847,217),(866,209),(859,226),(825,271)]),poly([(850,290),(875,249),(907,229),(912,233),(894,260),(873,291)]),poly([(891,303),(906,270),(916,264),(919,279),(900,307)]),poly([(765,350),(769,314),(795,296),(803,271),(840,260),(875,275),(900,300),(911,350),(894,391),(778,391)]))
M[9]&=rect(975,220,1176,389)
M[11]&=union(poly([(310,450),(347,423),(366,401),(390,430),(421,445),(423,456),(394,469),(380,489),(400,518),(427,556),(365,580),(307,548),(333,516),(350,480),(340,468)]),poly([(264,525),(291,494),(338,468),(343,469),(316,501),(281,526)]),poly([(270,560),(296,530),(337,503),(344,508),(316,540),(285,561)]),poly([(396,513),(423,476),(464,450),(468,456),(440,490),(416,512)]),poly([(394,543),(421,512),(458,488),(464,490),(437,521),(414,542)]))
M[12]&=rect(518,404,684,575)
# Seal: exclude frame while retaining full red circular line and calligraphy.
Y,X=np.ogrid[:H,:W]; ell=((X/sx-364)/99)**2+((Y/sy-688)/96)**2<=1.05
M[16]&=np.where(ell,255,0).astype(np.uint8)
# Exact outer contour of the die, preserve all original interior paint incl. blue edges.
M[18]=poly([(756,640),(830,599),(905,642),(906,727),(833,770),(756,728)])
# recover black pigment within narrow gaps of drawings, not navy or purple textile
ink=(r<150)&(g<120)&(b<108)&(r>b*1.13)&(g>b*.96)&(r>=g*.95)
for i in [1,3,4,5,7,9,13,14,19]:
 m=M[i]; near=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))); extra=pix(ink,near);M[i]=clean(union(m,extra),35,3,160)
# continuous moon and wolf detail, using only existing image colors; fill dark boundary in moon where cut out
M[5]=union(M[5],pix(ink,poly([(67,294),(92,263),(151,241),(164,245),(181,275),(178,293),(150,318),(139,340),(114,348),(93,329),(78,310)])))
# The scorpion's segments touch through thin painted outlines; local closing recovers joints.
M[7]=clean(M[7],35,7,170)
# preserve only actual symbol components, no small debris on the light textile
for i in [2,8,11,16]: M[i]=clean(M[i],80,3,85)
deliver()
