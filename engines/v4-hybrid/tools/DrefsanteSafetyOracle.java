import java.util.*;
import java.util.stream.Collectors;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;

public class DrefsanteSafetyOracle extends DrefsanteTacticalOracle {
 @SuppressWarnings("unchecked") static String list(SquareSafety square,String field)throws Exception{
  Field f=SquareSafety.class.getDeclaredField(field);f.setAccessible(true);
  if(!ordered)return ids((Collection<Player>)f.get(square));
  return ((Collection<Player>)f.get(square)).stream().map(p->id(p)).collect(Collectors.joining(","));
 }
 static boolean ordered=false;
 static void scenario(int n)throws Exception{
  reset();put("a",0,5,7,3,"-");put("b",0,8,7,3,"Sprint");put("c",0,17,10,3,"JumpUp");
  put("d",1,12,8,3,"-");put("e",1,20,3,3,"Sprint");put("f",1,2,2,3,"-");
  put("g",1,7,6,3,"JumpUp");put("h",1,16,11,3,"-");
  player("c").setStatus(Player.Status.KNOCKED_DOWN);player("h").setStatus(Player.Status.STUNNED);
  player("g").setStatus(Player.Status.KNOCKED_DOWN);player("b").setMoveStatus(Player.Move.DONE);
  if(n==1){player("f").setMove(1);player("d").setMove(4);}
  init();if(n==2){for(Field field:Player.class.getDeclaredFields()){if(field.getType()!=int.class)continue;field.setAccessible(true);int old=field.getInt(player("a"));field.setInt(player("a"),3);if(player("a").getMovDone()==3){field.setInt(player("d"),6);break;}field.setInt(player("a"),old);}if(player("a").getMovDone()!=3||player("d").getMovDone()!=6)throw new IllegalStateException("Native movement counters not set");player("a").moveOneSquareGoingForIt();player("e").moveOneSquareGoingForIt();player("e").moveOneSquareGoingForIt();}if(n==1)board.setBallLocation(10*26+10);
  var u=presenter.getUtilities();
  for(Player p:players.values())System.out.println("ORACLE|M|"+n+"|"+id(p)+"|"+p.getMove()+"|"+p.getMovDone()+"|"+p.getNbrGoingForIt());
  for(int side=0;side<2;side++){
   var map=UtilitiesAI.assessSquaresSafety(u,side==0?a:b);
   for(int i=0;i<390;i++){
    var s=map.get(i);
    System.out.println("ORACLE|S|"+n+"|"+side+"|"+i+"|"+s.getSecurity()+"|"+s.getDistanceFromTouchDown()+"|"+list(s,"isInContactList")+"|"+list(s,"canReachList")+"|"+list(s,"canReachWith1GoForItList")+"|"+list(s,"canReachWith2GoForItList"));
   }
  }
 }
 public static void main(String[] args)throws Exception{ordered=Arrays.asList(args).contains("--ordered");scenario(0);scenario(1);if(Arrays.asList(args).contains("--mobility"))scenario(2);}
}
