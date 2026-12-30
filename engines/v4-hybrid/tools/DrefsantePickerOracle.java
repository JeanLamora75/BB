import java.util.*;
import java.util.stream.Collectors;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;
import be.drefsante.bloodbowl.presenter.*;

/** Real picker reservation, including equal-probability skill priorities. */
public class DrefsantePickerOracle extends DrefsanteTacticalOracle {
 static void scenario(int n,int ag,String skill,boolean rain)throws Exception{
  reset();
  Player q=new Player("Human","Lineman","a",1,6,3,ag,8,"G","ASP",RACE);
  if(!skill.equals("-"))q.addSkill(Skills.Skill.valueOf(skill.replace(" ","")));
  q.resetSkillNotUsed();q.setStatus(Player.Status.OK);q.setMoveStatus(Player.Move.NOT_DONE);
  players.put("a",q);left.add(q);positions.put(q,7*26+6);
  put("b",0,6,9,3,"-");
  if(n%4==1||n%4==2)put("c",1,9,7,3,"-");
  if(n%4==2)put("d",1,9,9,3,"-");
  if(n%4==3)player("b").setMoveStatus(Player.Move.DONE);
  init();board.setBallLocation(8*26+8);
  if(rain)board.setWeather(Lrb6Rules.Weather.RAIN);
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  Method m=DrefsanteAI.class.getDeclaredMethod("getPlayerWithHighestProbabilityToPickUpBall");m.setAccessible(true);
  var best=(PlayerCaseProbability)m.invoke(ai);
  if(best==null||best.getPlayer()==null){System.out.println("ORACLE|PICK|"+n+"|"+ag+"|"+skill+"|"+(rain?1:0)+"|-|-|-");return;}
  var odds=presenter.getUtilities().getProbabilitiesTool().getProbabilityToGoAndPickUpBall(best.getPlayer());
  var path=odds.getCaseProbability().getPathWithDestination().stream().map(Object::toString).collect(Collectors.joining(","));
  System.out.println("ORACLE|PICK|"+n+"|"+ag+"|"+skill+"|"+(rain?1:0)+"|"+best.getPlayer().getName()+"|"+odds.getProbabilityToNotTurnOver()+"|"+path);
 }
 public static void main(String[] args)throws Exception{int n=0;for(int ag:new int[]{2,3,4})for(String skill:new String[]{"-","Sure Hands","Pro","Big Hand","Extra Arms","No Hands","Pass"})for(boolean rain:new boolean[]{false,true})for(int k=0;k<4;k++)scenario(n++,ag,skill,rain);}
}
