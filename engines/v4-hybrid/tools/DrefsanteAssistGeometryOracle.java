import java.util.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;

/** Native candidate-square maps, with and without a Guard assister. */
public class DrefsanteAssistGeometryOracle extends DrefsanteTacticalOracle {
 static void scenario(int n,int aST,int bST,boolean blitz)throws Exception{
  reset();
  put("a",0,blitz?8:10,7,aST,blitz?"Horns":"Block");
  put("b",1,11,7,bST,"-");
  put("c",0,8,6,3,"Guard");
  if(n%7==1||n%7==2||n%7==3)put("d",1,10,6,3,n%7==2?"Guard":"-");
  if(n%7==3)put("e",1,10,8,3,"-");
  if(n%7==4||n%7==5){put("f",0,11,6,3,n%7==5?"Guard":"-");player("f").setStatus(Player.Status.KNOCKED_DOWN);}
  if(n%7==6){put("g",1,12,8,3,"-");put("h",0,13,9,3,"Titchy");}
  init();if(n%7==0)board.setBallLocation(8*26+11);
  var u=presenter.getBlockUtilities();
  for(boolean guard:new boolean[]{false,true}){
   var map=u.getPositionsThatImproveBlock(player("a"),7*26+10,player("b"),blitz,guard);
   StringJoiner j=new StringJoiner(",");
   for(var e:map.entrySet())j.add(e.getKey()+":"+e.getValue());
   System.out.println("ORACLE|G|"+n+"|"+aST+"|"+bST+"|"+(blitz?1:0)+"|"+(guard?1:0)+"|"+j);
  }
 }
 public static void main(String[] args)throws Exception{int n=0;for(int a:new int[]{1,3,5})for(int b:new int[]{2,3,5})for(boolean blitz:new boolean[]{false,true})for(int k=0;k<7;k++)scenario(n++,a,b,blitz);}
}
