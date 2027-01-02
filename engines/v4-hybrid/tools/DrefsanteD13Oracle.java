import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.Lrb6Rules;

/** Independent native geometry and reachability observations. */
public class DrefsanteD13Oracle extends DrefsanteActionOracle {
 static void scenario(int x,int y,int layout)throws Exception{
  reset();
  add(new String[]{"P","a","0",""+x,""+y,"6","3","standing","NOT_DONE","-","0"});
  int dx=x<13?1:-1,dy=y<7?1:-1;
  if(layout==1||layout==3)add(new String[]{"P","b","1",""+(x+dx),""+(y+dy),"6","3","prone","NOT_DONE","-","0"});
  if(layout==4){
   int id=0;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    if(i==0&&j==0)continue;
    int xx=x+i,yy=y+j;
    if(xx>=0&&xx<26&&yy>=0&&yy<15)add(new String[]{"P","b"+(++id),"1",""+xx,""+yy,"6","3","standing","NOT_DONE","-","0"});
   }
  }
  init();
  if(layout==2||layout==3)board.setBallLocation((y+2*dy)*26+x+2*dx);
  var u=presenter.getUtilities();
  int from=y*26+x;
  if(layout==4){
   int to=y*26+x+2*dx;
   boolean reachable=u.isSquareCanBeReached(false,6,from,to);
   boolean legal=u.getPossibleMoves(player("a")).stream().anyMatch(c->c.caseId==to);
   System.out.println("FALSEPOS|"+x+"|"+y+"|"+(x+2*dx)+"|"+y+"|"+reachable+"|"+legal);
   if(!reachable||legal)throw new AssertionError("enclosed board must give false positive");
  }
  for(int tx=0;tx<26;tx++)for(int ty=0;ty<15;ty++){
   int to=ty*26+tx;
   for(boolean ball:new boolean[]{false,true})for(boolean diagonal:new boolean[]{false,true}){
    int d=u.getMinMovementToGoToCase(ball,from,to,diagonal);
    int reverse=u.getMinMovementToGoToCase(ball,to,from,diagonal);
    int repeat=u.getMinMovementToGoToCase(ball,from,to,diagonal);
    if(repeat!=d)throw new AssertionError("cache changed");
    int budget=Math.max(Math.abs(tx-x),Math.abs(ty-y));
    boolean reach=u.isSquareCanBeReached(ball,budget,from,to,!diagonal);
    boolean ordinary=u.isSquareCanBeReached(ball,budget,from,to);
    int playerBudget=Lrb6Rules.getNbrPossibleMove(player("a"),board.getMode(),u);
    boolean playerReach=u.isSquareCanBeReached(ball,player("a"),to);
    System.out.println("ORACLE|"+x+"|"+y+"|"+layout+"|"+tx+"|"+ty+"|"+ball+"|"+diagonal+"|"+d+"|"+reverse+"|"+budget+"|"+reach+"|"+ordinary+"|"+playerBudget+"|"+playerReach);
   }
  }
 }
 static void mobility(String posture,String move,String skill,boolean rooted,int ma,int spent,int gfi,String phase,boolean marked)throws Exception{
  reset();
  add(new String[]{"P","a","0","12","7",""+ma,"3",posture,move,skill,"0"});
  if(marked)add(new String[]{"P","b","1","13","7","6","3","standing","NOT_DONE","-","0"});
  init();
  var p=player("a");p.isTakeRootActive=rooted;
  if(spent>0){
   boolean found=false;
   for(var field:Player.class.getDeclaredFields()){
    if(field.getType()!=int.class)continue;
    field.setAccessible(true);int old=field.getInt(p);field.setInt(p,spent);
    if(p.getMovDone()==spent){found=true;break;}field.setInt(p,old);
   }
   if(!found)throw new AssertionError("movement counter");
  }
  for(int i=0;i<2-gfi;i++)p.moveOneSquareGoingForIt();
  if(p.getMovDone()!=spent||p.getNbrGoingForIt()!=gfi||p.getMove()!=ma)throw new AssertionError("fixture counters");
  board.setMode(switch(phase){case "quickSnap"->FullBoardModel.Mode.QUICK_SNAP;case "blitzStarting"->FullBoardModel.Mode.BLITZ_STARTING_PHASE;default->FullBoardModel.Mode.PLAY;});
  var u=presenter.getUtilities();
  int budget=Lrb6Rules.getNbrPossibleMove(p,board.getMode(),u);
  for(int d=0;d<=9;d++){
   boolean result=u.isSquareCanBeReached(false,p,7*26+12-d);
   System.out.println("MOBILITY|"+posture+"|"+move+"|"+skill+"|"+rooted+"|"+ma+"|"+spent+"|"+gfi+"|"+phase+"|"+marked+"|"+d+"|"+budget+"|"+result);
  }
 }
 public static void main(String[] args)throws Exception{
  for(int[] p:new int[][]{{0,0},{12,7},{25,14}})for(int layout=0;layout<5;layout++)scenario(p[0],p[1],layout);
  for(String posture:new String[]{"standing","prone","stunned"})for(String move:new String[]{"NOT_DONE","DONE","MOVING"})for(String skill:new String[]{"-","JumpUp","Sprint"})for(boolean rooted:new boolean[]{false,true})for(String phase:new String[]{"play","quickSnap","blitzStarting"})for(boolean marked:new boolean[]{false,true})for(int gfi:new int[]{0,2})mobility(posture,move,skill,rooted,6,gfi==0?4:0,gfi,phase,marked);
  for(int ma:new int[]{1,3,9})for(String posture:new String[]{"standing","prone"})for(int spent:new int[]{0,3})for(int gfi:new int[]{0,1,2})mobility(posture,"NOT_DONE","-",false,ma,spent,gfi,"play",false);
 }
}
