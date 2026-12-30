import java.util.*;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;

/** Observational benchmark only: calls the supplied reference, never copies its logic. */
public class DrefsanteProtectionOracle extends DrefsanteTacticalOracle {
 public static void main(String[] args)throws Exception{
  Method protect=DrefsanteAI.class.getDeclaredMethod("movePlayerNextPlayerWithBallToProtect",ActionAndException.class,double.class,Player.class,boolean.class);
  protect.setAccessible(true);
  for(int variant=0;variant<6;variant++)for(int side=0;side<2;side++)for(int layout=0;layout<(variant<2?6:4);layout++){
   reset();
   int x=(side==0?10:15)+(variant==1?1:0),sign=side==0?1:-1,y=variant==1?5:7;
   put("a",side,x,y,3,"-");
   put("s",side,x-2*sign,y,3,variant==5?switch(layout){case 0->"Dodge";case 1->"Sure Feet";case 3->"BoneHead";default->"-";}:"-");
   if(variant<2){
    if(layout==2||layout==3)put("g",side,x-sign,y-1,3,"-");
    if(layout!=0)put("e",1-side,x+(layout==4?1:4)*sign,y,3,"-");
    if(layout==3)put("f",1-side,x+3*sign,y+2,3,"-");
    if(layout==5)player("s").setMoveStatus(Player.Move.DONE);
   }else if(variant==2){
    put("e",1-side,x+4*sign,y,3,"-");
    if(layout==3)put("g",side,x-sign,y-1,3,"-");
   }else if(variant==3){
    put("e",1-side,x+(layout==3?4:1)*sign,y,layout==1?4:3,"-");
    if(layout==2)put("f",1-side,x,y+1,4,"-");
    if(layout==3)player("e").setStatus(Player.Status.STUNNED);
   }else if(variant==4){
    put("h",side,x-3*sign,y+1,3,"-");
    if(layout!=3)put("e",1-side,x+4*sign,y,3,"-");
    if(layout==1)player("s").setMoveStatus(Player.Move.DONE);
    if(layout==2)player("h").setMoveStatus(Player.Move.DONE);
   }else{
    put("e",1-side,x+4*sign,y,3,layout==2?"Block":"-");
   }
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   var ai=new DrefsanteAI(side==0?a:b);ai.setPresenter(presenter);
   var ctx=new ActionAndException();
   if(variant==2)switch(layout){
    case 0->ctx.addException(player("s"),"fixture");
    case 1->ctx.addExceptionButNotForBlock(player("s"),"fixture");
    case 2->ctx.addExceptionButNotForReceive(player("s"),"fixture");
    case 3->ctx.addException(player("g"),"fixture");
   }
   double direct=0;
   if(variant==3){
    for(Player enemy:players.values()){
     if(enemy.getTeam()==carrier.getTeam()||enemy.isProne())continue;
     int q=enemy.getSquareId(),here=carrier.getSquareId();
     if(Math.max(Math.abs(q%26-here%26),Math.abs(q/26-here/26))!=1)continue;
     var p=presenter.getUtilities().getProbabilitiesTool().getProbabilityToBlock(enemy,carrier,q,false,true,false,false);
     direct=Math.max(direct,p.getProbabilityToPutKo());
    }
   }
   // Null selects the available supporting roster; passing the carrier restricts the search to that player.
   Object result=protect.invoke(ai,ctx,.95,null,false);
   var selected=result instanceof ActionAndException?(ActionAndException)result:ctx;
   var action=selected.getAction();
   String dest="-";
   if(action!=null&&action.getPath()!=null&&!action.getPath().isEmpty())dest=action.getPath().stream().reduce((first,last)->last).map(Object::toString).orElse("-");
   String actor=dest.equals("-")?"-":"?";
   if(action!=null&&!dest.equals("-")){
    for(String name:List.of("getPlayer","getActingPlayer","getPlayerToMove","getActor")){
     try{
      Method getter=action.getClass().getMethod(name);
      Object value=getter.invoke(action);
      if(value instanceof Player p&&players.containsValue(p)){actor=id(p);break;}
     }catch(NoSuchMethodException ignored){}
    }
   }
   String path=dest.equals("-")?"-":action.getPath().stream().map(Object::toString).collect(java.util.stream.Collectors.joining(","));
   String roles="-";
   if(variant==2){
    Player reserved=player(layout==3?"g":"s");
    roles=(selected.getExceptions().contains(reserved)?"0":"1")+(selected.getExceptionsExceptBlock().contains(reserved)?"0":"1")+(selected.getExceptionsExceptReceive().contains(reserved)?"0":"1");
   }
   System.out.println("PROTECTION|"+variant+"|"+side+"|"+layout+"|"+dest+"|"+actor+"|"+path+"|"+roles+"|"+direct);
  }
 }
}
