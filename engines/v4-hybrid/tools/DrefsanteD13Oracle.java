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
 public static void main(String[] args)throws Exception{
  for(int[] p:new int[][]{{0,0},{12,7},{25,14}})for(int layout=0;layout<5;layout++)scenario(p[0],p[1],layout);
 }
}
