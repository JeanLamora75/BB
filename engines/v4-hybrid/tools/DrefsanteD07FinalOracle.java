import java.lang.reflect.*;
import java.util.*;
import java.util.stream.Collectors;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;

/** Direct D07 branch probes against the supplied 0.8 JAR. */
public class DrefsanteD07FinalOracle extends DrefsanteTacticalOracle {
 static Method method(String name,Class<?>...types)throws Exception {
  Method m=DrefsanteAI.class.getDeclaredMethod(name,types);m.setAccessible(true);return m;
 }
 static ActionAndException call(DrefsanteAI ai,String name,ActionAndException ctx,double... thresholds)throws Exception{
  if(thresholds.length==0)return (ActionAndException)method(name,ActionAndException.class).invoke(ai,ctx);
  if(thresholds.length==1)return (ActionAndException)method(name,ActionAndException.class,double.class).invoke(ai,ctx,thresholds[0]);
  return (ActionAndException)method(name,ActionAndException.class,double.class,double.class).invoke(ai,ctx,thresholds[0],thresholds[1]);
 }
 static void output(String branch,int n,ActionAndException result)throws Exception{output("D07_FINAL",branch,n,result);}
 static void output(String tag,String branch,int n,ActionAndException result)throws Exception{
  var action=result.getAction();
  var route=action==null||action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(","));
  System.out.println(tag+"|"+branch+"|"+n+"|"+(action==null?"-":action.getType())+"|"+(action==null?"-":id(action.getPlayer()))+"|"+route+"|"+(result.getExceptions()==null?"~null":ids(result.getExceptions())));
 }
 static void board(int layout,int variant){
  reset();
  // a can be a nearby picker, local striker or a remote unmarked player.
  int[][] apos={{6,7},{2,2},{7,7},{10,7},{15,7},{2,12},{15,10},{7,6}};
  put("a",0,apos[layout][0],apos[layout][1],variant==0?3:4,variant==0?"-":"Block");
  if(layout==0||layout==2||layout==4||layout==7)put("b",0,5,10,3,"-");
  if(layout==1||layout==5)put("b",0,18,12,3,"-");
  if(layout>=2&&layout<=4||layout==7)put("e",1,9,7,3,"-");
  if(layout==4||layout==7)put("f",1,9,9,3,"-");
  if(layout==6)put("e",1,22,10,3,"-");
  if(layout==3)player("a").setStatus(Player.Status.KNOCKED_DOWN);
  init();board.setBallLocation((layout==6?2:8)+8*26);
 }
 static void candidateRows(int n,int layout,int variant,boolean excluded)throws Exception{
  board(layout,variant);var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  Method m=method("getSquaresSameDistanceOrCloserToDestination",Player.class,double.class,int.class);
  for(var p:left){
   if(excluded&&p.getName().equals("a"))continue;
   for(double threshold:new double[]{.99,.87}){
    var candidates=(List<?>)m.invoke(ai,p,threshold,board.getBallLocation());
    String cases=candidates.stream().map(x->{var c=(CaseProbability)x;return c.caseId+":"+c.getParcoursProbability();}).collect(Collectors.joining(","));
    System.out.println("D07_APPROACH_CANDIDATES|"+n+"|"+p.getName()+"|"+threshold+"|"+cases);
   }
  }
 }
 static void scenario(int n,int layout,int variant,boolean excluded)throws Exception{
  board(layout,variant);
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  Object score=method("getPlayerWithHighestProbabilityTopickUpBallAndScore").invoke(ai);
  if(score!=null)throw new IllegalStateException("Native scoring stub returned candidate "+n);
  for(String branch:new String[]{"closer99","closer87","unreachable","clear88","clear50","entry"}){
   // Each call receives a fresh board, cache and exclusions, not the
   // mutations caused by a previous native proposal.
   board(layout,variant);ai=new DrefsanteAI(a);ai.setPresenter(presenter);
   var ctx=new ActionAndException();if(excluded)ctx.addException(player("a"),"fixture");
   try{
    ActionAndException result=switch(branch){
     case "closer99"->call(ai,"movePlayerCloserToBall",ctx,.99);
     case "closer87"->call(ai,"movePlayerCloserToBall",ctx,.87);
     case "unreachable"->call(ai,"moveThoseCannotReachNothing",ctx);
     case "clear88"->call(ai,"blockOrBlitzNeighbourPlayerNextBall",ctx,.88,.88);
     case "clear50"->call(ai,"blockOrBlitzNeighbourPlayerNextBall",ctx,.88,.5);
     default->call(ai,"moveActionWhenNobodyHasBall",ctx);
    };
    output(branch,n,result);
   }catch(InvocationTargetException e){
    System.out.println("D07_FINAL_ERROR|"+branch+"|"+n+"|"+e.getCause().getClass().getName()+"|"+e.getCause().getMessage());
   }
  }
  for(String branch:new String[]{"receiver","ordinary88","ordinary50","rise"}){
   board(layout,variant);ai=new DrefsanteAI(a);ai.setPresenter(presenter);
   var ctx=new ActionAndException();if(excluded)ctx.addException(player("a"),"fixture");
   try{
    ActionAndException result=switch(branch){
     case "receiver"->call(ai,"moveReceiverInSafeTouchDownArea",ctx,.99);
     case "ordinary88"->call(ai,"blockOrBlitzAction",ctx,.88,.88);
     case "ordinary50"->call(ai,"blockOrBlitzAction",ctx,.5,.88);
     default->call(ai,"riseUpPlayerBeforeToTakeRiskyAction",ctx);
    };
    output("D07_EXTRA",branch,n,result);
   }catch(InvocationTargetException e){System.out.println("D07_EXTRA_ERROR|"+branch+"|"+n+"|"+e.getCause().getClass().getName());}
  }
  System.out.println("D07_SCORE_STUB|"+n+"|NULL");
  candidateRows(n,layout,variant,excluded);
 }
 static void combatCandidateRows()throws Exception{
  for(int n:new int[]{8,18,26,30}){
   board(n/4,(n/2)%2);
   for(var attacker:left)for(var target:right){
    var candidates=presenter.getUtilities().getBlockUtilities().getBlitzSquaresWithBlockDices(attacker,target,false);
    for(var c:candidates){var q=c.getSquareMoveProbability();
      System.out.println("D07_BLITZ_CANDIDATE|"+n+"|"+attacker.getName()+"|"+target.getName()+"|"+c.caseId+"|"+c.nDices+"|"+c.hashCode()+"|"+q.hashCode()+"|"+q.getParcoursProbability()+"|"+q.getParcoursSize()+"|"+c.getProbabilityToTurnOverWithoutTakingMove()+"|"+c.getProbabilityToPush()+"|"+c.getProbabilityToPutKo());
    }
   }
  }
 }
 static void repeatCombat()throws Exception{
  for(int n:new int[]{8,18,26,30})for(String branch:new String[]{"clear88","clear50","ordinary88","ordinary50"})for(int k=0;k<8;k++){
   board(n/4,(n/2)%2);var ai=new DrefsanteAI(a);ai.setPresenter(presenter);var ctx=new ActionAndException();
   var result=branch.startsWith("clear")?call(ai,"blockOrBlitzNeighbourPlayerNextBall",ctx,.88,branch.equals("clear88")?.88:.5):call(ai,"blockOrBlitzAction",ctx,branch.equals("ordinary88")?.88:.5,.88);
   output("D07_COMBAT_REPEAT",branch,n,result);
  }
 }
 public static void main(String[] args)throws Exception{
  int n=0;for(int layout=0;layout<8;layout++)for(int variant=0;variant<2;variant++)for(boolean excluded:new boolean[]{false,true})scenario(n++,layout,variant,excluded);
  repeatCombat();combatCandidateRows();
 }
}
