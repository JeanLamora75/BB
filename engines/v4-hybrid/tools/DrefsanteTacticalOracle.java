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
 static void rank(int sa,int sb,String skA,String skB,boolean blitzA,boolean blitzB,int carrier,int chain){
  reset();put("a",0,5,4,sa,skA);put("b",0,15,10,sb,skB);put("x",1,6,4,3,"-");put("y",1,16,10,3,"-");init();
  var u=presenter.getUtilities();var a=player("a");var b=player("b");var x=player("x");var y=player("y");
  if(carrier!=0){var c=carrier==1?a:b;board.setBallLocation(c.getSquareId());board.setPlayerWithBall(c);}
  var pa=u.getProbabilitiesTool().getProbabilityToBlock(a,x,a.getSquareId(),false,!blitzA,false,false);
  var pb=u.getProbabilitiesTool().getProbabilityToBlock(b,y,b.getSquareId(),false,!blitzB,false,false);
  pa.setSquareMoveProbability(new CaseProbability(a.getSquareId(),new Parcours(a.getSquareId())));
  pb.setSquareMoveProbability(new CaseProbability(b.getSquareId(),new Parcours(b.getSquareId())));
  var ca=new ProbabilityToBlock(a,x,pa,blitzA,false,(chain&1)!=0);var cb=new ProbabilityToBlock(b,y,pb,blitzB,false,(chain&2)!=0);
  var cmp=ProbabilityToBlock.getChanceToTurnover(u,Collections.emptyList());
  System.out.println("ORACLE|R11|"+String.join("|",""+sa,""+sb,skA,skB,""+blitzA,""+blitzB,""+(1-pa.getProbabilityToTurnOverWithoutTakingMove()),""+pa.getProbabilityToPutKo(),""+(1-pb.getProbabilityToTurnOverWithoutTakingMove()),""+pb.getProbabilityToPutKo(),""+Integer.signum(cmp.compare(ca,cb)),""+carrier,""+chain));
 }
 static void rankBoundary(double delta,boolean ko,int prone,int support){
  reset();put("a",0,5,4,3,"-");put("b",0,15,10,3,"-");put("x",1,6,4,3,"-");put("y",1,16,10,3,"-");
  if((support&1)!=0)put("c",0,8,4,3,"-");
  if((support&2)!=0)put("d",0,18,10,3,"-");
  init();
  var u=presenter.getUtilities();var a=player("a");var b=player("b");var x=player("x");var y=player("y");
  if((prone&1)!=0)a.setStatus(Player.Status.KNOCKED_DOWN);
  if((prone&2)!=0)b.setStatus(Player.Status.KNOCKED_DOWN);
  var pa=new SquareBlockProbability(a.getSquareId());var pb=new SquareBlockProbability(b.getSquareId());
  pa.setProbabilityToTurnOver(0.25);pb.setProbabilityToTurnOver(0.25+(ko?0:delta));
  pa.setProbabilityToPutKo(0.5);pb.setProbabilityToPutKo(0.5+(ko?delta:0));
  pa.setSquareMoveProbability(new CaseProbability(a.getSquareId(),new Parcours(a.getSquareId())));
  pb.setSquareMoveProbability(new CaseProbability(b.getSquareId(),new Parcours(b.getSquareId())));
  var ca=new ProbabilityToBlock(a,x,pa,false,false,false);var cb=new ProbabilityToBlock(b,y,pb,false,false,false);
  var cmp=ProbabilityToBlock.getChanceToTurnover(u,Collections.emptyList());
  System.out.println("ORACLE|B11|"+String.join("|",""+ca.getProbabilityToNotTurnOver(),""+pa.getProbabilityToPutKo(),""+cb.getProbabilityToNotTurnOver(),""+pb.getProbabilityToPutKo(),""+prone,""+Integer.signum(cmp.compare(ca,cb)),""+support));
 }
 public static void main(String[] args)throws Exception{
  for(double delta:new double[]{-0.00002,-0.00001,-0.000009,0,0.000009,0.00001,0.00002})for(boolean ko:new boolean[]{false,true})for(int prone:new int[]{0,1,2,3})rankBoundary(delta,ko,prone,0);
  for(int support:new int[]{1,2,3})rankBoundary(0,false,0,support);
  String[] ats={"-","Block","Wrestle","Block,Wrestle","Tackle","Block,Tackle","Juggernaut","Block,Pro","Wrestle,Pro","Sure Feet","Horns","BoneHead","WildAnimal","Dauntless"};
  String[] dfs={"-","Block","Dodge","Block,Dodge","Wrestle","Block,Wrestle","StandFirm","FoulAppearance","SideStep"};
  int[][] strengths={{1,4},{2,3},{3,3},{3,2},{4,1}};
  for(int[] s:strengths)for(String a:ats)for(String b:dfs)combat(s[0],s[1],a,b,false,false,false,false,false,"-");
  for(int[] s:strengths)for(String a:new String[]{"-","Wrestle","Block","Juggernaut","Sure Feet","Pro","Horns","Grab"})for(String b:new String[]{"-","Block,Dodge","Block,Wrestle","StandFirm","SideStep"}){
   combat(s[0],s[1],a,b,true,true,true,false,false,"-");
   combat(s[0],s[1],a,b,true,true,false,true,true,"-");
  }
  for(int[] s:strengths)for(String ex:new String[]{"assist","mark"})combat(s[0],s[1],"Block","Dodge",false,false,false,false,false,ex);
  for(int sa:new int[]{2,3,4})for(int sb:new int[]{2,3,4})for(String skA:new String[]{"-","Block"})for(String skB:new String[]{"-","Block"})for(boolean ba:new boolean[]{false,true})for(boolean bb:new boolean[]{false,true})for(int carrier:new int[]{0,1,2})for(int chain:new int[]{0,1,2,3})rank(sa,sb,skA,skB,ba,bb,carrier,chain);
  combatPrefix="D11";
  for(int[] s:strengths)for(String a:new String[]{"Dauntless","Dauntless,Horns","Dauntless,Block","Dauntless,Pro"})for(String ex:new String[]{"-","assist","mark"})for(boolean blitz:new boolean[]{false,true})combat(s[0],s[1],a,"Block,Dodge",blitz,blitz,false,false,false,ex);
 }
}
