import java.lang.reflect.*;
import java.util.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;

/** Independent probes for the five shared D07 branches, each on a fresh board. */
public class DrefsanteD07SpecialOracle extends DrefsanteD07FinalOracle {
 static void fixture(String branch,int n)throws Exception{
  reset();
  boolean positive=(n&1)==0;
  if(branch.equals("away")){
   put("a",0,10,7,positive?2:4,"Block");
   put("e",1,11,7,positive?5:2,"Block");
   if(n>=4)put("f",1,10,8,3,"-");
   if(n>=8)put("b",0,4,4,3,"-");
  }else if(branch.equals("foul")){
   put("a",0,10,7,3,positive?"DirtyPlayer":"-");
   if(n>=8){Player victim=new Player("Human","Lineman","e",players.size()+1,6,3,3,5,"G","ASP",RACE);victim.resetSkillNotUsed();victim.setStatus(Player.Status.KNOCKED_DOWN);victim.setMoveStatus(Player.Move.NOT_DONE);players.put("e",victim);right.add(victim);positions.put(victim,7*26+13);}
   else put("e",1,11,7,3,"-");
   if(n>=4)put("b",0,11,8,3,"-");
   if(n>=12)put("c",0,12,8,3,"-");
   if(positive||n>=4)player("e").setStatus(Player.Status.KNOCKED_DOWN);
  }else if(branch.equals("stabBlock")||branch.equals("stabBlitz")){
   put("a",0,10,7,2,positive?"Stab":"-");
   put("e",1,branch.equals("stabBlock")||n<8?11:13,7,4,"Block,Dodge");
   if(n>=4)put("f",1,12,8,3,"-");
   if(n>=12)player("a").setStatus(Player.Status.KNOCKED_DOWN);
  }else if(branch.equals("bomb")){
   put("a",0,10,7,2,positive?"Bombardier":"-");
   put("e",1,14,7,4,"Block");
   if(n>=4)put("f",1,14,8,3,"-");
   if(n>=8)put("g",1,13,7,3,"-");
   if(n>=12)put("b",0,13,8,3,"-");
  }else{
   put("a",0,10,7,3,"-");
   put("e",1,20,7,3,"-");
  }
  init();board.setBallLocation(18+7*26);
  if(branch.equals("continue")&&positive){
   // Find the actual selected-pawn property without executing a GUI action.
   boolean selected=false;
   for(var m:FullBoardPresenter.class.getDeclaredMethods()){
    if(m.getName().equals("setPawnSelected")&&Arrays.equals(m.getParameterTypes(),new Class<?>[]{Player.class})){
     m.setAccessible(true);m.invoke(presenter,player("a"));selected=true;break;
    }
   }
   if(!selected)for(Class<?> c=FullBoardPresenter.class;c!=null&&!selected;c=c.getSuperclass()){
    for(var f:c.getDeclaredFields())if(f.getName().equals("pawnSelected")&&f.getType()==Player.class){
     f.setAccessible(true);f.set(presenter,player("a"));selected=true;break;
    }
   }
   if(!selected)throw new IllegalStateException("selected-pawn property not found");
   for(var m:Player.class.getDeclaredMethods())if(m.getName().equals("setHasBlocked")&&Arrays.equals(m.getParameterTypes(),new Class<?>[]{boolean.class})){
    m.setAccessible(true);m.invoke(player("a"),n>=4);return;
   }
   for(var f:Player.class.getDeclaredFields())if(f.getName().equals("hasBlocked")&&f.getType()==boolean.class){
    f.setAccessible(true);f.setBoolean(player("a"),n>=4);return;
   }
   if(n>=4)throw new IllegalStateException("blocked property not found");
  }
 }
 public static void main(String[] args)throws Exception{
  for(String branch:new String[]{"continue","away","foul","stabBlock","stabBlitz","bomb"})for(int n=0;n<16;n++){
   try{
    fixture(branch,n);var ai=new DrefsanteAI(a);ai.setPresenter(presenter);var ctx=new ActionAndException();
    if(n%4==3)ctx.addException(player("a"),"fixture");
    String method=switch(branch){
     case "continue"->"movePlayerThatHasJustMoved";case "away"->"movePlayerAwayFromStronger";
     case "foul"->"foulPlayerWithoutAskingSupport";case "stabBlock"->"blockStabAction";
     case "stabBlitz"->"blitzStabAction";default->"throwBomb";
    };
    var result=branch.equals("away")?call(ai,method,ctx,new double[]{.99,.8,.2,.2}[n/4]):call(ai,method,ctx);
    output("D07_SPECIAL",branch,n,result);
   }catch(Exception e){
    Throwable cause=e instanceof InvocationTargetException?e.getCause():e;
    System.out.println("D07_SPECIAL_ERROR|"+branch+"|"+n+"|"+cause.getClass().getName()+"|"+cause.getMessage());
   }
  }
 }
}
