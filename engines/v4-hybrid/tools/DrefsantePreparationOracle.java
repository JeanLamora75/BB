import java.util.*;
import java.util.stream.Collectors;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;

/** Invoke the native real preparation branch, not merely its matching helper. */
public class DrefsantePreparationOracle extends DrefsanteTacticalOracle {
 static void scenario(int n,int aST,int bST,double threshold)throws Exception{
  reset();put("a",0,10,7,aST,"Block");put("b",1,11,7,bST,"-");
  put("c",0,7,6,3,"Guard");put("d",0,7,8,3,"Block");put("e",0,8,9,3,"-");
  if(n%7==1)put("f",1,10,6,3,"-");
  if(n%7==2)put("f",1,10,6,3,"Guard");
  if(n%7==3){put("g",0,11,6,3,"Guard");player("g").setStatus(Player.Status.KNOCKED_DOWN);}
  if(n%7==4)player("c").setMoveStatus(Player.Move.DONE);
  if(n%7==5)put("f",1,8,6,3,"-");
  init();
  if(n%7==6){board.setBallLocation(player("c").getSquareId());board.setPlayerWithBall(player("c"));}
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var e=new ActionAndException();e.addException(player("a"),"blocker");
  Method m=DrefsanteAI.class.getDeclaredMethod("moveFreePlayerToImproveBlock",Player.class,int.class,Player.class,ActionAndException.class,boolean.class,Set.class,double.class,Player.class);
  m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,player("a"),7*26+10,player("b"),e,false,new LinkedHashSet<Integer>(),threshold,null);
  var action=result.getAction();
  System.out.println("ORACLE|M|"+n+"|"+aST+"|"+bST+"|"+threshold+"|"+(action==null?"-|-":action.getPlayer().getName()+"|"+action.getPath().stream().map(Object::toString).collect(Collectors.joining(","))));
 }
 public static void main(String[] args)throws Exception{int n=0;for(int a:new int[]{2,3,5})for(int b:new int[]{3,4})for(double t:new double[]{.80,.95})for(int k=0;k<7;k++)scenario(n++,a,b,t);}
}
