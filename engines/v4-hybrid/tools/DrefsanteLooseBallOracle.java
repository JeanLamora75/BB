import java.lang.reflect.*;
import java.util.*;
import java.util.stream.Collectors;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;

/** D07 native entry point and support proposal; qualification-only. */
public class DrefsanteLooseBallOracle extends DrefsanteTacticalOracle {
 static void scenario(int n,int layout,String skill,boolean excluded)throws Exception{
  reset();
  Player primary=new Player("Human","Lineman","a",1,6,3,4,8,"G","ASP",RACE);
  primary.addSkill(Skills.Skill.SureHands);primary.resetSkillNotUsed();
  primary.setStatus(Player.Status.OK);primary.setMoveStatus(Player.Move.NOT_DONE);
  players.put("a",primary);left.add(primary);positions.put(primary,7*26+6);
  if(layout!=0){
   int[][] b={{0,0},{6,9},{7,8},{4,11},{8,10},{2,2},{6,5},{7,6}};
   put("b",0,b[layout][0],b[layout][1],3,skill);
  }
  if(layout==4||layout==6||layout==7)put("c",0,10,10,3,"-");
  if(layout==3||layout==4||layout==7)put("e",1,9,7,3,"-");
  if(layout==7)put("f",1,9,9,3,"-");
  init();board.setBallLocation(8*26+8);
  DrefsanteAI ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  Method pick=DrefsanteAI.class.getDeclaredMethod("getPlayerWithHighestProbabilityToPickUpBall");pick.setAccessible(true);
  PlayerCaseProbability p=(PlayerCaseProbability)pick.invoke(ai);
  if(p==null||p.getPlayer()==null||p.getCaseProbability()==null)throw new IllegalStateException("missing picker "+n);
  ActionAndException ctx=new ActionAndException();
  ctx.addException(p.getPlayer(),"Will take the ball");
  if(excluded&&players.containsKey("b"))ctx.addException(player("b"),"fixture");
  Method support=DrefsanteAI.class.getDeclaredMethod("moveSecondPlayerNextBall",Player.class,ActionAndException.class);support.setAccessible(true);
  ActionAndException second=(ActionAndException)support.invoke(ai,p.getPlayer(),ctx);
  var action=second.getAction();
  var odds=presenter.getUtilities().getProbabilitiesTool().getProbabilityToGoAndPickUpBall(p.getPlayer());
  String route=action==null||action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(","));
  System.out.println((n<64?"D07_SECOND|":"D07_REPEAT|")+n+"|"+layout+"|"+skill+"|"+excluded+"|"+p.getPlayer().getName()+"|"+p.getCaseProbability().getParcoursProbability()+"|"+odds.getProbabilityToNotTurnOver()+"|"+(action==null?"-":action.getPlayer().getName())+"|"+route+"|"+ids(second.getExceptions()));
 }
 public static void main(String[] args)throws Exception{
  int n=0;for(int layout=0;layout<8;layout++)for(String skill:new String[]{"-","Guard","Dodge","No Hands"})for(boolean excluded:new boolean[]{false,true})scenario(n++,layout,skill,excluded);
  for(int layout:new int[]{1,3,4,7})for(int rep=0;rep<12;rep++)scenario(n++,layout,"-",false);
 }
}
