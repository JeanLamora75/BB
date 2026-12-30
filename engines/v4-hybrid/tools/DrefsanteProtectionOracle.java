import java.util.*;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;

/** Observational benchmark only: calls the supplied reference, never copies its logic. */
public class DrefsanteProtectionOracle extends DrefsanteTacticalOracle {
 public static void main(String[] args)throws Exception{
  Method protect=DrefsanteAI.class.getDeclaredMethod("movePlayerNextPlayerWithBallToProtect",ActionAndException.class,double.class,Player.class,boolean.class);
  protect.setAccessible(true);
  for(int side=0;side<2;side++)for(int layout=0;layout<6;layout++){
   reset();
   int x=side==0?10:15,sign=side==0?1:-1;
   put("a",side,x,7,3,"-");
   put("s",side,x-2*sign,7,3,"-");
   if(layout==2||layout==3)put("g",side,x-sign,6,3,"-");
   if(layout!=0)put("e",1-side,x+(layout==4?1:4)*sign,7,3,"-");
   if(layout==3)put("f",1-side,x+3*sign,9,3,"-");
   if(layout==5)player("s").setMoveStatus(Player.Move.DONE);
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   var ai=new DrefsanteAI(side==0?a:b);ai.setPresenter(presenter);
   var ctx=new ActionAndException();
   // Null selects the available supporting roster; passing the carrier restricts the search to that player.
   Object result=protect.invoke(ai,ctx,.95,null,false);
   var selected=result instanceof ActionAndException?(ActionAndException)result:ctx;
   var action=selected.getAction();
   String dest="-";
   if(action!=null&&action.getPath()!=null&&!action.getPath().isEmpty())dest=action.getPath().stream().reduce((first,last)->last).map(Object::toString).orElse("-");
   System.out.println("PROTECTION|"+side+"|"+layout+"|"+dest);
  }
 }
}
