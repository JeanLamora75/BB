import java.util.*;
import java.util.stream.Collectors;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;

/** D03 direct scoring proposal from the native reachable-square list.
 * This intentionally isolates the carrier from pass/handoff proposals. */
public class DrefsanteTouchdownOracle extends DrefsanteTacticalOracle {
 static void scenario(int n,int x,boolean home,String skills)throws Exception{
  reset();
  int side=home?0:1,sign=home?1:-1,actual=home?x:25-x;
  put("a",side,actual,7,3,skills);
  if(n%4==1||n%4==2)put("b",1-side,actual+sign,7,3,"Tackle");
  if(n%4==2)put("c",1-side,actual+sign,8,3,"-");
  if(n%4==3){put("d",side,home?24:1,6,3,"-");put("e",side,home?24:1,9,3,"-");}
  init();board.setSelectedTeam(home?a:b);
  board.setBallLocation(player("a").getSquareId());board.setPlayerWithBall(player("a"));
  var u=presenter.getUtilities();
  var squares=UtilitiesAI.assessSquaresSafetyAndProbabilityToReachIt(u,List.of(player("a")));
  var best=SquareSafetyWithProbabilityToReachIt.getBestSquareToTouchdown(squares,u);
  if(best==null)System.out.println("ORACLE|T|"+n+"|"+x+"|"+(home?1:0)+"|"+skills+"|-|-");
  else {
   var action=best.getBestAction(new ActionAndException()).getAction();
   System.out.println("ORACLE|T|"+n+"|"+x+"|"+(home?1:0)+"|"+skills+"|"+best.getProbability()+"|"+action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")));
  }
 }
 public static void main(String[] args)throws Exception{int n=0;for(int x:new int[]{16,18,21,23})for(boolean home:new boolean[]{true,false})for(String skills:new String[]{"-","Dodge","Sure Feet"})for(int k=0;k<4;k++)scenario(n++,x,home,skills);}
}
