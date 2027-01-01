import java.util.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;
import be.drefsante.bloodbowl.presenter.*;

/** Run with the separately supplied Drefsante 0.8 JAR, not in the V4 runtime. */
public class DrefsanteTacticalOracle extends DrefsanteActionOracle {
 static void put(String id,int side,int x,int y,int st,String skills){
  Player p=new Player("Human","Lineman",id,players.size()+1,6,st,3,8,"G","ASP",RACE);
  if(!skills.equals("-"))for(String sk:skills.split(","))p.addSkill(Skills.Skill.valueOf(sk.replace(" ","")));
  p.resetSkillNotUsed();p.setStatus(Player.Status.OK);p.setMoveStatus(Player.Move.NOT_DONE);
  players.put(id,p);(side==0?left:right).add(p);positions.put(p,y*26+x);
 }
 static String combatPrefix="C";
 static void combat(int stA,int stB,String as,String ds,boolean blitz,boolean gfi,boolean crowd,boolean carry,boolean blizzard,String extra) {
  reset();
  int ax=crowd?1:5, ay=7, dx=crowd?0:6, dy=7;
  put("a",0,ax,ay,stA,as);put("b",1,dx,dy,stB,ds);
  if(extra.equals("assist"))put("c",0,dx,dy+1,3,"Guard");
  if(extra.equals("mark")){put("c",0,dx,dy+1,3,"-");put("d",1,dx,dy+2,3,"-");}
  init();Player a=player("a"),b=player("b");
  if(carry){board.setBallLocation(a.getSquareId());board.setPlayerWithBall(a);}
  if(blizzard)board.setWeather(Lrb6Rules.Weather.BLIZZARD);
  var u=presenter.getUtilities();
  var p=u.getProbabilitiesTool().getProbabilityToBlock(a,b,a.getSquareId(),gfi,!blitz,false,false);
  boolean surf=Lrb6Rules.getIsPushingOutOfPitch(a,a.getSquareId(),b,!blitz,u);
  int diff=Lrb6Rules.getAttackerStrengthMinusDefenderStrength(a,a.getSquareId(),b,u,blitz,false);
  double act=u.getProbabilitiesTool().getProbabilityToActivate(a,true,false);
  System.out.println("ORACLE|"+combatPrefix+"|"+String.join("|",""+stA,""+stB,as,ds,blitz?"1":"0",gfi?"1":"0",crowd?"1":"0",carry?"1":"0",blizzard?"1":"0",extra,""+p.nDices,""+diff,surf?"1":"0",""+act,""+p.getProbabilityToTurnOverWithoutTakingMove(),""+p.getProbabilityToPutKo(),""+p.getProbabilityToPush()));
 }
 public static void main(String[] args)throws Exception{
  String[] ats={"-","Block","Wrestle","Block,Wrestle","Tackle","Block,Tackle","Juggernaut","Block,Pro","Wrestle,Pro","Sure Feet","Horns","BoneHead","WildAnimal","Dauntless"};
  String[] dfs={"-","Block","Dodge","Block,Dodge","Wrestle","Block,Wrestle","StandFirm","FoulAppearance","SideStep"};
  int[][] strengths={{1,4},{2,3},{3,3},{3,2},{4,1}};
  for(int[] s:strengths)for(String a:ats)for(String b:dfs)combat(s[0],s[1],a,b,false,false,false,false,false,"-");
  for(int[] s:strengths)for(String a:new String[]{"-","Wrestle","Block","Juggernaut","Sure Feet","Pro","Horns","Grab"})for(String b:new String[]{"-","Block,Dodge","Block,Wrestle","StandFirm","SideStep"}){
   combat(s[0],s[1],a,b,true,true,true,false,false,"-");
   combat(s[0],s[1],a,b,true,true,false,true,true,"-");
  }
  for(int[] s:strengths)for(String ex:new String[]{"assist","mark"})combat(s[0],s[1],"Block","Dodge",false,false,false,false,false,ex);
  combatPrefix="D11";
  for(int[] s:strengths)for(String a:new String[]{"Dauntless","Dauntless,Horns","Dauntless,Block","Dauntless,Pro"})for(String ex:new String[]{"-","assist","mark"})for(boolean blitz:new boolean[]{false,true})combat(s[0],s[1],a,"Block,Dodge",blitz,blitz,false,false,false,ex);
 }
}
