import java.util.*;
import be.drefsante.bloodbowl.model.*;

public class DrefsanteD14Oracle extends DrefsanteActionOracle {
 static void scenario(int x,int y,int ma,int layout,String posture,String mode,boolean rooted,boolean done,int gfi,int spent)throws Exception{
  reset();
  add(new String[]{"P","a","0",""+x,""+y,""+ma,"3",posture,done?"DONE":"NOT_DONE","-","0"});
  int dx=x<13?1:-1,dy=y<7?1:-1;
  int bx=x<13?25:0,by=y<7?14:0;
  add(new String[]{"P","b","0",""+bx,""+by,"1","3","standing","NOT_DONE","-","0"});
  if(layout==1)add(new String[]{"P","c","0",""+(x+dx),""+(y+dy),"3","3","standing","NOT_DONE","-","0"});
  if(layout==2){int id=0;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   if(i==0&&j==0)continue;int xx=x+i,yy=y+j;
   if(xx>=0&&xx<26&&yy>=0&&yy<15)add(new String[]{"P","c"+(++id),"0",""+xx,""+yy,"3","3","standing","NOT_DONE","-","0"});
  }}
  if(layout==3){int id=0;for(int i=1;i<=3;i++)for(int j=-2;j<=2;j++){
   if(j==0&&i!=2)continue;int xx=x+i*dx,yy=y+j;
   if(xx>=0&&xx<26&&yy>=0&&yy<15)add(new String[]{"P","d"+(++id),"0",""+xx,""+yy,"3","3","standing","NOT_DONE","-","0"});
  }}
  init();var a=player("a");var b=player("b");a.isTakeRootActive=rooted;
  board.setMode(mode.equals("quickSnap")?FullBoardModel.Mode.QUICK_SNAP:FullBoardModel.Mode.PLAY);
  if(spent>0){
   boolean found=false;
   for(var field:Player.class.getDeclaredFields()){
    if(field.getType()!=int.class)continue;field.setAccessible(true);int old=field.getInt(a);field.setInt(a,spent);
    if(a.getMovDone()==spent){found=true;break;}field.setInt(a,old);
   }
   if(!found)throw new AssertionError("movement counter");
  }
  for(int i=0;i<2-gfi;i++)a.moveOneSquareGoingForIt();
  if(a.getMovDone()!=spent||a.getNbrGoingForIt()!=gfi)throw new AssertionError("fixture counters");
  var u=presenter.getUtilities();
  if(a.isCheminsMisAJour||b.isCheminsMisAJour)throw new AssertionError("eager native map");
  int target=by*26+bx,origin=y*26+x;
  if(done){u.getPossibleMoves(a);if(a.isCheminsMisAJour)throw new AssertionError("done eagerly calculated");}
  var invalid=u.getPathsToGoToSquare(a,-1);
  if(invalid.size()!=0||invalid==u.getPathsToGoToSquare(a,-1)||!a.isCheminsMisAJour||b.isCheminsMisAJour)throw new AssertionError("invalid native query lifecycle");
  var first=u.getPathsToGoToSquare(a,target);
  boolean own=a.isCheminsMisAJour,other=b.isCheminsMisAJour;
  var second=u.getPathsToGoToSquare(a,target);
  var originPaths=u.getPathsToGoToSquare(a,origin);
  boolean stationary=originPaths!=null&&originPaths.size()>0;
  var entries=u.getPossibleMoves(a);
  var join=new StringJoiner(",");
  for(var c:entries)join.add(c.caseId+":"+c.getParcoursSize()+":"+c.getParcoursProbability());
  u.getPathsToGoToSquare(b,origin);
  System.out.println("D14|"+x+"|"+y+"|"+ma+"|"+layout+"|"+posture+"|"+mode+"|"+rooted+"|"+done+"|"+gfi+"|"+spent+"|"+own+"|"+other+"|"+(first==second)+"|"+stationary+"|"+b.isCheminsMisAJour+"|"+join);
 }
 static void special(int x,int y,String skill,int layout,int spent,boolean rollDone,boolean blizzard,String mode)throws Exception{
  reset();
  int dx=x<13?1:-1,dy=y<7?1:-1;
  add(new String[]{"P","a","0",""+x,""+y,"2","3","standing","NOT_DONE",skill,"0"});
  if(layout>0){
   int side=layout==5?1:0;
   String type=layout==1||layout==2||layout==3||layout==5||layout==7?"Thrall":"Lineman";
   Player p=new Player("Vampire",type,"b",2,3,3,3,8,"G","ASP",RACE);
   p.resetSkillNotUsed();
   p.setStatus(layout==2?Player.Status.KNOCKED_DOWN:layout==3?Player.Status.STUNNED:Player.Status.OK);
   p.setMoveStatus(Player.Move.NOT_DONE);
   players.put("b",p);(side==0?left:right).add(p);positions.put(p,y*26+x+dx);
  }
  init();var a=player("a");a.isBloodLustRollDone=rollDone;
  if(blizzard)board.setWeather(be.drefsante.bloodbowl.presenter.Lrb6Rules.Weather.BLIZZARD);
  if(mode.equals("quickSnap"))board.setMode(FullBoardModel.Mode.QUICK_SNAP);
  if(layout==6||layout==7){var b=player("b");board.setBallLocation(b.getSquareId());board.setPlayerWithBall(b);}
  if(spent>0){
   boolean found=false;
   for(var field:Player.class.getDeclaredFields()){
    if(field.getType()!=int.class)continue;field.setAccessible(true);int old=field.getInt(a);field.setInt(a,spent);
    if(a.getMovDone()==spent){found=true;break;}field.setInt(a,old);
   }
   if(!found)throw new AssertionError("movement counter");
  }
  var u=presenter.getUtilities();
  if(a.isCheminsMisAJour)throw new AssertionError("eager special map");
  int origin=y*26+x;
  var first=u.getPathsToGoToSquare(a,origin);
  if(first!=u.getPathsToGoToSquare(a,origin)||!a.isCheminsMisAJour)throw new AssertionError("special cache");
  var entries=u.getPossibleMoves(a);
  var join=new StringJoiner(",");
  for(var c:entries)join.add(c.caseId+":"+c.getParcoursSize()+":"+c.getParcoursProbability());
  System.out.println("SPECIAL|"+x+"|"+y+"|"+skill+"|"+layout+"|"+spent+"|"+rollDone+"|"+blizzard+"|"+mode+"|"+join);
 }
 public static void main(String[] args)throws Exception{
  for(int[] p:new int[][]{{0,0},{12,7},{25,14}}){
   for(int ma:new int[]{1,3})for(int layout=0;layout<3;layout++)scenario(p[0],p[1],ma,layout,"standing","play",false,false,2,0);
   for(int ma:new int[]{5,8}){scenario(p[0],p[1],ma,3,"standing","play",false,false,2,0);scenario(p[0],p[1],ma,3,"standing","play",false,false,1,2);}
   scenario(p[0],p[1],3,0,"standing","play",false,true,2,0);
   scenario(p[0],p[1],3,0,"standing","play",true,false,2,0);
   scenario(p[0],p[1],3,0,"stunned","play",false,false,2,0);
   scenario(p[0],p[1],3,0,"standing","quickSnap",false,false,2,0);
   scenario(p[0],p[1],3,0,"standing","play",false,false,0,3);
   scenario(p[0],p[1],3,0,"prone","play",false,false,2,0);
   scenario(p[0],p[1],1,0,"prone","play",false,false,0,0);
   for(String skill:new String[]{"BallAndChain","BallAndChain,SureFeet","BallAndChain,Pro"})for(int layout:new int[]{0,1,5})for(boolean blizzard:new boolean[]{false,true})for(int spent:new int[]{0,2,4})
    special(p[0],p[1],skill,layout,spent,false,blizzard,"play");
   for(int layout=0;layout<=7;layout++)for(boolean rollDone:new boolean[]{false,true})for(String mode:new String[]{"play","quickSnap"})
    special(p[0],p[1],"BloodLust",layout,0,rollDone,false,mode);
  }
 }
}
