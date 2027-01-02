import java.util.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;

public class DrefsanteD15Oracle extends DrefsanteActionOracle {
 static String path(Parcours p){
  if(p==null)return "-";
  return p.sizeWithLeap()+":"+p.getProbability()+":"+p.containsLeap()+":"+p.getLeapDestination()+":"+p.getSquaresSequence().toString().replace(" ","");
 }
 static void scenario(int x,int y,int ma,int layout,String skill)throws Exception{
  reset();
  add(new String[]{"P","a","0",""+x,""+y,""+ma,"3","standing","NOT_DONE",skill,"0"});
  int dx=x<13?1:-1,dy=y<7?1:-1;
  if(layout>=1)add(new String[]{"P","b","1",""+(x+dx),""+y,"3","3","standing","NOT_DONE","-","0"});
  if(layout>=2)add(new String[]{"P","c","1",""+x,""+(y+dy),"3","3","standing","NOT_DONE","-","0"});
  if(layout>=3)add(new String[]{"P","d","0",""+(x+dx),""+(y+dy),"3","3","standing","NOT_DONE","-","0"});
  init();var a=player("a");var u=presenter.getUtilities();
  System.out.println("BOARD|"+x+"|"+y+"|"+ma+"|"+layout+"|"+skill);
  for(var m:u.getPossibleMoves(a)){
   if(m.caseId==y*26+x)continue;
   var paths=u.getPathsToGoToSquare(a,m.caseId);
   var all=new StringJoiner(";");var costs=new TreeSet<Integer>();
   for(var p:paths)if(p.isAcceptable()){all.add(path(p));costs.add(p.sizeWithLeap());}
   var exact=new StringJoiner(";");
   for(int c:costs)exact.add(c+"="+path(paths.getPathOfSize(c)));
   System.out.println("SQUARE|"+m.caseId+"|"+m.getParcoursSize()+"|"+m.getParcoursProbability()+"|"+m.getLeapDestination()+"|"+m.getPathWithDestination().toString().replace(" ","")+"|"+all+"|"+path(paths.getShortestPath())+"|"+exact);
  }
  System.out.println("END");
 }
 public static void main(String[] args)throws Exception{
  for(int[] p:new int[][]{{7,5},{0,0},{25,14}})
   for(int ma:new int[]{2,5})for(int layout=0;layout<4;layout++)
    for(String skill:new String[]{"-","Leap","Leap,Dodge","Dodge"})scenario(p[0],p[1],ma,layout,skill);
 }
}
