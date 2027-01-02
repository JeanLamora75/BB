import java.lang.reflect.*;
import java.util.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;

public class DrefsanteD17Oracle extends DrefsanteActionOracle {
 static class TurnBoard extends FullBoardModel {
  final int turn;
  TurnBoard(int turn){this.turn=turn;}
  @Override public int getTurn(Team team){return turn;}
 }
 static void initTurn(int turn){
  a=team("A",left);b=team("B",right);
  for(Player p:left)p.setTeam(a);for(Player p:right)p.setTeam(b);a.setHome(true);b.setHome(false);
  board=new TurnBoard(turn);board.setLeftTeam(a);board.setRightTeam(b);board.setSelectedTeam(a);board.setMode(FullBoardModel.Mode.PLAY);board.removeBallFromPitch();
  presenter=new FullBoardPresenter(board,false,0);
  for(var entry:positions.entrySet())board.addPawn(entry.getKey(),entry.getValue());
 }
 static Object dialog(Team team)throws Exception{
  Class<?> type=Class.forName("be.drefsante.bloodbowl.ai.DialogAI");
  Field uf=sun.misc.Unsafe.class.getDeclaredField("theUnsafe");uf.setAccessible(true);
  Object ai=((sun.misc.Unsafe)uf.get(null)).allocateInstance(type);
  for(Field q:type.getDeclaredFields()){q.setAccessible(true);if(q.getName().equals("presenter"))q.set(ai,presenter);else if(q.getName().equals("utilities"))q.set(ai,presenter.getUtilities());else if(q.getType()==Team.class)q.set(ai,team);}
  return ai;
 }
 static void stock(Team team,int stock)throws Exception{
  if(team.getReroll()==stock)return;
  for(Method m:Team.class.getMethods())if(m.getName().equals("setReroll")&&Arrays.equals(m.getParameterTypes(),new Class<?>[]{int.class})){m.invoke(team,stock);if(team.getReroll()==stock)return;}
  for(Field q:Team.class.getDeclaredFields())if(q.getType()==int.class&&q.getName().toLowerCase().contains("reroll")){q.setAccessible(true);int old=q.getInt(team);q.setInt(team,stock);if(team.getReroll()==stock)return;q.setInt(team,old);}
  throw new IllegalStateException("native reroll stock cannot be initialized");
 }
 static void context(int mode)throws Exception{
  for(Field q:FullBoardPresenter.class.getDeclaredFields())if(q.getType()==FullBoardPresenter.Context.class){
   q.setAccessible(true);
   if(mode>0)q.set(presenter,new FullBoardPresenter.Context[]{null,FullBoardPresenter.Context.THROW_TEAM_MATE,FullBoardPresenter.Context.LANDING_AT_DESTINATION,FullBoardPresenter.Context.BLOOD_LUST}[mode]);
   return;
  }
  throw new AssertionError("context field absent");
 }
 static void ordinary(int side,int turn,int stock,int mode,boolean thrower,int ball)throws Exception{
  reset();int dx=side==0?1:-1,x=side==0?10:15,y=7;
  add(new String[]{"P","a",""+side,""+x,""+y,"4","3","standing","NOT_DONE",thrower?"ThrowTeamMate":"-","0"});
  add(new String[]{"P","friend",""+side,""+(x+dx),""+y,"4","3","standing","NOT_DONE","-","0"});
  add(new String[]{"P","enemy",""+(1-side),""+(x-dx),""+y,"4","3","standing","NOT_DONE","-","0"});
  initTurn(turn);Team team=player("a").getTeam();board.setSelectedTeam(team);stock(team,stock);context(mode);
  if(ball>0){
   int target=switch(ball){case 1,5->y*26+x;case 2,6->y*26+x+dx;case 3->(y+1)*26+x+dx;case 4->y*26+x+3*dx;case 7->y*26+x-dx;default->throw new AssertionError();};
   board.setBallLocation(target);
   if(ball>=5)board.setPlayerWithBall(player(ball==5?"a":ball==6?"friend":"enemy"));
  }
  Object ai=dialog(team);Method m=ai.getClass().getMethod("askForReroll",Player.class);
  System.out.println("ORD|"+side+"|"+turn+"|"+stock+"|"+mode+"|"+thrower+"|"+ball+"|"+m.invoke(ai,player("a")));
 }
 public static void main(String[] args)throws Exception{
  for(int side=0;side<2;side++)for(int turn:new int[]{1,4,7,8})for(int stock:new int[]{0,1,2,4,7})for(int mode=0;mode<4;mode++)for(boolean thrower:new boolean[]{false,true})for(int ball=0;ball<8;ball++)ordinary(side,turn,stock,mode,thrower,ball);
 }
}
