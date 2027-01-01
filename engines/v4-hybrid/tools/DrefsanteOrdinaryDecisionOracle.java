import java.util.*;
import java.util.stream.Collectors;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;

/** Compare the real native ordinary branch with stationary candidate lists. */
public class DrefsanteOrdinaryDecisionOracle extends DrefsanteTacticalOracle {
 static void scenario(int n,int aST,int bST,double threshold)throws Exception{
  reset();put("a",0,10,7,aST,"Block");put("b",1,11,7,bST,"-");
  put("c",0,17,7,3,n%4==0?"Block":"-");put("d",1,18,7,3,"-");
  if(n%4==1||n%4==2)put("e",0,7,6,3,"Guard");
  if(n%4==3)put("f",0,15,7,3,"-");
  init();
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var e=new ActionAndException();var u=presenter.getUtilities();
  List<ProbabilityToBlock> candidates=new ArrayList<>();
  for(String striker:new String[]{"a","c"}){
   Player attacker=player(striker),defender=player(striker.equals("a")?"b":"d");
   var probs=u.getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
   candidates.add(new ProbabilityToBlock(attacker,defender,probs,false,false,false));
  }
  Method m=DrefsanteAI.class.getDeclaredMethod("getBestBlockOrBlitzAction",ActionAndException.class,double.class,double.class,ProbabilityToBlock.class,List.class,List.class,List.class,List.class);
  m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,e,threshold,threshold,null,candidates,new ArrayList<>(),new ArrayList<>(),new ArrayList<>());
  var action=result.getAction();
  System.out.println("ORACLE|D|"+n+"|"+aST+"|"+bST+"|"+threshold+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 static void blitzScenario(int n,int strength,int defenderStrength,int gap,double threshold,boolean mixed)throws Exception{
  reset();put("a",0,10-gap,7,strength,"Block");put("b",1,11,7,defenderStrength,"-");
  put("c",0,17,7,3,"Block");put("d",1,18,7,3,"-");
  if(n%2==1)put("e",0,8,5,3,"Guard");
  init();
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var e=new ActionAndException();
  List<ProbabilityToBlock> blitz=UtilitiesAI.getBestProbabilityToBlitzWithHighestChanceToPutKo(presenter,a,false,e.getExceptions());
  Method m=DrefsanteAI.class.getDeclaredMethod("getBestBlockOrBlitzAction",ActionAndException.class,double.class,double.class,ProbabilityToBlock.class,List.class,List.class,List.class,List.class);
  m.setAccessible(true);
  int count=blitz.size();
  List<ProbabilityToBlock> local=new ArrayList<>();
  if(mixed){
   var attacker=player("c");var defender=player("d");
   var probs=presenter.getUtilities().getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
   local.add(new ProbabilityToBlock(attacker,defender,probs,false,false,false));
  }
  var result=(ActionAndException)m.invoke(ai,e,threshold,threshold,null,local,blitz,new ArrayList<>(),new ArrayList<>());
  var action=result.getAction();
  System.out.println((mixed?"ORACLE|D12M|":"ORACLE|D12B|")+n+"|"+strength+"|"+defenderStrength+"|"+gap+"|"+threshold+"|"+count+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 static void preAction(int n,String skill,boolean prone,boolean helper,boolean blitz,double threshold)throws Exception{
  reset();put("a",0,10,7,5,skill.equals("-")?"Block":"Block,"+skill);put("b",1,11,7,3,"-");
  if(helper)put("h",0,9,7,3,"-");
  init();
  var attacker=player("a");var defender=player("b");
  if(prone)attacker.setStatus(Player.Status.KNOCKED_DOWN);
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var e=new ActionAndException();
  List<ProbabilityToBlock> local=new ArrayList<>(),blitzes=new ArrayList<>();
  if(blitz)blitzes.addAll(UtilitiesAI.getBestProbabilityToBlitzWithHighestChanceToPutKo(presenter,a,false,e.getExceptions()));
  else{
   var probs=presenter.getUtilities().getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
   local.add(new ProbabilityToBlock(attacker,defender,probs,false,false,false));
  }
  Method m=DrefsanteAI.class.getDeclaredMethod("getBestBlockOrBlitzAction",ActionAndException.class,double.class,double.class,ProbabilityToBlock.class,List.class,List.class,List.class,List.class);
  m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,e,threshold,threshold,null,local,blitzes,new ArrayList<>(),new ArrayList<>());
  var action=result.getAction();
  System.out.println("ORACLE|D12P|"+n+"|"+skill+"|"+prone+"|"+helper+"|"+blitz+"|"+threshold+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 static void movingPreAction(int n,String skill,boolean prone,boolean helper,boolean blitz,double threshold)throws Exception{
  reset();put("a",0,8,7,5,skill.equals("-")?"Block":"Block,"+skill);put("b",1,11,7,3,"-");
  if(helper)put("h",0,7,7,3,"-");
  init();
  var attacker=player("a");var defender=player("b");
  if(prone)attacker.setStatus(Player.Status.KNOCKED_DOWN);
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var e=new ActionAndException();
  List<ProbabilityToBlock> local=new ArrayList<>(),blitzes=new ArrayList<>();
  if(blitz)blitzes.addAll(UtilitiesAI.getBestProbabilityToBlitzWithHighestChanceToPutKo(presenter,a,false,e.getExceptions()));
  else{
   var probs=presenter.getUtilities().getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
   local.add(new ProbabilityToBlock(attacker,defender,probs,false,false,false));
  }
  Method m=DrefsanteAI.class.getDeclaredMethod("getBestBlockOrBlitzAction",ActionAndException.class,double.class,double.class,ProbabilityToBlock.class,List.class,List.class,List.class,List.class);
  m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,e,threshold,threshold,null,local,blitzes,new ArrayList<>(),new ArrayList<>());
  var action=result.getAction();
  System.out.println("ORACLE|D12W|"+n+"|"+skill+"|"+prone+"|"+helper+"|"+blitz+"|"+threshold+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 static void stupidPreparation(int n,int x,int y,boolean stupid)throws Exception{
  reset();put("a",0,10,7,5,stupid?"Block,ReallyStupid":"Block");put("b",1,11,7,3,"-");put("h",0,x,y,3,"-");init();
  var attacker=player("a");var defender=player("b");var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var probs=presenter.getUtilities().getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
  var candidate=new ProbabilityToBlock(attacker,defender,probs,false,false,false);
  Method m=DrefsanteAI.class.getDeclaredMethod("moveToImproveReallyStupidRoll",Player.class,ProbabilityToBlock.class,ActionAndException.class);m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,attacker,candidate,new ActionAndException());var action=result.getAction();
  System.out.println("ORACLE|D12R|"+n+"|"+x+"|"+y+"|"+stupid+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 static void thrallPreparation(int n,int x,int y,boolean vampireTeam,boolean carrier,int approach)throws Exception{
  reset();put("a",0,10-approach,7,5,"Block,BloodLust");put("b",1,11,7,3,"-");put("h",0,x,y,3,"-");
  if(vampireTeam){
   Player old=player("h");
   Player thrall=new Player("Vampire","Thrall","h",3,6,3,3,7,"G","ASP",StartingRoster.RosterTeam.VAMPIRE);
   thrall.resetSkillNotUsed();thrall.setStatus(Player.Status.OK);thrall.setMoveStatus(old.getMoveStatus());
   positions.remove(old);positions.put(thrall,y*26+x);left.set(left.indexOf(old),thrall);players.put("h",thrall);
  }
  init();
  if(vampireTeam){
   a=new Team("A",StartingRoster.RosterTeam.VAMPIRE,new ArrayList<>(left),0,0,0,0,0,false,false,0,new ArrayList<>());
   for(Player p:left)p.setTeam(a);a.setHome(true);board.setLeftTeam(a);board.setSelectedTeam(a);
  }
  var attacker=player("a");if(carrier){board.setBallLocation(attacker.getSquareId());board.setPlayerWithBall(attacker);}
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  Method m=DrefsanteAI.class.getDeclaredMethod("moveThrallNextFuturVampirePosition",ActionAndException.class,Player.class,List.class);m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,new ActionAndException(),attacker,approach==0?new ArrayList<Integer>():new ArrayList<Integer>(List.of(7*26+10-approach,7*26+9,7*26+10,7*26+11)));var action=result.getAction();
  System.out.println((approach==0?"ORACLE|D12T|":"ORACLE|D12U|")+n+"|"+x+"|"+y+"|"+vampireTeam+"|"+carrier+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 static void possessionScenario(int n,int strength,int carrier,double threshold)throws Exception{
  reset();put("a",0,8,7,strength,"Block");put("b",1,11,7,3,"-");put("c",0,17,7,3,"Block");put("d",1,18,7,3,"-");init();
  Player holder=player(new String[]{"a","b","c","d"}[carrier]);board.setBallLocation(holder.getSquareId());board.setPlayerWithBall(holder);
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);var e=new ActionAndException();
  var blitz=UtilitiesAI.getBestProbabilityToBlitzWithHighestChanceToPutKo(presenter,a,false,e.getExceptions());
  var local=new ArrayList<ProbabilityToBlock>();var attacker=player("c");var defender=player("d");
  var probs=presenter.getUtilities().getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
  local.add(new ProbabilityToBlock(attacker,defender,probs,false,false,false));
  Method m=DrefsanteAI.class.getDeclaredMethod("getBestBlockOrBlitzAction",ActionAndException.class,double.class,double.class,ProbabilityToBlock.class,List.class,List.class,List.class,List.class);m.setAccessible(true);
  int count=blitz.size();var result=(ActionAndException)m.invoke(ai,e,threshold,threshold,null,local,blitz,new ArrayList<>(),new ArrayList<>());var action=result.getAction();
  System.out.println("ORACLE|D12V|"+n+"|"+strength+"|"+holder.getName()+"|"+threshold+"|"+count+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
  static void feeding(int n,String type,boolean carrier,boolean adjacent)throws Exception{
  reset();put("a",0,10,7,5,"Block,BloodLust");put("h",0,adjacent?9:7,7,3,"-");
  if(type.equals("Thrall")){
   Player old=player("h");Player thrall=new Player("Vampire","Thrall","h",3,6,3,3,7,"G","ASP",StartingRoster.RosterTeam.VAMPIRE);
   thrall.resetSkillNotUsed();thrall.setStatus(Player.Status.OK);thrall.setMoveStatus(old.getMoveStatus());
   positions.put(thrall,positions.remove(old));left.set(left.indexOf(old),thrall);players.put("h",thrall);
  }
  init();if(carrier){board.setBallLocation(player("h").getSquareId());board.setPlayerWithBall(player("h"));}
  var tool=presenter.getUtilities().getProbabilitiesTool();
  Method m=tool.getClass().getDeclaredMethod("getProbabilityToSuccessBloodLust",Player.class,int.class);m.setAccessible(true);
  System.out.println("ORACLE|D12F|"+n+"|"+type+"|"+carrier+"|"+adjacent+"|"+m.invoke(tool,player("a"),player("a").getSquareId()));
 }
static void multiSupport(int n,int strength,int defenderStrength,int gap,double threshold,boolean mixed)throws Exception{
  reset();put("a",0,10-gap,7,strength,"Block");put("b",1,11,7,defenderStrength,"-");
  put("c",0,17,7,3,"Block");put("d",1,18,7,3,"-");
  put("e",0,8,5,3,"Guard");put("f",0,9,9,3,"-");
  init();
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var e=new ActionAndException();
  List<ProbabilityToBlock> blitz=UtilitiesAI.getBestProbabilityToBlitzWithHighestChanceToPutKo(presenter,a,false,e.getExceptions());
  Method m=DrefsanteAI.class.getDeclaredMethod("getBestBlockOrBlitzAction",ActionAndException.class,double.class,double.class,ProbabilityToBlock.class,List.class,List.class,List.class,List.class);
  m.setAccessible(true);
  int count=blitz.size();
  List<ProbabilityToBlock> local=new ArrayList<>();
  if(mixed){
   var attacker=player("c");var defender=player("d");
   var probs=presenter.getUtilities().getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
   local.add(new ProbabilityToBlock(attacker,defender,probs,false,false,false));
  }
  var result=(ActionAndException)m.invoke(ai,e,threshold,threshold,null,local,blitz,new ArrayList<>(),new ArrayList<>());
  var action=result.getAction();
  System.out.println("ORACLE|D12S|"+n+"|"+strength+"|"+defenderStrength+"|"+gap+"|"+threshold+"|"+count+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 static void combinedPreAction(int n,String skill,boolean prone,boolean helper,boolean blitz,double threshold)throws Exception{
  reset();put("a",0,8,7,5,skill.equals("-")?"Block":"Block,"+skill);put("b",1,11,7,3,"-");
  if(helper)put("h",0,7,7,3,"-");
  put("e",0,8,5,3,"Guard");put("f",0,9,9,3,"-");
  init();
  var attacker=player("a");var defender=player("b");
  if(prone)attacker.setStatus(Player.Status.KNOCKED_DOWN);
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var e=new ActionAndException();
  List<ProbabilityToBlock> local=new ArrayList<>(),blitzes=new ArrayList<>();
  if(blitz)blitzes.addAll(UtilitiesAI.getBestProbabilityToBlitzWithHighestChanceToPutKo(presenter,a,false,e.getExceptions()));
  else{
   var probs=presenter.getUtilities().getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
   local.add(new ProbabilityToBlock(attacker,defender,probs,false,false,false));
  }
  Method m=DrefsanteAI.class.getDeclaredMethod("getBestBlockOrBlitzAction",ActionAndException.class,double.class,double.class,ProbabilityToBlock.class,List.class,List.class,List.class,List.class);
  m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,e,threshold,threshold,null,local,blitzes,new ArrayList<>(),new ArrayList<>());
  if(n==13||n==15){
   try {
    var u=presenter.getUtilities();
    var bu=u.getBlockUtilities();
    Method match=Arrays.stream(UtilitiesAI.class.getDeclaredMethods()).filter(x->x.getName().equals("matchAssisterAndSquare")&&x.getParameterCount()==5).findFirst().orElseThrow();
    Method gain=Arrays.stream(UtilitiesAI.class.getDeclaredMethods()).filter(x->x.getName().equals("getNumberOfPossibleAssisterGain")&&x.getParameterCount()==1).findFirst().orElseThrow();
    match.setAccessible(true);gain.setAccessible(true);
    for(int q:new int[]{166,167,168,192,194,218,219,220}){
     var map=bu.getPositionsThatImproveBlock(player("f"),q,defender,true);
     var assigned=match.invoke(null,map,player("f"),u,e.getExceptions(),null);
     System.out.println("D12GAIN|"+n+"|"+q+"|"+map+"|"+gain.invoke(null,assigned));
    }
   }catch(Exception ex){System.out.println("D12GAINERROR|"+ex); }
  }
  if(n==13){for(var candidate:blitzes)System.out.println("D12TRACE|"+candidate.getAttacker().getName()+"|"+candidate.getProbabilityToNotTurnOver()+"|"+candidate.getSquareBlockProbability().getSquareMoveProbability().getPathWithDestination());}
  var action=result.getAction();
  System.out.println("ORACLE|D12C|"+n+"|"+skill+"|"+prone+"|"+helper+"|"+blitz+"|"+threshold+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 public static void main(String[] args)throws Exception{int n=0;for(int a:new int[]{2,3,5})for(int b:new int[]{3,4})for(double t:new double[]{.80,.95})for(int k=0;k<4;k++)scenario(n++,a,b,t);n=0;for(int a:new int[]{2,3,5})for(int b:new int[]{3,4})for(int gap:new int[]{1,3,5})for(double t:new double[]{.80,.95})blitzScenario(n++,a,b,gap,t,false);n=0;for(int a:new int[]{2,3,5})for(int b:new int[]{3,4})for(int gap:new int[]{1,3,5})for(double t:new double[]{.80,.95})blitzScenario(n++,a,b,gap,t,true);n=0;for(String skill:new String[]{"ReallyStupid","BloodLust","JumpUp","-"})for(boolean helper:new boolean[]{false,true})for(double t:new double[]{.80,.95}){preAction(n++,skill,false,helper,false,t);preAction(n++,skill,true,helper,true,t);}n=0;for(int x:new int[]{5,7,9,10})for(int y:new int[]{4,6,8})for(boolean stupid:new boolean[]{false,true})stupidPreparation(n++,x,y,stupid);n=0;for(int x:new int[]{5,7,9})for(int y:new int[]{4,6})for(boolean vampire:new boolean[]{false,true})for(boolean carrier:new boolean[]{false,true})thrallPreparation(n++,x,y,vampire,carrier,0);n=0;for(int x:new int[]{5,7,9})for(int y:new int[]{4,6})for(boolean carrier:new boolean[]{false,true})thrallPreparation(n++,x,y,true,carrier,2);n=0;for(int strength:new int[]{2,3,5})for(int carrier=0;carrier<4;carrier++)for(double threshold:new double[]{.80,.95})possessionScenario(n++,strength,carrier,threshold);n=0;for(String skill:new String[]{"-","JumpUp","ReallyStupid","BloodLust"})for(boolean prone:new boolean[]{false,true})for(boolean helper:new boolean[]{false,true})for(double threshold:new double[]{.80,.95})movingPreAction(n++,skill,prone,helper,true,threshold);n=0;for(String type:new String[]{"Thrall","Other"})for(boolean carrier:new boolean[]{false,true})for(boolean adjacent:new boolean[]{false,true})feeding(n++,type,carrier,adjacent);n=0;for(int strength:new int[]{2,3,5})for(int gap:new int[]{1,2})for(double threshold:new double[]{.80,.95})multiSupport(n++,strength,4,gap,threshold,false);n=0;for(String skill:new String[]{"ReallyStupid","BloodLust"})for(boolean prone:new boolean[]{false,true})for(boolean helper:new boolean[]{false,true})for(double threshold:new double[]{.80,.95})combinedPreAction(n++,skill,prone,helper,true,threshold);}
}
