import java.lang.reflect.*;
import java.util.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;

/** D07 exceptional continuation and full-entry qualification. */
public class DrefsanteD07ClosureOracle extends DrefsanteD07SpecialOracle {
 static void select(Player p)throws Exception{
  for(Class<?> c=FullBoardPresenter.class;c!=null;c=c.getSuperclass()){
   for(var f:c.getDeclaredFields())if(f.getName().equals("pawnSelected")&&f.getType()==Player.class){
    f.setAccessible(true);f.set(presenter,p);return;
   }
   for(var m:c.getDeclaredMethods())if(m.getName().equals("setPawnSelected")&&Arrays.equals(m.getParameterTypes(),new Class<?>[]{Player.class})){
    m.setAccessible(true);m.invoke(presenter,p);return;
   }
  }
  throw new IllegalStateException("selected pawn property absent");
 }
 static void role(String id,int x,int y,String role,String skills){
  Player p=new Player("Vampire",role,id,players.size()+1,6,3,3,8,"G","ASP",RACE);
  if(!skills.equals("-"))for(String sk:skills.split(","))p.addSkill(Skills.Skill.valueOf(sk));
  p.resetSkillNotUsed();p.setStatus(Player.Status.OK);p.setMoveStatus(Player.Move.NOT_DONE);
  players.put(id,p);left.add(p);positions.put(p,y*26+x);
 }
 static void lust(int n)throws Exception{
  reset();role("a",10,7,"Vampire","BloodLust");
  if(n%4==0)role("b",11,7,"Thrall","-");
  if(n%4==1)role("b",13,7,"Thrall","-");
  if(n%4==2){role("b",13,7,"Thrall","-");role("c",10,11,"Thrall","-");}
  if(n%4==3)role("v",11,7,"Vampire","BloodLust");
  if(n>=8){put("e",1,11,8,3,"-");if(players.containsKey("b")&&n%4==2)player("b").setStatus(Player.Status.STUNNED);}
  init();board.setBallLocation(18+7*26);select(player("a"));
  Field active=Player.class.getDeclaredField("isBloodLustActive");active.setAccessible(true);active.setBoolean(player("a"),n<12);
 }
 static void nohands(int n){
  reset();put("a",0,10,7,3,"NoHands");
  if(n%4==1)put("b",0,17,7,3,"-");
  if(n%4==2)put("e",1,12,8,3,"-");
  if(n%4==3)put("b",0,1,1,3,"-");
  if(n>=8)player("a").setStatus(Player.Status.KNOCKED_DOWN);
  init();board.setBallLocation((n%8<4?12:15)+7*26);
 }
 static void emit(String branch,int n)throws Exception{
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);var ctx=new ActionAndException();
  if(n%4==3&&branch.startsWith("entry"))ctx.addException(player("a"),"fixture");
  if(branch.equals("lust"))output("D07_CLOSURE",branch,n,call(ai,"movePlayerThatHasJustMoved",ctx));
  else output("D07_CLOSURE",branch,n,call(ai,"moveActionWhenNobodyHasBall",ctx));
 }
 static void compareLustCandidate(int n)throws Exception{
  lust(n);var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var result=call(ai,"movePlayerThatHasJustMoved",new ActionAndException());
  var action=result.getAction();
  int nativeSquare=action.getPath().get(action.getPath().size()-1);
  int candidate=168;
  var paths=presenter.getUtilities().getPathsToGoToSquare(player("a"),candidate);
  var nativePaths=presenter.getUtilities().getPathsToGoToSquare(player("a"),nativeSquare);
  var comparator=DrefsanteAI.class.getDeclaredMethod("isBetterPositionToBiteThrall",int.class,Player.class,int.class,Player.class);comparator.setAccessible(true);
  boolean candidateBetter=(boolean)comparator.invoke(ai,candidate,player("b"),nativeSquare,player("b"));
  boolean nativeBetter=(boolean)comparator.invoke(ai,nativeSquare,player("b"),candidate,player("b"));
  System.out.println("D07_LUST_CANDIDATE|"+n+"|"+nativeSquare+"|"+candidate+"|"+paths.isBestParcoursAcceptable()+"|"+paths.getBestParcoursProbability()+"|"+nativePaths.getBestParcoursProbability()+"|"+candidateBetter+"|"+nativeBetter);
  if(!paths.isBestParcoursAcceptable()||paths.getBestParcoursProbability()!=nativePaths.getBestParcoursProbability()||candidateBetter||nativeBetter)throw new IllegalStateException("Blood Lust candidate differs from native optimum");
 }
 public static void main(String[] args)throws Exception{
  for(int n:new int[]{1,2,5,6})for(int i=0;i<8;i++)compareLustCandidate(n);
  for(String branch:new String[]{"lust","nohands","entry-continue","entry-away","entry-foul","entry-stabBlock","entry-stabBlitz","entry-bomb"})for(int n=0;n<16;n++){
   try{
    if(branch.equals("lust"))lust(n);else if(branch.equals("nohands"))nohands(n);else fixture(branch.substring(6),n);
    emit(branch,n);
   }catch(Exception e){Throwable cause=e instanceof InvocationTargetException?e.getCause():e;System.out.println("D07_CLOSURE_ERROR|"+branch+"|"+n+"|"+cause.getClass().getName()+"|"+cause.getMessage());}
  }
 }
}
